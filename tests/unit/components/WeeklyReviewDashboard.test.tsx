import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { WeeklyReviewDashboard } from '@/components/WeeklyReviewDashboard';
import { ReviewService } from '@/services/reviewService';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AIService } from '@/services/aiService';
import { InboxItem, GTDItem, Project } from '@/types';
import { ReviewSession, ReviewChecklist, ReviewMetrics } from '@/types/review';

// Mock the services
jest.mock('@/services/browserDatabase');
jest.mock('@/services/aiService');
jest.mock('@/services/reviewService');

// Mock the useReviewSystem hook
jest.mock('@/hooks/useReviewSystem', () => ({
  useReviewSystem: jest.fn(),
}));

const mockUseReviewSystem = require('@/hooks/useReviewSystem').useReviewSystem;

describe('WeeklyReviewDashboard', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;
  let mockAIService: jest.Mocked<AIService>;
  let mockReviewService: jest.Mocked<ReviewService>;

  const mockInboxItems: InboxItem[] = [
    {
      id: 'inbox-1',
      content: 'Call dentist to schedule appointment',
      source: 'text',
      createdAt: new Date('2025-01-27T09:00:00Z'),
      modifiedAt: new Date('2025-01-27T09:00:00Z'),
      status: 'unprocessed'
    },
    {
      id: 'inbox-2',
      content: 'Review quarterly budget report',
      source: 'voice',
      createdAt: new Date('2025-01-27T09:05:00Z'),
      modifiedAt: new Date('2025-01-27T09:05:00Z'),
      status: 'processed'
    }
  ];

  const mockNextActions: GTDItem[] = [
    {
      id: 'na-1',
      content: 'Call John about project Y',
      category: 'next-actions',
      status: 'pending',
      createdAt: new Date('2025-01-27T09:00:00Z'),
      priority: 'high'
    }
  ];

  const mockGTDItems: GTDItem[] = [
    {
      id: 'gtd-1',
      content: 'Buy groceries',
      category: 'next-actions',
      priority: 'high',
      createdAt: new Date('2025-01-27T08:00:00Z'),
      modifiedAt: new Date('2025-01-27T08:00:00Z')
    },
    {
      id: 'gtd-2',
      content: 'Wait for client feedback on proposal',
      category: 'waiting-for',
      priority: 'medium',
      createdAt: new Date('2025-01-26T10:00:00Z'),
      modifiedAt: new Date('2025-01-26T10:00:00Z')
    },
    {
      id: 'gtd-3',
      content: 'Learn Spanish',
      category: 'someday-maybe',
      priority: 'low',
      createdAt: new Date('2025-01-25T15:00:00Z'),
      modifiedAt: new Date('2025-01-25T15:00:00Z')
    }
  ];

  const mockProjects: Project[] = [
    {
      id: 'project-1',
      name: 'Website Redesign',
      description: 'Complete redesign of company website',
      status: 'active',
      createdAt: new Date('2025-01-20T09:00:00Z'),
      modifiedAt: new Date('2025-01-27T09:00:00Z')
    },
    {
      id: 'project-2',
      name: 'Q1 Marketing Campaign',
      description: 'Launch new marketing campaign for Q1',
      status: 'on-hold',
      createdAt: new Date('2025-01-15T09:00:00Z'),
      modifiedAt: new Date('2025-01-25T09:00:00Z')
    }
  ];

  const mockWeeklyChecklist: ReviewChecklist = {
    id: 'checklist-weekly-123',
    type: 'weekly',
    items: [
      {
        id: 'item-1',
        title: 'Process Inbox',
        description: 'Review and process all unprocessed inbox items',
        required: true,
        category: 'inbox'
      },
      {
        id: 'item-2',
        title: 'Review Projects',
        description: 'Review all active projects and their status',
        required: true,
        category: 'projects'
      },
      {
        id: 'item-3',
        title: 'Follow up on Waiting For',
        description: 'Contact people for updates on waiting for items',
        required: true,
        category: 'waiting-for'
      },
      {
        id: 'item-4',
        title: 'Review Someday/Maybe',
        description: 'Review and update someday/maybe list',
        required: false,
        category: 'someday-maybe'
      }
    ],
    completedItems: [],
    completedAt: undefined
  };

  const mockReviewMetrics: ReviewMetrics = {
    dailyReviewCompletionRate: 0.85,
    weeklyReviewCompletionRate: 0.75,
    averageProcessingTime: 420,
    aiAccuracyRate: 0.92,
    productivityScore: 8.5,
    lastUpdated: new Date('2025-01-27T10:00:00Z'),
    streakDays: 12,
    totalReviewsCompleted: 45
  };

  beforeEach(() => {
    mockDatabaseService = new BrowserDatabaseService({
      path: './test-database.db',
      autoBackup: false,
      backupInterval: 24
    }) as jest.Mocked<BrowserDatabaseService>;

    mockAIService = new AIService({
      modelPath: './test-model.gguf',
      modelType: 'llama-hub',
      maxTokens: 200,
      temperature: 0.7,
      enabled: true
    }) as jest.Mocked<AIService>;

    mockReviewService = new ReviewService(mockDatabaseService, mockAIService) as jest.Mocked<ReviewService>;

    // Setup default mocks
    mockDatabaseService.getInboxItems.mockResolvedValue(mockInboxItems);
    mockDatabaseService.getNextActions.mockResolvedValue(mockGTDItems.filter(item => item.category === 'next-actions'));
    mockDatabaseService.getWaitingFor.mockResolvedValue(mockGTDItems.filter(item => item.category === 'waiting-for'));
    mockDatabaseService.getSomedayMaybe.mockResolvedValue(mockGTDItems.filter(item => item.category === 'someday-maybe'));
    mockDatabaseService.getProjects.mockResolvedValue(mockProjects);
    mockReviewService.getReviewChecklist.mockResolvedValue(mockWeeklyChecklist);
    mockReviewService.getActiveReviewSession.mockResolvedValue(null);
    mockReviewService.getReviewMetrics.mockResolvedValue(mockReviewMetrics);
    mockReviewService.startReviewSession.mockResolvedValue({
      id: 'session-123',
      type: 'weekly',
      startTime: new Date(),
      status: 'in-progress',
      itemsProcessed: 0,
      aiSuggestionsAccepted: 0,
      aiSuggestionsRejected: 0,
      duration: 0
    });
    mockReviewService.completeReviewSession.mockResolvedValue();
    mockReviewService.updateChecklistProgress.mockResolvedValue();

    // Mock useReviewSystem hook
    mockUseReviewSystem.mockReturnValue({
      currentSession: null,
      reviewMetrics: mockReviewMetrics,
      currentChecklist: null,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems.filter(item => item.category === 'next-actions'),
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 3, isComplete: false }),
      clearError: jest.fn(),
    });
  });

  it('should render weekly review dashboard', async () => {
    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    // Wait for initial loading to complete
    await waitFor(() => {
      expect(screen.getByText('Weekly Review')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Start Weekly Review')).toBeInTheDocument();
    });
  });

  it('should display system overview when not in review', async () => {
    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('System Overview')).toBeInTheDocument();
    });

    expect(screen.getByText('Inbox Items')).toBeInTheDocument();
    expect(screen.getByText('Next Actions')).toBeInTheDocument();
    expect(screen.getByText('Waiting For')).toBeInTheDocument();
    expect(screen.getByText('Someday/Maybe')).toBeInTheDocument();
    expect(screen.getByText('Active Projects')).toBeInTheDocument();
  });

         it('should start weekly review session', async () => {
           render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

           await waitFor(() => {
             expect(screen.getByText('Start Weekly Review')).toBeInTheDocument();
           });

           const startButton = screen.getByText('Start Weekly Review');
           await act(async () => {
             fireEvent.click(startButton);
           });

           await waitFor(() => {
             expect(mockReviewService.startReviewSession).toHaveBeenCalledWith('weekly');
           });

           // After clicking start, the hook should return a currentSession
           mockUseReviewSystem.mockReturnValue({
             currentSession: {
               id: 'session-123',
               type: 'weekly',
               startTime: new Date(),
               status: 'in-progress',
               itemsProcessed: 0,
               aiSuggestionsAccepted: 0,
               aiSuggestionsRejected: 0,
               duration: 0
             },
             reviewMetrics: mockReviewMetrics,
             currentChecklist: mockWeeklyChecklist,
             inboxItems: mockInboxItems,
             nextActions: mockNextActions,
             isLoading: false,
             error: null,
             isReviewCompleted: false,
             startReview: mockReviewService.startReviewSession,
             completeReview: mockReviewService.completeReviewSession,
             skipReview: mockReviewService.skipReviewSession,
             loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
             updateChecklistItem: mockReviewService.updateChecklistProgress,
             getProgress: jest.fn().mockReturnValue({ completed: 0, total: 3, isComplete: false }),
             clearError: jest.fn(),
           });

           // Re-render to apply the new mock
           render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

           await waitFor(() => {
             expect(screen.getByText('Weekly Review in Progress')).toBeInTheDocument();
           });
         });

  it('should display comprehensive checklist during review', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'weekly',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: mockReviewMetrics,
      currentChecklist: mockWeeklyChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems.filter(item => item.category === 'next-actions'),
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 3, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Weekly Review in Progress')).toBeInTheDocument();
    });

    expect(screen.getByText('Process Inbox')).toBeInTheDocument();
    expect(screen.getByText('Review Projects')).toBeInTheDocument();
    expect(screen.getByText('Follow up on Waiting For')).toBeInTheDocument();
    expect(screen.getByText('Review Someday/Maybe')).toBeInTheDocument();
  });

  it('should display project status review section', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'weekly',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: mockReviewMetrics,
      currentChecklist: mockWeeklyChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems.filter(item => item.category === 'next-actions'),
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 3, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Weekly Review in Progress')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Website Redesign')).toBeInTheDocument();
      expect(screen.getByText('Q1 Marketing Campaign')).toBeInTheDocument();
    });
  });

  it('should display waiting for follow-up section', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'weekly',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: mockReviewMetrics,
      currentChecklist: mockWeeklyChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems.filter(item => item.category === 'next-actions'),
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 3, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Weekly Review in Progress')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Wait for client feedback on proposal')).toBeInTheDocument();
    });
  });

  it('should allow marking checklist items as complete', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'weekly',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: mockReviewMetrics,
      currentChecklist: mockWeeklyChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems.filter(item => item.category === 'next-actions'),
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 3, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Weekly Review in Progress')).toBeInTheDocument();
    });

    await waitFor(() => {
      const checkbox = screen.getByRole('checkbox', { name: /process inbox/i });
      fireEvent.click(checkbox);
    });

    expect(mockReviewService.updateChecklistProgress).toHaveBeenCalledWith(
      'checklist-weekly-123',
      'item-1',
      true
    );
  });

  it('should show progress indicator for weekly review', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'weekly',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: mockReviewMetrics,
      currentChecklist: mockWeeklyChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems.filter(item => item.category === 'next-actions'),
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 3, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Weekly Review in Progress')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Progress: 0/3')).toBeInTheDocument();
    });
  });

  it('should complete weekly review when all required items are done', async () => {
    const completedChecklist: ReviewChecklist = {
      ...mockWeeklyChecklist,
      completedItems: ['item-1', 'item-2', 'item-3']
    };

    // Mock the hook to return an active session with completed checklist
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'weekly',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: mockReviewMetrics,
      currentChecklist: completedChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems.filter(item => item.category === 'next-actions'),
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 3, total: 3, isComplete: true }),
      clearError: jest.fn(),
    });

    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Weekly Review in Progress')).toBeInTheDocument();
    });

    await waitFor(() => {
      const completeButton = screen.getByText('Complete Review');
      expect(completeButton).not.toBeDisabled();
      fireEvent.click(completeButton);
    });

    expect(mockReviewService.completeReviewSession).toHaveBeenCalled();
  });

  it('should display review metrics and insights', async () => {
    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Review Insights')).toBeInTheDocument();
    });

    expect(screen.getByText('12')).toBeInTheDocument(); // streak
    expect(screen.getByText('85%')).toBeInTheDocument(); // daily completion rate
    expect(screen.getByText('75%')).toBeInTheDocument(); // weekly completion rate
  });

  it('should handle errors gracefully', async () => {
    // Mock the hook to return an error state
    mockUseReviewSystem.mockReturnValue({
      currentSession: null,
      reviewMetrics: mockReviewMetrics,
      currentChecklist: null,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems.filter(item => item.category === 'next-actions'),
      isLoading: false,
      error: 'Failed to start weekly review',
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 3, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Error: Failed to start weekly review')).toBeInTheDocument();
    });
  });

  it('should show loading state during operations', async () => {
    let resolveStartReview: (value: ReviewSession) => void;
    const startReviewPromise = new Promise<ReviewSession>((resolve) => {
      resolveStartReview = resolve;
    });

    mockReviewService.startReviewSession.mockReturnValue(startReviewPromise);

    render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Start Weekly Review')).toBeInTheDocument();
    });

    const startButton = screen.getByText('Start Weekly Review');
    await act(async () => {
      fireEvent.click(startButton);
    });

    await waitFor(() => {
      expect(screen.getByText('Starting review...')).toBeInTheDocument();
    });

    await act(async () => {
      resolveStartReview!({
        id: 'session-123',
        type: 'weekly',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      });
    });

    await waitFor(() => {
      expect(screen.queryByText('Starting review...')).not.toBeInTheDocument();
    });
  });

         it('should display system statistics', async () => {
           render(<WeeklyReviewDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

           await waitFor(() => {
             expect(screen.getByText('System Overview')).toBeInTheDocument();
           });

           // Check that we have count elements for each overview card
           const countElements = screen.getAllByText('1');
           expect(countElements.length).toBeGreaterThan(0); // At least one count element
           expect(screen.getByText('Inbox Items')).toBeInTheDocument();
           expect(screen.getByText('Next Actions')).toBeInTheDocument();
           expect(screen.getByText('Waiting For')).toBeInTheDocument();
           expect(screen.getByText('Someday/Maybe')).toBeInTheDocument();
           expect(screen.getByText('Active Projects')).toBeInTheDocument();
         });
});
