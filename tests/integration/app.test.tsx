import React, { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { ThemeProvider } from '@/design-system/theme/ThemeProvider';
import { AccessibilityProvider } from '@/design-system/accessibility/AccessibilityProvider';

// Mock all services
jest.mock('@/services/configService', () => ({
  ConfigService: jest.fn().mockImplementation(() => ({
    getDatabaseConfig: () => ({
      path: ':memory:',
      autoBackup: false,
      backupInterval: 24
    }),
    getAIConfig: () => ({
      modelPath: './models/test.gguf',
      modelType: 'llama-hub',
      maxTokens: 200,
      temperature: 0.7,
      enabled: false
    }),
    getNotionConfig: () => ({
      apiKey: 'test-api-key',
      databaseId: 'test-database-id',
      workspaceId: 'test-workspace-id',
      gtdDatabaseId: 'test-gtd-database-id',
      projectsDatabaseId: 'test-projects-database-id'
    }),
    getSyncConfig: () => ({
      enabled: false,
      interval: 30000,
      autoSync: false
    }),
    getUserSettings: () => ({})
  }))
}));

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
    createInboxItem: jest.fn().mockResolvedValue({}),
    updateInboxItem: jest.fn().mockResolvedValue({}),
    deleteInboxItem: jest.fn().mockResolvedValue({}),
    getGTDItems: jest.fn().mockResolvedValue([]),
    createGTDItem: jest.fn().mockResolvedValue({}),
    updateGTDItem: jest.fn().mockResolvedValue({}),
    deleteGTDItem: jest.fn().mockResolvedValue({}),
    getProjects: jest.fn().mockResolvedValue([]),
    createProject: jest.fn().mockResolvedValue({}),
    updateProject: jest.fn().mockResolvedValue({}),
    deleteProject: jest.fn().mockResolvedValue({}),
    getAISessions: jest.fn().mockResolvedValue([]),
    createAISession: jest.fn().mockResolvedValue({}),
    getReviewSessions: jest.fn().mockResolvedValue([]),
    createReviewSession: jest.fn().mockResolvedValue({}),
    getUserAccount: jest.fn().mockResolvedValue(null),
    createUserAccount: jest.fn().mockResolvedValue({}),
    updateUserLastLogin: jest.fn().mockResolvedValue({}),
    setUserSetting: jest.fn().mockResolvedValue({}),
    getUserSetting: jest.fn().mockResolvedValue(null),
    getAllUserSettings: jest.fn().mockResolvedValue({})
  }))
}));

jest.mock('@/services/aiService', () => ({
  AIService: jest.fn().mockImplementation(() => ({
    generateSuggestions: jest.fn().mockResolvedValue([]),
    isEnabled: jest.fn().mockReturnValue(false),
    initialize: jest.fn().mockResolvedValue(undefined)
  }))
}));

jest.mock('@/services/reviewService', () => ({
  ReviewService: jest.fn().mockImplementation(() => ({
    getReviewData: jest.fn().mockResolvedValue({}),
    createReviewSession: jest.fn().mockResolvedValue({}),
    updateReviewSession: jest.fn().mockResolvedValue({})
  }))
}));

jest.mock('@/services/notionService', () => ({
  NotionService: jest.fn().mockImplementation(() => ({
    getSyncStatus: jest.fn().mockResolvedValue({
      status: 'synced',
      lastSync: new Date(),
      itemsPending: 0,
      conflicts: 0
    }),
    syncItem: jest.fn().mockResolvedValue({}),
    syncProject: jest.fn().mockResolvedValue({}),
    getNotionItems: jest.fn().mockResolvedValue([])
  }))
}));

jest.mock('@/services/cloudSyncService', () => ({
  CloudSyncService: jest.fn().mockImplementation(() => ({
    getSyncStatus: jest.fn().mockResolvedValue({
      status: 'synced',
      lastSync: new Date(),
      itemsPending: 0,
      conflicts: 0
    }),
    syncToCloud: jest.fn().mockResolvedValue({}),
    syncFromCloud: jest.fn().mockResolvedValue({})
  }))
}));

jest.mock('@/services/dataExportService', () => ({
  DataExportService: jest.fn().mockImplementation(() => ({
    exportToJSON: jest.fn().mockResolvedValue({}),
    exportToCSV: jest.fn().mockResolvedValue({}),
    exportToNotion: jest.fn().mockResolvedValue({})
  }))
}));

jest.mock('@/services/dataMigrationService', () => ({
  DataMigrationService: jest.fn().mockImplementation(() => ({
    migrateToSQLite: jest.fn().mockResolvedValue({}),
    migrateSchema: jest.fn().mockResolvedValue({}),
    rollbackMigration: jest.fn().mockResolvedValue({})
  }))
}));

jest.mock('@/services/databaseOptimizer', () => ({
  DatabaseOptimizer: jest.fn().mockImplementation(() => ({
    analyzePerformance: jest.fn().mockResolvedValue({}),
    runMaintenance: jest.fn().mockResolvedValue({}),
    optimizeSchema: jest.fn().mockResolvedValue({})
  }))
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(() => JSON.stringify({ inboxItems: [], gtdItems: [], projects: [] })),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock voice recognition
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

describe('App Integration', () => {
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

  it('handles text input and saving', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    const saveButton = screen.getByText('Save');
    
    // Type content
    await act(async () => {
      await user.type(textarea, 'Test item');
    });
    
    expect(textarea).toHaveValue('Test item');
    expect(saveButton).toBeEnabled();
    
    // Save the item
    await act(async () => {
      await user.click(saveButton);
    });
    
    // Verify the item was saved (this would depend on your implementation)
    // Note: We're now using SQLite instead of localStorage
    
    // Verify textarea is cleared
    expect(textarea).toHaveValue('');
  });
});
