import React from 'react';
import { render, screen } from '@testing-library/react';
import App from '@/App';
import { ThemeProvider } from '@/design-system/theme/ThemeProvider';
import { AccessibilityProvider } from '@/design-system/accessibility/AccessibilityProvider';
import { PerformanceProvider } from '@/performance/PerformanceProvider';

// Mock the services
jest.mock('@/services/browserDatabase', () => ({
  BrowserDatabaseService: jest.fn().mockImplementation(() => ({
    getInboxItems: jest.fn().mockResolvedValue([]),
    getUnprocessedInboxItems: jest.fn().mockResolvedValue([]),
  })),
}));

jest.mock('@/services/aiService', () => ({
  AIService: jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue(undefined),
  })),
}));

jest.mock('@/services/reviewService', () => ({
  ReviewService: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('@/services/cloudSyncService', () => ({
  CloudSyncService: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('@/services/dataExportService', () => ({
  DataExportService: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('@/services/dataMigrationService', () => ({
  DataMigrationService: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('@/services/databaseOptimizer', () => ({
  DatabaseOptimizer: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('@/services/notionService', () => ({
  NotionService: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('@/services/configService', () => ({
  ConfigService: jest.fn().mockImplementation(() => ({
    getDatabaseConfig: jest.fn().mockReturnValue({}),
    getAIConfig: jest.fn().mockReturnValue({}),
    getNotionConfig: jest.fn().mockReturnValue({}),
    getSyncConfig: jest.fn().mockReturnValue({ enabled: false }),
    getUserSettings: jest.fn().mockReturnValue({}),
  })),
}));

jest.mock('@/services/userSettingsService', () => ({
  UserSettingsService: jest.fn().mockImplementation(() => ({})),
}));

// Mock the child components
jest.mock('@/components/CaptureInterface', () => ({
  CaptureInterface: () => <div data-testid="capture-interface">Capture Interface</div>,
}));

jest.mock('@/components/ProcessingInterface', () => ({
  ProcessingInterface: () => <div data-testid="processing-interface">Processing Interface</div>,
}));

jest.mock('@/components/DailyReviewInterface', () => ({
  DailyReviewInterface: () => <div data-testid="daily-review-interface">Daily Review Interface</div>,
}));

jest.mock('@/components/WeeklyReviewDashboard', () => ({
  WeeklyReviewDashboard: () => <div data-testid="weekly-review-dashboard">Weekly Review Dashboard</div>,
}));

jest.mock('@/components/AnalyticsDashboard', () => ({
  AnalyticsDashboard: () => <div data-testid="analytics-dashboard">Analytics Dashboard</div>,
}));

jest.mock('@/components/DataManagementDashboard', () => ({
  DataManagementDashboard: () => <div data-testid="data-management-dashboard">Data Management Dashboard</div>,
}));

jest.mock('@/components/SettingsInterface', () => ({
  SettingsInterface: () => <div data-testid="settings-interface">Settings Interface</div>,
}));

jest.mock('@/components/SyncStatusIndicator', () => ({
  SyncStatusIndicator: () => <div data-testid="sync-status-indicator">Sync Status Indicator</div>,
}));

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider>
    <AccessibilityProvider>
      {children}
    </AccessibilityProvider>
  </ThemeProvider>
);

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

describe('App Component Migration', () => {
  it('should render with design system components', () => {
    renderApp();

    // Check if the main app structure is rendered
    expect(screen.getByText('Lucce')).toBeInTheDocument();
    
    // Check if navigation buttons are rendered
    expect(screen.getByText('Capture')).toBeInTheDocument();
    expect(screen.getByText('Inbox (0)')).toBeInTheDocument();
    expect(screen.getByText('Process (0)')).toBeInTheDocument();
    expect(screen.getByText('Daily Review')).toBeInTheDocument();
    expect(screen.getByText('Weekly Review')).toBeInTheDocument();
    expect(screen.getByText('Analytics')).toBeInTheDocument();
    expect(screen.getByText('Data Management')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('should render capture interface by default', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );
    expect(screen.getByTestId('capture-interface')).toBeInTheDocument();
  });

  it('should render inbox view when clicked', async () => {
    renderApp();
    
    const inboxButton = screen.getByText('Inbox (0)');
    inboxButton.click();
    
    // Wait for the state change to take effect
    await screen.findByText('Inbox Items');
    expect(screen.getByText('No items in inbox')).toBeInTheDocument();
  });
});
