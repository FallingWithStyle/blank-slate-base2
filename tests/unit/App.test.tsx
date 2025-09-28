import React, { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { ThemeProvider } from '@/design-system/theme/ThemeProvider';
import { AccessibilityProvider } from '@/design-system/accessibility/AccessibilityProvider';

// Mock the config service
jest.mock('@/services/configService', () => ({
  ConfigService: jest.fn().mockImplementation(() => ({
    getDatabaseConfig: jest.fn().mockReturnValue({
      path: 'test-db',
      autoBackup: true,
      backupInterval: 24
    }),
    getAIConfig: jest.fn().mockReturnValue({
      modelPath: './models/test.gguf',
      modelType: 'llama-hub',
      maxTokens: 200,
      temperature: 0.7,
      enabled: false
    }),
    getNotionConfig: jest.fn().mockReturnValue({
      apiKey: 'test-api-key',
      databaseId: 'test-database-id',
      workspaceId: 'test-workspace-id',
      gtdDatabaseId: 'test-gtd-database-id',
      projectsDatabaseId: 'test-projects-database-id'
    }),
    getSyncConfig: jest.fn().mockReturnValue({
      enabled: false,
      interval: 30000,
      autoSync: false
    }),
    getUserSettings: jest.fn().mockReturnValue({})
  }))
}));

// Mock the SQLite database service
jest.mock('@/services/sqliteDatabase', () => ({
  SQLiteDatabaseService: jest.fn().mockImplementation(() => ({
    getData: jest.fn().mockResolvedValue({
      inboxItems: [],
      gtdItems: [],
      projects: [],
      aiSessions: [],
      reviewSessions: []
    }),
    getInboxItems: jest.fn().mockResolvedValue([]),
    getUnprocessedInboxItems: jest.fn().mockResolvedValue([]),
    createInboxItem: jest.fn().mockResolvedValue({
      id: 'test-id',
      content: 'Test item',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    }),
    backup: jest.fn().mockResolvedValue(undefined),
    getUserAccount: jest.fn().mockResolvedValue(null),
    createUserAccount: jest.fn().mockResolvedValue({}),
    updateUserLastLogin: jest.fn().mockResolvedValue({}),
    setUserSetting: jest.fn().mockResolvedValue({}),
    getUserSetting: jest.fn().mockResolvedValue(null),
    getAllUserSettings: jest.fn().mockResolvedValue({})
  }))
}));

// Mock the Notion service
jest.mock('@/services/notionService', () => ({
  NotionService: jest.fn().mockImplementation(() => ({
    createDatabase: jest.fn().mockResolvedValue({ id: 'test-db' }),
    syncItem: jest.fn().mockResolvedValue('test-id'),
    syncProject: jest.fn().mockResolvedValue('test-id'),
    getNotionItems: jest.fn().mockResolvedValue([])
  }))
}));

// Mock the cloud sync service
jest.mock('@/services/cloudSyncService', () => ({
  CloudSyncService: jest.fn().mockImplementation(() => ({
    syncToCloud: jest.fn().mockResolvedValue({
      success: true,
      itemsSynced: 0,
      errors: []
    }),
    syncFromCloud: jest.fn().mockResolvedValue({
      success: true,
      itemsSynced: 0,
      errors: []
    }),
    getSyncStatus: jest.fn().mockResolvedValue({
      lastSync: new Date(),
      itemsPending: 0,
      conflicts: 0,
      status: 'synced'
    })
  }))
}));

// Mock the data export service
jest.mock('@/services/dataExportService', () => ({
  DataExportService: jest.fn().mockImplementation(() => ({
    exportToJSON: jest.fn().mockResolvedValue({
      success: true,
      itemsExported: 0,
      filePath: 'test.json'
    }),
    exportToCSV: jest.fn().mockResolvedValue({
      success: true,
      itemsExported: 0,
      filePath: 'test.csv'
    }),
    exportToNotion: jest.fn().mockResolvedValue({
      success: true,
      itemsExported: 0
    })
  }))
}));

// Mock the data migration service
jest.mock('@/services/dataMigrationService', () => ({
  DataMigrationService: jest.fn().mockImplementation(() => ({
    migrateToSQLite: jest.fn().mockResolvedValue({
      success: true,
      version: '2.0.0',
      itemsMigrated: 0,
      errors: []
    }),
    migrateSchema: jest.fn().mockResolvedValue({
      success: true,
      version: '1.0.0',
      itemsMigrated: 0,
      errors: []
    }),
    getMigrationHistory: jest.fn().mockResolvedValue([])
  }))
}));

// Mock the database optimizer
jest.mock('@/services/databaseOptimizer', () => ({
  DatabaseOptimizer: jest.fn().mockImplementation(() => ({
    optimizeSchema: jest.fn().mockResolvedValue(undefined),
    analyzePerformance: jest.fn().mockResolvedValue({
      queryTime: 0.1,
      indexUsage: 0.8,
      dataSize: 1024,
      fragmentationLevel: 0.2
    }),
    runMaintenance: jest.fn().mockResolvedValue({
      success: true,
      operationsPerformed: ['vacuum', 'analyze']
    })
  }))
}));

// Mock the voice recognition service
jest.mock('@/services/voiceRecognition', () => ({
  VoiceRecognitionService: jest.fn().mockImplementation(() => ({
    subscribe: jest.fn(() => jest.fn()),
    getState: jest.fn(() => ({
      isSupported: false,
      isListening: false,
      isProcessing: false,
    })),
    isSupported: jest.fn(() => false),
    isListening: jest.fn(() => false),
    getTranscript: jest.fn(() => undefined),
    startListening: jest.fn(),
    stopListening: jest.fn(),
    clearTranscript: jest.fn(),
  })),
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider>
    <AccessibilityProvider>
      {children}
    </AccessibilityProvider>
  </ThemeProvider>
);

describe('App', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the main application', async () => {
    await act(async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );
    });
    
    expect(screen.getByText('Lucce')).toBeInTheDocument();
    expect(screen.getByText('Capture')).toBeInTheDocument();
    expect(screen.getByText('Inbox (0)')).toBeInTheDocument();
  });

  it('switches between capture and inbox views', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );
    });
    
    const inboxButton = screen.getByText('Inbox (0)');
    
    await act(async () => {
      await user.click(inboxButton);
    });
    
    expect(screen.getByText('Inbox Items')).toBeInTheDocument();
    expect(screen.getByText('No items in inbox')).toBeInTheDocument();
  });

  it('shows capture interface by default', async () => {
    await act(async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );
    });
    
    expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Type your thoughts here... or use voice input')).toBeInTheDocument();
  });
});
