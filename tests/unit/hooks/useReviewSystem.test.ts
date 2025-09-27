import { renderHook, act } from '@testing-library/react';
import { useReviewSystem } from '@/hooks/useReviewSystem';
import { ReviewService } from '@/services/reviewService';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AIService } from '@/services/aiService';
import { 
  ReviewSession, 
  ReviewMetrics, 
  ReviewChecklist,
  ReviewType 
} from '@/types/review';

// Mock the services
jest.mock('@/services/browserDatabase');
jest.mock('@/services/aiService');
jest.mock('@/services/reviewService');

describe('useReviewSystem', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;
  let mockAIService: jest.Mocked<AIService>;
  let mockReviewService: jest.Mocked<ReviewService>;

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
  });

  it('should initialize with default state', async () => {
    mockReviewService.getActiveReviewSession.mockResolvedValue(null);
    mockReviewService.getReviewMetrics.mockResolvedValue({
      dailyReviewCompletionRate: 0,
      weeklyReviewCompletionRate: 0,
      averageProcessingTime: 0,
      aiAccuracyRate: 0,
      productivityScore: 0,
      lastUpdated: new Date(),
      streakDays: 0,
      totalReviewsCompleted: 0
    });

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    await act(async () => {
      // Wait for the effect to run
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.currentSession).toBeNull();
    expect(result.current.reviewMetrics).toBeDefined();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should start a review session', async () => {
    const mockSession: ReviewSession = {
      id: 'session-123',
      type: 'daily',
      startTime: new Date('2025-01-27T09:00:00Z'),
      status: 'in-progress',
      itemsProcessed: 0,
      aiSuggestionsAccepted: 0,
      aiSuggestionsRejected: 0,
      duration: 0
    };

    // Mock initial data loading
    mockReviewService.getActiveReviewSession.mockResolvedValue(null);
    mockReviewService.getReviewMetrics.mockResolvedValue({
      dailyReviewCompletionRate: 0,
      weeklyReviewCompletionRate: 0,
      averageProcessingTime: 0,
      aiAccuracyRate: 0,
      productivityScore: 0,
      lastUpdated: new Date(),
      streakDays: 0,
      totalReviewsCompleted: 0
    });
    mockReviewService.startReviewSession.mockResolvedValue(mockSession);

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    // Wait for initial loading to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    await act(async () => {
      await result.current.startReview('daily');
    });

    expect(result.current.currentSession).toEqual(mockSession);
    expect(result.current.isLoading).toBe(false);
    expect(mockReviewService.startReviewSession).toHaveBeenCalledWith('daily');
  });

  it('should complete a review session', async () => {
    const mockSession: ReviewSession = {
      id: 'session-123',
      type: 'daily',
      startTime: new Date('2025-01-27T09:00:00Z'),
      status: 'in-progress',
      itemsProcessed: 5,
      aiSuggestionsAccepted: 3,
      aiSuggestionsRejected: 2,
      duration: 0
    };

    // Mock initial data loading
    mockReviewService.getActiveReviewSession.mockResolvedValue(null);
    mockReviewService.getReviewMetrics.mockResolvedValue({
      dailyReviewCompletionRate: 0,
      weeklyReviewCompletionRate: 0,
      averageProcessingTime: 0,
      aiAccuracyRate: 0,
      productivityScore: 0,
      lastUpdated: new Date(),
      streakDays: 0,
      totalReviewsCompleted: 0
    });
    mockReviewService.startReviewSession.mockResolvedValue(mockSession);
    mockReviewService.completeReviewSession.mockResolvedValue();

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    // Wait for initial loading to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    // Start review
    await act(async () => {
      await result.current.startReview('daily');
    });

    // Complete review
    await act(async () => {
      await result.current.completeReview();
    });

    expect(mockReviewService.completeReviewSession).toHaveBeenCalledWith('session-123');
    expect(result.current.currentSession).toBeNull();
  });

  it('should skip a review session', async () => {
    const mockSession: ReviewSession = {
      id: 'session-123',
      type: 'daily',
      startTime: new Date('2025-01-27T09:00:00Z'),
      status: 'in-progress',
      itemsProcessed: 0,
      aiSuggestionsAccepted: 0,
      aiSuggestionsRejected: 0,
      duration: 0
    };

    // Mock initial data loading
    mockReviewService.getActiveReviewSession.mockResolvedValue(null);
    mockReviewService.getReviewMetrics.mockResolvedValue({
      dailyReviewCompletionRate: 0,
      weeklyReviewCompletionRate: 0,
      averageProcessingTime: 0,
      aiAccuracyRate: 0,
      productivityScore: 0,
      lastUpdated: new Date(),
      streakDays: 0,
      totalReviewsCompleted: 0
    });
    mockReviewService.startReviewSession.mockResolvedValue(mockSession);
    mockReviewService.skipReviewSession.mockResolvedValue();

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    // Wait for initial loading to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    // Start review
    await act(async () => {
      await result.current.startReview('daily');
    });

    // Skip review
    await act(async () => {
      await result.current.skipReview();
    });

    expect(mockReviewService.skipReviewSession).toHaveBeenCalledWith('session-123');
    expect(result.current.currentSession).toBeNull();
  });

  it('should load review metrics', async () => {
    const mockMetrics: ReviewMetrics = {
      dailyReviewCompletionRate: 0.85,
      weeklyReviewCompletionRate: 0.75,
      averageProcessingTime: 420,
      aiAccuracyRate: 0.92,
      productivityScore: 8.5,
      lastUpdated: new Date('2025-01-27T10:00:00Z'),
      streakDays: 12,
      totalReviewsCompleted: 45
    };

    mockReviewService.getReviewMetrics.mockResolvedValue(mockMetrics);

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    await act(async () => {
      await result.current.loadMetrics();
    });

    expect(result.current.reviewMetrics).toEqual(mockMetrics);
    expect(mockReviewService.getReviewMetrics).toHaveBeenCalled();
  });

  it('should handle errors during review operations', async () => {
    const errorMessage = 'Failed to start review session';
    mockReviewService.startReviewSession.mockRejectedValue(new Error(errorMessage));

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    await act(async () => {
      await result.current.startReview('daily');
    });

    expect(result.current.error).toBe(errorMessage);
    expect(result.current.isLoading).toBe(false);
  });

  it('should handle errors during metrics loading', async () => {
    const errorMessage = 'Failed to load metrics';
    mockReviewService.getReviewMetrics.mockRejectedValue(new Error(errorMessage));

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    await act(async () => {
      await result.current.loadMetrics();
    });

    expect(result.current.error).toBe(errorMessage);
  });

  it('should clear error when starting new operation', async () => {
    const errorMessage = 'Previous error';
    mockReviewService.startReviewSession.mockRejectedValueOnce(new Error(errorMessage));
    mockReviewService.startReviewSession.mockResolvedValueOnce({
      id: 'session-123',
      type: 'daily',
      startTime: new Date(),
      status: 'in-progress',
      itemsProcessed: 0,
      aiSuggestionsAccepted: 0,
      aiSuggestionsRejected: 0,
      duration: 0
    });

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    // First call fails
    await act(async () => {
      await result.current.startReview('daily');
    });

    expect(result.current.error).toBe(errorMessage);

    // Second call succeeds
    await act(async () => {
      await result.current.startReview('daily');
    });

    expect(result.current.error).toBeNull();
    expect(result.current.currentSession).toBeDefined();
  });

  it('should set loading state during operations', async () => {
    let resolveStartReview: (value: ReviewSession) => void;
    const startReviewPromise = new Promise<ReviewSession>((resolve) => {
      resolveStartReview = resolve;
    });

    mockReviewService.startReviewSession.mockReturnValue(startReviewPromise);

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    // Start review operation
    act(() => {
      result.current.startReview('daily');
    });

    expect(result.current.isLoading).toBe(true);

    // Resolve the promise
    await act(async () => {
      resolveStartReview!({
        id: 'session-123',
        type: 'daily',
        startTime: new Date(),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      });
    });

    expect(result.current.isLoading).toBe(false);
  });

  it('should load existing active session on mount', async () => {
    const mockSession: ReviewSession = {
      id: 'session-123',
      type: 'daily',
      startTime: new Date('2025-01-27T09:00:00Z'),
      status: 'in-progress',
      itemsProcessed: 2,
      aiSuggestionsAccepted: 1,
      aiSuggestionsRejected: 1,
      duration: 300
    };

    mockReviewService.getActiveReviewSession.mockResolvedValue(mockSession);

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    await act(async () => {
      // Wait for the effect to run
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.currentSession).toEqual(mockSession);
    expect(mockReviewService.getActiveReviewSession).toHaveBeenCalled();
  });

  it('should load metrics on mount', async () => {
    const mockMetrics: ReviewMetrics = {
      dailyReviewCompletionRate: 0.85,
      weeklyReviewCompletionRate: 0.75,
      averageProcessingTime: 420,
      aiAccuracyRate: 0.92,
      productivityScore: 8.5,
      lastUpdated: new Date('2025-01-27T10:00:00Z'),
      streakDays: 12,
      totalReviewsCompleted: 45
    };

    mockReviewService.getActiveReviewSession.mockResolvedValue(null);
    mockReviewService.getReviewMetrics.mockResolvedValue(mockMetrics);

    const { result } = renderHook(() => useReviewSystem(mockReviewService, mockDatabaseService));

    await act(async () => {
      // Wait for the effect to run
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.reviewMetrics).toEqual(mockMetrics);
    expect(mockReviewService.getReviewMetrics).toHaveBeenCalled();
  });
});
