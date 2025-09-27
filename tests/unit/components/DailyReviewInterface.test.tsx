import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { DailyReviewInterface } from '@/components/DailyReviewInterface';
import { ReviewService } from '@/services/reviewService';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AIService } from '@/services/aiService';
import { InboxItem, GTDItem } from '@/types';
import { ReviewSession, ReviewChecklist } from '@/types/review';

const mockUseReviewSystem = require('@/hooks/useReviewSystem').useReviewSystem;

// Mock the services
jest.mock('@/services/browserDatabase');
jest.mock('@/services/aiService');
jest.mock('@/services/reviewService');

// Mock the useReviewSystem hook
jest.mock('@/hooks/useReviewSystem', () => ({
  useReviewSystem: jest.fn(),
}));

describe('DailyReviewInterface', () => {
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
      status: 'unprocessed'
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
    }
  ];

  const mockChecklist: ReviewChecklist = {
    id: 'checklist-daily-123',
    type: 'daily',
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
        title: 'Review Next Actions',
        description: 'Review and update next actions list',
        required: true,
        category: 'next-actions'
      }
    ],
    completedItems: [],
    completedAt: undefined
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
    mockDatabaseService.getNextActions.mockResolvedValue(mockGTDItems);
    mockReviewService.getReviewChecklist.mockResolvedValue(mockChecklist);
    mockReviewService.getActiveReviewSession.mockResolvedValue(null);
    mockReviewService.getReviewMetrics.mockResolvedValue({
      dailyReviewCompletionRate: 0.85,
      weeklyReviewCompletionRate: 0.75,
      averageProcessingTime: 420,
      aiAccuracyRate: 0.92,
      productivityScore: 8.5,
      lastUpdated: new Date(),
      streakDays: 12,
      totalReviewsCompleted: 45
    });
    mockReviewService.startReviewSession.mockResolvedValue({
      id: 'session-123',
      type: 'daily',
      startTime: new Date(),
      status: 'in-progress',
      itemsProcessed: 0,
      aiSuggestionsAccepted: 0,
      aiSuggestionsRejected: 0,
      duration: 0
    });
    mockReviewService.completeReviewSession.mockResolvedValue();
    mockReviewService.updateChecklistProgress.mockResolvedValue();

    // Setup useReviewSystem hook mock
    mockUseReviewSystem.mockReturnValue({
      currentSession: null,
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: null,
      inboxItems: [],
      nextActions: [],
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 2, isComplete: false }),
      clearError: jest.fn(),
    });
  });

  it('should render daily review interface', async () => {
    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    // Wait for initial loading to complete
    await waitFor(() => {
      expect(screen.getByText('Start Daily Review')).toBeInTheDocument();
    });

    expect(screen.getByText('Daily Review')).toBeInTheDocument();
  });

  it('should start review session when start button is clicked', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'daily',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: mockChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems,
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 2, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Review in Progress')).toBeInTheDocument();
    });
  });

  it('should display inbox items for processing', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'daily',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: mockChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems,
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 2, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Call dentist to schedule appointment')).toBeInTheDocument();
      expect(screen.getByText('Review quarterly budget report')).toBeInTheDocument();
    });
  });

  it('should display next actions for review', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'daily',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: mockChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems,
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 2, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();
    });
  });

  it('should allow marking checklist items as complete', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'daily',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: mockChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems,
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 2, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      const checkbox = screen.getByRole('checkbox', { name: /process inbox/i });
      fireEvent.click(checkbox);
    });

    expect(mockReviewService.updateChecklistProgress).toHaveBeenCalledWith(
      'checklist-daily-123',
      'item-1',
      true
    );
  });

  it('should complete review when all required items are done', async () => {
    // Mock checklist with one completed item
    const completedChecklist: ReviewChecklist = {
      ...mockChecklist,
      completedItems: ['item-1', 'item-2']
    };

    mockReviewService.getReviewChecklist.mockResolvedValue(completedChecklist);

    // Mock the hook to return an active session with completed checklist
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'daily',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: completedChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems,
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 2, total: 2, isComplete: true }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      const completeButton = screen.getByText('Complete Review');
      fireEvent.click(completeButton);
    });

    expect(mockReviewService.completeReviewSession).toHaveBeenCalled();
  });

  it('should show progress indicator', async () => {
    // Mock the hook to return an active session
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'daily',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: mockChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems,
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 2, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Progress: 0/2')).toBeInTheDocument();
    });
  });

  it('should handle review completion', async () => {
    // Mock checklist with completed items to enable the complete button
    const completedChecklist: ReviewChecklist = {
      ...mockChecklist,
      completedItems: ['item-1', 'item-2']
    };

    mockReviewService.getReviewChecklist.mockResolvedValue(completedChecklist);

    // Mock the hook to return an active session with completed checklist
    mockUseReviewSystem.mockReturnValue({
      currentSession: {
        id: 'session-123',
        type: 'daily',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      },
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: completedChecklist,
      inboxItems: mockInboxItems,
      nextActions: mockGTDItems,
      isLoading: false,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 2, total: 2, isComplete: true }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      const completeButton = screen.getByText('Complete Review');
      expect(completeButton).not.toBeDisabled();
      fireEvent.click(completeButton);
    });

    // Just verify that the complete review was called
    expect(mockReviewService.completeReviewSession).toHaveBeenCalled();
  });

  it('should handle errors gracefully', async () => {
    // Mock the hook to return an error state
    mockUseReviewSystem.mockReturnValue({
      currentSession: null,
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: null,
      inboxItems: [],
      nextActions: [],
      isLoading: false,
      error: 'Failed to start review',
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 2, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Error: Failed to start review')).toBeInTheDocument();
    });
  });

  it('should show loading state during operations', async () => {
    // Mock the hook to return a loading state
    mockUseReviewSystem.mockReturnValue({
      currentSession: null,
      reviewMetrics: {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      },
      currentChecklist: null,
      inboxItems: [],
      nextActions: [],
      isLoading: true,
      error: null,
      isReviewCompleted: false,
      startReview: mockReviewService.startReviewSession,
      completeReview: mockReviewService.completeReviewSession,
      skipReview: mockReviewService.skipReviewSession,
      loadMetrics: jest.fn().mockResolvedValue({}),
      updateChecklistItem: mockReviewService.updateChecklistProgress,
      getProgress: jest.fn().mockReturnValue({ completed: 0, total: 2, isComplete: false }),
      clearError: jest.fn(),
    });

    render(<DailyReviewInterface databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    expect(screen.getByText('Starting review...')).toBeInTheDocument();
  });
});
