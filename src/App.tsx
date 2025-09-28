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
import { SyncStatusIndicator } from '@/components/MobileOptimizedSyncStatus';

// Lazy load heavy components
const ProcessingInterface = lazy(() => import('@/components/MobileOptimizedProcessingInterface').then(module => ({ default: module.ProcessingInterface })));
const DailyReviewInterface = lazy(() => import('@/components/DailyReviewInterface').then(module => ({ default: module.DailyReviewInterface })));
const WeeklyReviewDashboard = lazy(() => import('@/components/WeeklyReviewDashboard').then(module => ({ default: module.WeeklyReviewDashboard })));
const AnalyticsDashboard = lazy(() => import('@/components/AnalyticsDashboard').then(module => ({ default: module.AnalyticsDashboard })));
const DataManagementDashboard = lazy(() => import('@/components/DataManagementDashboard').then(module => ({ default: module.DataManagementDashboard })));
const SettingsInterface = lazy(() => import('@/components/SettingsInterface').then(module => ({ default: module.SettingsInterface })));
import { InboxItem } from '@/types';
import { 
  Container, 
  Stack, 
  Button, 
  Text, 
  Card, 
  CardContent
} from '@/design-system';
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
  const [currentView, setCurrentView] = useState<'capture' | 'inbox' | 'processing' | 'daily-review' | 'weekly-review' | 'analytics' | 'data-management' | 'settings'>('capture');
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
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile-first header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center justify-between px-4 lg:px-6">
          <Text as="h1" size="xl" weight="semibold" color="primary" className="text-xl font-bold">
            Lucce
          </Text>
          
          {/* Desktop navigation */}
          <nav className="hidden lg:flex items-center space-x-2">
            <Button
              variant={currentView === 'capture' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView('capture')}
              className="transition-all duration-200 hover:scale-105"
            >
              Capture
            </Button>
            <Button
              variant={currentView === 'inbox' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView('inbox')}
              className="transition-all duration-200 hover:scale-105"
            >
              Inbox ({inboxItems.length})
            </Button>
            <Button
              variant={currentView === 'processing' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView('processing')}
              className="transition-all duration-200 hover:scale-105"
            >
              Process ({unprocessedCount})
            </Button>
            <Button
              variant={currentView === 'daily-review' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView('daily-review')}
              className="transition-all duration-200 hover:scale-105"
            >
              Daily Review
            </Button>
            <Button
              variant={currentView === 'weekly-review' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView('weekly-review')}
              className="transition-all duration-200 hover:scale-105"
            >
              Weekly Review
            </Button>
            <Button
              variant={currentView === 'analytics' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView('analytics')}
              className="transition-all duration-200 hover:scale-105"
            >
              Analytics
            </Button>
            <Button
              variant={currentView === 'data-management' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView('data-management')}
              className="transition-all duration-200 hover:scale-105"
            >
              Data
            </Button>
            <Button
              variant={currentView === 'settings' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCurrentView('settings')}
              className="transition-all duration-200 hover:scale-105"
            >
              Settings
            </Button>
          </nav>

          {/* Mobile menu button */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden"
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </Button>
        </div>

        {/* Mobile navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-background animate-slide-down">
            <nav className="grid grid-cols-2 gap-1 p-4">
              <Button
                variant={currentView === 'capture' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => { setCurrentView('capture'); setMobileMenuOpen(false); }}
                className="justify-start transition-all duration-200 active:scale-95"
              >
                <span className="mr-2">📝</span>
                Capture
              </Button>
              <Button
                variant={currentView === 'inbox' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => { setCurrentView('inbox'); setMobileMenuOpen(false); }}
                className="justify-start transition-all duration-200 active:scale-95"
              >
                <span className="mr-2">📥</span>
                Inbox ({inboxItems.length})
              </Button>
              <Button
                variant={currentView === 'processing' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => { setCurrentView('processing'); setMobileMenuOpen(false); }}
                className="justify-start transition-all duration-200 active:scale-95"
              >
                <span className="mr-2">⚡</span>
                Process ({unprocessedCount})
              </Button>
              <Button
                variant={currentView === 'daily-review' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => { setCurrentView('daily-review'); setMobileMenuOpen(false); }}
                className="justify-start transition-all duration-200 active:scale-95"
              >
                <span className="mr-2">📋</span>
                Daily Review
              </Button>
              <Button
                variant={currentView === 'weekly-review' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => { setCurrentView('weekly-review'); setMobileMenuOpen(false); }}
                className="justify-start transition-all duration-200 active:scale-95"
              >
                <span className="mr-2">📊</span>
                Weekly Review
              </Button>
              <Button
                variant={currentView === 'analytics' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => { setCurrentView('analytics'); setMobileMenuOpen(false); }}
                className="justify-start transition-all duration-200 active:scale-95"
              >
                <span className="mr-2">📈</span>
                Analytics
              </Button>
              <Button
                variant={currentView === 'data-management' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => { setCurrentView('data-management'); setMobileMenuOpen(false); }}
                className="justify-start transition-all duration-200 active:scale-95"
              >
                <span className="mr-2">💾</span>
                Data
              </Button>
              <Button
                variant={currentView === 'settings' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => { setCurrentView('settings'); setMobileMenuOpen(false); }}
                className="justify-start transition-all duration-200 active:scale-95"
              >
                <span className="mr-2">⚙️</span>
                Settings
              </Button>
            </nav>
          </div>
        )}
      </header>

      {/* Sync status indicator - only show on desktop */}
      {syncStatus && (
        <div className="hidden lg:block px-4 lg:px-6 py-2 border-b border-border bg-muted/30">
          <SyncStatusIndicator
            syncStatus={syncStatus}
            onSyncNow={handleSyncNow}
            onResolveConflicts={handleResolveConflicts}
          />
        </div>
      )}

      <main className="flex-1 px-4 lg:px-6 py-6">
        <div className="mx-auto max-w-7xl animate-fade-in">
          {currentView === 'capture' && (
            <CaptureInterface
              databaseService={databaseService}
              onItemCaptured={handleItemCaptured}
            />
          )}

          {currentView === 'inbox' && (
            <Card variant="elevated" className="w-full max-w-4xl mx-auto">
              <CardHeader className="border-b border-border">
                <Text as="h2" size="lg" weight="semibold" color="primary" className="text-2xl">
                  Inbox Items
                </Text>
              </CardHeader>
              <CardContent className="p-0">
                {inboxItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                    <div className="w-16 h-16 mb-4 rounded-full bg-muted/50 flex items-center justify-center">
                      <span className="text-2xl">📥</span>
                    </div>
                    <Text color="secondary" className="text-lg mb-2">
                      No items in inbox
                    </Text>
                    <Text size="sm" color="secondary" className="text-muted-foreground">
                      Captured items will appear here
                    </Text>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {inboxItems.map((item, index) => (
                      <div key={item.id} className="p-4 hover:bg-muted/50 transition-colors duration-200">
                        <div className="flex flex-col gap-3">
                          <Text className="text-foreground leading-relaxed">{item.content}</Text>
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                                {item.source}
                              </span>
                              {item.aiSuggestions && (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-1.5"></span>
                                  AI Processed
                                </span>
                              )}
                            </div>
                            <Text size="sm" color="secondary" className="text-muted-foreground">
                              {item.createdAt.toLocaleString()}
                            </Text>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {currentView === 'processing' && (
            <Suspense fallback={
              <div className="flex items-center justify-center py-16">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <Text color="secondary">Loading processing interface...</Text>
                </div>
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
              <div className="suspense-fallback">
                <Text color="secondary">Loading daily review...</Text>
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
              <div className="suspense-fallback">
                <Text color="secondary">Loading weekly review...</Text>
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
              <div className="suspense-fallback">
                <Text color="secondary">Loading analytics dashboard...</Text>
              </div>
            }>
              <AnalyticsDashboard
                reviewService={reviewService}
              />
            </Suspense>
          )}

          {currentView === 'data-management' && (
            <Suspense fallback={
              <div className="suspense-fallback">
                <Text color="secondary">Loading data management...</Text>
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
              <div className="suspense-fallback">
                <Text color="secondary">Loading settings...</Text>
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
