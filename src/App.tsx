import { useState, useEffect } from 'react';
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
import { ProcessingInterface } from '@/components/ProcessingInterface';
import { DailyReviewInterface } from '@/components/DailyReviewInterface';
import { WeeklyReviewDashboard } from '@/components/WeeklyReviewDashboard';
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';
import { DataManagementDashboard } from '@/components/DataManagementDashboard';
import { SettingsInterface } from '@/components/SettingsInterface';
import { SyncStatusIndicator } from '@/components/SyncStatusIndicator';
import { InboxItem } from '@/types';
import { AIModelConfig } from '@/types/ai';
import './App.css';

function App() {
  const [configService] = useState(() => new ConfigService());
  
  const [databaseService] = useState(() => {
    const dbConfig = configService.getDatabaseConfig();
    return new BrowserDatabaseService(dbConfig);
  });

  const [aiService] = useState(() => {
    const aiConfig = configService.getAIConfig();
    return new AIService(aiConfig);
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
      <header className="app-header">
        <h1>Lucce</h1>
        <nav className="app-nav">
          <button
            className={currentView === 'capture' ? 'active' : ''}
            onClick={() => setCurrentView('capture')}
          >
            Capture
          </button>
          <button
            className={currentView === 'inbox' ? 'active' : ''}
            onClick={() => setCurrentView('inbox')}
          >
            Inbox ({inboxItems.length})
          </button>
          <button
            className={currentView === 'processing' ? 'active' : ''}
            onClick={() => setCurrentView('processing')}
          >
            Process ({unprocessedCount})
          </button>
          <button
            className={currentView === 'daily-review' ? 'active' : ''}
            onClick={() => setCurrentView('daily-review')}
          >
            Daily Review
          </button>
          <button
            className={currentView === 'weekly-review' ? 'active' : ''}
            onClick={() => setCurrentView('weekly-review')}
          >
            Weekly Review
          </button>
          <button
            className={currentView === 'analytics' ? 'active' : ''}
            onClick={() => setCurrentView('analytics')}
          >
            Analytics
          </button>
          <button
            className={currentView === 'data-management' ? 'active' : ''}
            onClick={() => setCurrentView('data-management')}
          >
            Data Management
          </button>
          <button
            className={currentView === 'settings' ? 'active' : ''}
            onClick={() => setCurrentView('settings')}
          >
            Settings
          </button>
        </nav>
        {syncStatus && (
          <SyncStatusIndicator
            syncStatus={syncStatus}
            onSyncNow={handleSyncNow}
            onResolveConflicts={handleResolveConflicts}
          />
        )}
      </header>

      <main className="app-main">
        {currentView === 'capture' && (
          <CaptureInterface
            databaseService={databaseService}
            onItemCaptured={handleItemCaptured}
          />
        )}

        {currentView === 'inbox' && (
          <div className="inbox-view">
            <h2>Inbox Items</h2>
            {inboxItems.length === 0 ? (
              <p className="empty-state">No items in inbox</p>
            ) : (
              <div className="inbox-list">
                {inboxItems.map((item) => (
                  <div key={item.id} className="inbox-item">
                    <div className="item-content">{item.content}</div>
                    <div className="item-meta">
                      <span className="item-source">{item.source}</span>
                      <span className="item-date">
                        {item.createdAt.toLocaleString()}
                      </span>
                      {item.aiSuggestions && (
                        <span className="ai-processed">AI Processed</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {currentView === 'processing' && (
          <ProcessingInterface
            databaseService={databaseService}
            aiService={aiService}
          />
        )}

        {currentView === 'daily-review' && (
          <DailyReviewInterface
            databaseService={databaseService}
            reviewService={reviewService}
          />
        )}

        {currentView === 'weekly-review' && (
          <WeeklyReviewDashboard
            databaseService={databaseService}
            reviewService={reviewService}
          />
        )}

        {currentView === 'analytics' && (
          <AnalyticsDashboard
            reviewService={reviewService}
          />
        )}

        {currentView === 'data-management' && (
          <DataManagementDashboard
            databaseService={databaseService}
            syncService={cloudSyncService}
            exportService={dataExportService}
            migrationService={dataMigrationService}
            optimizerService={databaseOptimizer}
          />
        )}

        {currentView === 'settings' && (
          <SettingsInterface
            userSettingsService={userSettingsService}
            onSettingsChange={() => {
              // Reload services with new settings
              loadSyncStatus();
            }}
          />
        )}
      </main>
    </div>
  );
}

export default App;
