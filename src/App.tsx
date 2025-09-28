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
import { LazyLoader } from '@/performance/LazyLoader';
import { Text, Spinner } from '@/design-system';

// Lazy load heavy components
const ProcessingInterface = lazy(() => import('@/components/ProcessingInterface').then(module => ({ default: module.ProcessingInterface })));
const DailyReviewInterface = lazy(() => import('@/components/DailyReviewInterface').then(module => ({ default: module.DailyReviewInterface })));
const WeeklyReviewDashboard = lazy(() => import('@/components/WeeklyReviewDashboard').then(module => ({ default: module.WeeklyReviewDashboard })));
const AnalyticsDashboard = lazy(() => import('@/components/AnalyticsDashboard').then(module => ({ default: module.AnalyticsDashboard })));
const DataManagementDashboard = lazy(() => import('@/components/DataManagementDashboard').then(module => ({ default: module.DataManagementDashboard })));
const SettingsInterface = lazy(() => import('@/components/SettingsInterface').then(module => ({ default: module.SettingsInterface })));
import { InboxItem } from '@/types';
import { AIModelConfig } from '@/types/ai';
import { 
  Container, 
  Stack, 
  Button, 
  Text, 
  Card, 
  CardContent,
  useTheme 
} from '@/design-system';
import './App.css';

function App() {
  const { theme } = useTheme();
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
        <Text as="h1" size="xl" weight="semibold" color="primary">
          Lucce
        </Text>
        <Stack direction="row" spacing="sm" wrap>
          <Button
            variant={currentView === 'capture' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCurrentView('capture')}
          >
            Capture
          </Button>
          <Button
            variant={currentView === 'inbox' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCurrentView('inbox')}
          >
            Inbox ({inboxItems.length})
          </Button>
          <Button
            variant={currentView === 'processing' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCurrentView('processing')}
          >
            Process ({unprocessedCount})
          </Button>
          <Button
            variant={currentView === 'daily-review' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCurrentView('daily-review')}
          >
            Daily Review
          </Button>
          <Button
            variant={currentView === 'weekly-review' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCurrentView('weekly-review')}
          >
            Weekly Review
          </Button>
          <Button
            variant={currentView === 'analytics' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCurrentView('analytics')}
          >
            Analytics
          </Button>
          <Button
            variant={currentView === 'data-management' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCurrentView('data-management')}
          >
            Data Management
          </Button>
          <Button
            variant={currentView === 'settings' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setCurrentView('settings')}
          >
            Settings
          </Button>
        </Stack>
        {syncStatus && (
          <SyncStatusIndicator
            syncStatus={syncStatus}
            onSyncNow={handleSyncNow}
            onResolveConflicts={handleResolveConflicts}
          />
        )}
      </header>

      <main className="app-main">
        <Container maxWidth="xl" padding="lg">
          {currentView === 'capture' && (
            <CaptureInterface
              databaseService={databaseService}
              onItemCaptured={handleItemCaptured}
            />
          )}

          {currentView === 'inbox' && (
            <Card variant="elevated" padding="lg">
              <CardContent>
                <Text as="h2" size="lg" weight="semibold" color="primary" className="mb-4">
                  Inbox Items
                </Text>
                {inboxItems.length === 0 ? (
                  <Text color="secondary" align="center" className="py-8">
                    No items in inbox
                  </Text>
                ) : (
                  <Stack spacing="md">
                    {inboxItems.map((item) => (
                      <Card key={item.id} variant="outlined" padding="md">
                        <CardContent>
                          <Text className="mb-2">{item.content}</Text>
                          <Stack direction="row" justify="space-between" align="center">
                            <Text size="sm" color="secondary" weight="medium">
                              {item.source}
                            </Text>
                            <Text size="sm" color="secondary">
                              {item.createdAt.toLocaleString()}
                            </Text>
                            {item.aiSuggestions && (
                              <Text size="sm" color="success" weight="medium">
                                AI Processed
                              </Text>
                            )}
                          </Stack>
                        </CardContent>
                      </Card>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          )}

          {currentView === 'processing' && (
            <Suspense fallback={
              <Card variant="elevated" padding="lg">
                <CardContent>
                  <Stack align="center" spacing="md">
                    <Spinner size="lg" />
                    <Text color="secondary">Loading processing interface...</Text>
                  </Stack>
                </CardContent>
              </Card>
            }>
              <ProcessingInterface
                databaseService={databaseService}
                aiService={aiService}
              />
            </Suspense>
          )}

          {currentView === 'daily-review' && (
            <Suspense fallback={
              <Card variant="elevated" padding="lg">
                <CardContent>
                  <Stack align="center" spacing="md">
                    <Spinner size="lg" />
                    <Text color="secondary">Loading daily review...</Text>
                  </Stack>
                </CardContent>
              </Card>
            }>
              <DailyReviewInterface
                databaseService={databaseService}
                reviewService={reviewService}
              />
            </Suspense>
          )}

          {currentView === 'weekly-review' && (
            <Suspense fallback={
              <Card variant="elevated" padding="lg">
                <CardContent>
                  <Stack align="center" spacing="md">
                    <Spinner size="lg" />
                    <Text color="secondary">Loading weekly review...</Text>
                  </Stack>
                </CardContent>
              </Card>
            }>
              <WeeklyReviewDashboard
                databaseService={databaseService}
                reviewService={reviewService}
              />
            </Suspense>
          )}

          {currentView === 'analytics' && (
            <Suspense fallback={
              <Card variant="elevated" padding="lg">
                <CardContent>
                  <Stack align="center" spacing="md">
                    <Spinner size="lg" />
                    <Text color="secondary">Loading analytics dashboard...</Text>
                  </Stack>
                </CardContent>
              </Card>
            }>
              <AnalyticsDashboard
                reviewService={reviewService}
              />
            </Suspense>
          )}

          {currentView === 'data-management' && (
            <Suspense fallback={
              <Card variant="elevated" padding="lg">
                <CardContent>
                  <Stack align="center" spacing="md">
                    <Spinner size="lg" />
                    <Text color="secondary">Loading data management...</Text>
                  </Stack>
                </CardContent>
              </Card>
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
              <Card variant="elevated" padding="lg">
                <CardContent>
                  <Stack align="center" spacing="md">
                    <Spinner size="lg" />
                    <Text color="secondary">Loading settings...</Text>
                  </Stack>
                </CardContent>
              </Card>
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
        </Container>
      </main>
    </div>
  );
}

export default App;
