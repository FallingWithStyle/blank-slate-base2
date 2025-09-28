import { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AIService } from '@/services/aiService';
import { ReviewService } from '@/services/reviewService';
import { CloudSyncService } from '@/services/cloudSyncService';
import { DataExportService } from '@/services/dataExportService';
import { DataMigrationService } from '@/services/dataMigrationService';
import { DatabaseOptimizer } from '@/services/databaseOptimizer';
import { NotionService } from '@/services/notionService';
import { ConfigService } from '@/services/configService';
import { UserSettingsService } from '@/services/userSettingsService';
import { CaptureInterface } from '@/components/CaptureInterface';
import { SyncStatusIndicator } from '@/components/SyncStatusIndicator';

// Lazy load heavy components
const ProcessingInterface = lazy(() => import('@/components/ProcessingInterface').then(module => ({ default: module.ProcessingInterface })));
const GTDBucketManager = lazy(() => import('@/components/GTDBucketManager').then(module => ({ default: module.GTDBucketManager })));
const ProjectManager = lazy(() => import('@/components/ProjectManager').then(module => ({ default: module.ProjectManager })));
const SearchAndFilter = lazy(() => import('@/components/SearchAndFilter').then(module => ({ default: module.SearchAndFilter })));
const DailyReviewInterface = lazy(() => import('@/components/DailyReviewInterface').then(module => ({ default: module.DailyReviewInterface })));
const WeeklyReviewDashboard = lazy(() => import('@/components/WeeklyReviewDashboard').then(module => ({ default: module.WeeklyReviewDashboard })));
const AnalyticsDashboard = lazy(() => import('@/components/AnalyticsDashboard').then(module => ({ default: module.AnalyticsDashboard })));
const DataManagementDashboard = lazy(() => import('@/components/DataManagementDashboard').then(module => ({ default: module.DataManagementDashboard })));
const SettingsInterface = lazy(() => import('@/components/SettingsInterface').then(module => ({ default: module.SettingsInterface })));
import { InboxItem } from '@/types';
import './App.css';

function App() {
  const [configService] = useState(() => new ConfigService());
  
  const [databaseService] = useState(() => {
    const dbConfig = configService.getDatabaseConfig();
    return new BrowserDatabaseService(dbConfig);
  });

  const [aiService] = useState(() => {
    const aiConfig = configService.getAIConfig();
    return new AIService({
      modelPath: aiConfig.modelPath,
      modelType: aiConfig.modelType as 'llama' | 'llama-hub' | 'local-service',
      maxTokens: aiConfig.maxTokens,
      temperature: aiConfig.temperature,
      enabled: aiConfig.enabled
    });
  });

  const [reviewService] = useState(() => 
    new ReviewService(databaseService)
  );

  const [notionService] = useState(() => {
    const notionConfig = configService.getNotionConfig();
    const syncConfig = configService.getSyncConfig();
    
    // Only initialize NotionService if sync is enabled and API key is provided
    if (syncConfig.enabled && notionConfig.apiKey) {
      return new NotionService(notionConfig);
    }
    return null;
  });

  const [cloudSyncService] = useState(() => 
    notionService ? new CloudSyncService(databaseService, notionService) : null
  );

  const [dataExportService] = useState(() => 
    new DataExportService(databaseService)
  );

  const [dataMigrationService] = useState(() => 
    new DataMigrationService(databaseService)
  );

  const [databaseOptimizer] = useState(() => 
    new DatabaseOptimizer(databaseService)
  );

  const [userSettingsService] = useState(() => 
    new UserSettingsService(databaseService)
  );

  const [inboxItems, setInboxItems] = useState<InboxItem[]>([]);
  const [unprocessedCount, setUnprocessedCount] = useState(0);
  const [syncStatus, setSyncStatus] = useState<any>({
    status: 'synced',
    lastSync: new Date(),
    itemsPending: 0,
    conflicts: 0
  });
  const [currentView, setCurrentView] = useState<'capture' | 'inbox' | 'organize' | 'projects' | 'search' | 'processing' | 'daily-review' | 'weekly-review' | 'analytics' | 'data-management' | 'settings'>('capture');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    loadInboxItems();
    loadUnprocessedCount();
    initializeAI();
    loadSyncStatus();
    initializeUser();
  }, []);

  const initializeUser = async () => {
    try {
      // Create a default user account if none exists
      // In a real app, this would be handled by authentication
      const defaultUserId = 'default-user';
      await userSettingsService.createOrUpdateUser({
        id: defaultUserId,
        email: 'user@example.com',
        displayName: 'Default User'
      });
    } catch (error) {
      console.error('Failed to initialize user:', error);
    }
  };

  const loadSyncStatus = async () => {
    try {
      if (cloudSyncService) {
        const status = await cloudSyncService.getSyncStatus();
        setSyncStatus(status);
      } else {
        setSyncStatus({
          status: 'disabled',
          lastSync: new Date(),
          itemsPending: 0,
          conflicts: 0
        });
      }
    } catch (error) {
      console.error('Failed to load sync status:', error);
    }
  };

  const loadInboxItems = async () => {
    try {
      const items = await databaseService.getInboxItems();
      setInboxItems(items);
    } catch (error) {
      console.error('Failed to load inbox items:', error);
    }
  };

  const loadUnprocessedCount = async () => {
    try {
      const unprocessedItems = await databaseService.getUnprocessedInboxItems();
      setUnprocessedCount(unprocessedItems.length);
    } catch (error) {
      console.error('Failed to load unprocessed count:', error);
    }
  };

  const initializeAI = async () => {
    try {
      await aiService.initialize();
    } catch (error) {
      console.error('Failed to initialize AI service:', error);
    }
  };

  const handleItemCaptured = (item: InboxItem) => {
    setInboxItems(prev => [item, ...prev]);
    loadUnprocessedCount(); // Update unprocessed count
  };

  const handleSyncNow = async () => {
    try {
      if (cloudSyncService) {
        await cloudSyncService.syncToCloud();
        await loadSyncStatus();
      } else {
        console.warn('Cloud sync is not available - Notion service not configured');
      }
    } catch (error) {
      console.error('Sync failed:', error);
    }
  };

  const handleResolveConflicts = async () => {
    try {
      if (cloudSyncService) {
        const conflicts = await cloudSyncService.detectConflicts();
        if (conflicts.length > 0) {
          await cloudSyncService.resolveConflicts(conflicts);
          await loadSyncStatus();
        }
      } else {
        console.warn('Cloud sync is not available - Notion service not configured');
      }
    } catch (error) {
      console.error('Conflict resolution failed:', error);
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">Lucce</h1>
          
          {/* Desktop navigation */}
          <nav className="desktop-nav">
            <button
              className={`nav-button ${currentView === 'capture' ? 'active' : ''}`}
              onClick={() => setCurrentView('capture')}
            >
              <span className="nav-icon">✏️</span>
              <span className="nav-label">Capture</span>
            </button>
            <button
              className={`nav-button ${currentView === 'inbox' ? 'active' : ''}`}
              onClick={() => setCurrentView('inbox')}
            >
              <span className="nav-icon">📥</span>
              <span className="nav-label">Inbox</span>
              {inboxItems.length > 0 && <span className="nav-badge">{inboxItems.length}</span>}
            </button>
            <button
              className={`nav-button ${currentView === 'organize' ? 'active' : ''}`}
              onClick={() => setCurrentView('organize')}
            >
              <span className="nav-icon">📋</span>
              <span className="nav-label">Organize</span>
            </button>
            <button
              className={`nav-button ${currentView === 'projects' ? 'active' : ''}`}
              onClick={() => setCurrentView('projects')}
            >
              <span className="nav-icon">📁</span>
              <span className="nav-label">Projects</span>
            </button>
            <button
              className={`nav-button ${currentView === 'search' ? 'active' : ''}`}
              onClick={() => setCurrentView('search')}
            >
              <span className="nav-icon">🔍</span>
              <span className="nav-label">Search</span>
            </button>
            <button
              className={`nav-button ${currentView === 'processing' ? 'active' : ''}`}
              onClick={() => setCurrentView('processing')}
            >
              <span className="nav-icon">⚡</span>
              <span className="nav-label">Process</span>
              {unprocessedCount > 0 && <span className="nav-badge">{unprocessedCount}</span>}
            </button>
            <button
              className={`nav-button ${currentView === 'daily-review' ? 'active' : ''}`}
              onClick={() => setCurrentView('daily-review')}
            >
              <span className="nav-icon">📊</span>
              <span className="nav-label">Daily</span>
            </button>
            <button
              className={`nav-button ${currentView === 'weekly-review' ? 'active' : ''}`}
              onClick={() => setCurrentView('weekly-review')}
            >
              <span className="nav-icon">📈</span>
              <span className="nav-label">Weekly</span>
            </button>
            <button
              className={`nav-button ${currentView === 'analytics' ? 'active' : ''}`}
              onClick={() => setCurrentView('analytics')}
            >
              <span className="nav-icon">📊</span>
              <span className="nav-label">Analytics</span>
            </button>
            <button
              className={`nav-button ${currentView === 'settings' ? 'active' : ''}`}
              onClick={() => setCurrentView('settings')}
            >
              <span className="nav-icon">⚙️</span>
              <span className="nav-label">Settings</span>
            </button>
          </nav>

          {/* Mobile menu button */}
          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
        </div>

        {/* Mobile navigation overlay */}
        {mobileMenuOpen && (
          <div className="mobile-nav-overlay">
            <nav className="mobile-nav">
              <button
                className={`mobile-nav-button ${currentView === 'capture' ? 'active' : ''}`}
                onClick={() => { setCurrentView('capture'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">✏️</span>
                <span className="mobile-nav-label">Capture</span>
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'inbox' ? 'active' : ''}`}
                onClick={() => { setCurrentView('inbox'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">📥</span>
                <span className="mobile-nav-label">Inbox</span>
                {inboxItems.length > 0 && <span className="mobile-nav-badge">{inboxItems.length}</span>}
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'organize' ? 'active' : ''}`}
                onClick={() => { setCurrentView('organize'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">📋</span>
                <span className="mobile-nav-label">Organize</span>
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'projects' ? 'active' : ''}`}
                onClick={() => { setCurrentView('projects'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">📁</span>
                <span className="mobile-nav-label">Projects</span>
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'search' ? 'active' : ''}`}
                onClick={() => { setCurrentView('search'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">🔍</span>
                <span className="mobile-nav-label">Search</span>
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'processing' ? 'active' : ''}`}
                onClick={() => { setCurrentView('processing'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">⚡</span>
                <span className="mobile-nav-label">Process</span>
                {unprocessedCount > 0 && <span className="mobile-nav-badge">{unprocessedCount}</span>}
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'daily-review' ? 'active' : ''}`}
                onClick={() => { setCurrentView('daily-review'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">📊</span>
                <span className="mobile-nav-label">Daily Review</span>
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'weekly-review' ? 'active' : ''}`}
                onClick={() => { setCurrentView('weekly-review'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">📈</span>
                <span className="mobile-nav-label">Weekly Review</span>
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'analytics' ? 'active' : ''}`}
                onClick={() => { setCurrentView('analytics'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">📊</span>
                <span className="mobile-nav-label">Analytics</span>
              </button>
              <button
                className={`mobile-nav-button ${currentView === 'settings' ? 'active' : ''}`}
                onClick={() => { setCurrentView('settings'); setMobileMenuOpen(false); }}
              >
                <span className="mobile-nav-icon">⚙️</span>
                <span className="mobile-nav-label">Settings</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Sync status indicator */}
      {syncStatus && cloudSyncService && (
        <div className="sync-status-bar">
          <SyncStatusIndicator
            syncStatus={syncStatus}
            onSyncNow={handleSyncNow}
            onResolveConflicts={handleResolveConflicts}
          />
        </div>
      )}

      <main className="app-main">
        <div className="main-content">
          {currentView === 'capture' && (
            <CaptureInterface
              databaseService={databaseService}
              onItemCaptured={handleItemCaptured}
            />
          )}

          {currentView === 'inbox' && (
            <div className="view-container">
              <div className="view-header">
                <h2 className="view-title">Inbox</h2>
                <p className="view-subtitle">{inboxItems.length} items</p>
              </div>
              <div className="view-content">
                {inboxItems.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">📥</div>
                    <h3 className="empty-title">No items in inbox</h3>
                    <p className="empty-description">Captured items will appear here</p>
                  </div>
                ) : (
                  <div className="item-list">
                    {inboxItems.map((item, index) => (
                      <div key={item.id} className="item-card">
                        <div className="item-content">
                          <p className="item-text">{item.content}</p>
                          <div className="item-meta">
                            <div className="item-tags">
                              <span className={`item-tag source-${item.source}`}>
                                {item.source}
                              </span>
                              {item.aiSuggestions && (
                                <span className="item-tag ai-processed">
                                  <span className="ai-indicator"></span>
                                  AI Processed
                                </span>
                              )}
                            </div>
                            <span className="item-date">
                              {item.createdAt.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {currentView === 'organize' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading organize view...</p>
              </div>
            }>
              <GTDBucketManager
                databaseService={databaseService}
              />
            </Suspense>
          )}

          {currentView === 'projects' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading projects...</p>
              </div>
            }>
              <ProjectManager
                databaseService={databaseService}
              />
            </Suspense>
          )}

          {currentView === 'search' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading search...</p>
              </div>
            }>
              <SearchAndFilter
                databaseService={databaseService}
              />
            </Suspense>
          )}

          {currentView === 'processing' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading processing interface...</p>
              </div>
            }>
              <ProcessingInterface
                databaseService={databaseService}
                aiService={aiService}
              />
            </Suspense>
          )}

          {currentView === 'daily-review' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading daily review...</p>
              </div>
            }>
              <DailyReviewInterface
                databaseService={databaseService}
                reviewService={reviewService}
              />
            </Suspense>
          )}

          {currentView === 'weekly-review' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading weekly review...</p>
              </div>
            }>
              <WeeklyReviewDashboard
                databaseService={databaseService}
                reviewService={reviewService}
              />
            </Suspense>
          )}

          {currentView === 'analytics' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading analytics dashboard...</p>
              </div>
            }>
              <AnalyticsDashboard
                reviewService={reviewService}
              />
            </Suspense>
          )}

          {currentView === 'data-management' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading data management...</p>
              </div>
            }>
              <DataManagementDashboard
                databaseService={databaseService}
                syncService={cloudSyncService}
                exportService={dataExportService}
                migrationService={dataMigrationService}
                optimizerService={databaseOptimizer}
              />
            </Suspense>
          )}

          {currentView === 'settings' && (
            <Suspense fallback={
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p className="loading-text">Loading settings...</p>
              </div>
            }>
              <SettingsInterface
                userSettingsService={userSettingsService}
                onSettingsChange={() => {
                  // Reload services with new settings
                  loadSyncStatus();
                }}
              />
            </Suspense>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
