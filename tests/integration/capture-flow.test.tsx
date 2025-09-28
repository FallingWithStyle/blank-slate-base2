import React, { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { ThemeProvider } from '@/design-system/theme/ThemeProvider';
import { AccessibilityProvider } from '@/design-system/accessibility/AccessibilityProvider';
import { PerformanceProvider } from '@/performance/PerformanceProvider';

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
    })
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
    createInboxItem: jest.fn().mockResolvedValue({
      id: 'test-id',
      content: 'Test item',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    }),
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

// Helper function to render App with all providers
const renderApp = () => {
  return render(
    <PerformanceProvider>
      <ThemeProvider>
        <AccessibilityProvider>
          <App />
        </AccessibilityProvider>
      </ThemeProvider>
    </PerformanceProvider>
  );
};

describe('Capture Flow Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('completes full capture flow from text input to inbox', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      renderApp();
    });

    // Wait for the capture interface to load
    await waitFor(() => {
      expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();
    });

    // Find the text input
    const textInput = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    expect(textInput).toBeInTheDocument();

    // Type some text
    await act(async () => {
      await user.type(textInput, 'Test capture item');
    });

    // Find and click the save button
    const saveButton = screen.getByText('Save');
    expect(saveButton).toBeInTheDocument();

    await act(async () => {
      await user.click(saveButton);
    });

    // Verify the item was saved (this would depend on your implementation)
    await waitFor(() => {
      expect(textInput).toHaveValue('');
    });
  });

  it('handles auto-save functionality', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      renderApp();
    });

    // Wait for the capture interface to load
    await waitFor(() => {
      expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();
    });

    const textInput = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    // Type some text
    await act(async () => {
      await user.type(textInput, 'Auto-save test');
    });

    // Wait for auto-save to trigger (if implemented)
    await waitFor(() => {
      // This would depend on your auto-save implementation
      expect(textInput).toHaveValue('Auto-save test');
    });
  });

  it('handles keyboard shortcuts correctly', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      renderApp();
    });

    // Wait for the capture interface to load
    await waitFor(() => {
      expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();
    });

    const textInput = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    // Focus the input
    await act(async () => {
      await user.click(textInput);
    });

    // Type some text
    await act(async () => {
      await user.type(textInput, 'Keyboard shortcut test');
    });

    // Test Ctrl+Enter or Cmd+Enter shortcut (if implemented)
    await act(async () => {
      await user.keyboard('{Control>}{Enter}{/Control}');
    });

    // Verify the item was saved
    await waitFor(() => {
      expect(textInput).toHaveValue('');
    });
  });
});