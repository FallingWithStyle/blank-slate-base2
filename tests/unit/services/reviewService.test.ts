import { ReviewService } from '@/services/reviewService';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AIService } from '@/services/aiService';
import { 
  ReviewSession, 
  ReviewMetrics, 
  ReviewChecklist, 
  ReviewChecklistItem,
  ReviewReminder,
  AIAccuracyMetrics,
  UserBehaviorInsights,
  TrendData,
  ReviewType 
} from '@/types/review';

// Mock the dependencies
jest.mock('@/services/browserDatabase');
jest.mock('@/services/aiService');

describe('ReviewService', () => {
  let reviewService: ReviewService;
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;
  let mockAIService: jest.Mocked<AIService>;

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

    reviewService = new ReviewService(mockDatabaseService, mockAIService);
  });

  describe('Review Session Management', () => {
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

      mockDatabaseService.createReviewSession.mockResolvedValue(mockSession);

      const session = await reviewService.startReviewSession('daily');

      expect(session).toEqual(mockSession);
      expect(mockDatabaseService.createReviewSession).toHaveBeenCalledWith({
        type: 'daily',
        startTime: expect.any(Date),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      });
    });

    it('should complete a review session', async () => {
      const sessionId = 'session-123';
      const mockSession: ReviewSession = {
        id: sessionId,
        type: 'daily',
        startTime: new Date('2025-01-27T09:00:00Z'),
        endTime: new Date('2025-01-27T09:15:00Z'),
        status: 'completed',
        itemsProcessed: 5,
        aiSuggestionsAccepted: 3,
        aiSuggestionsRejected: 2,
        duration: 900
      };

      mockDatabaseService.getReviewSession.mockResolvedValue(mockSession);
      mockDatabaseService.updateReviewSession.mockResolvedValue();
      mockDatabaseService.getReviewSessions.mockResolvedValue([]);
      mockDatabaseService.getReviewMetrics.mockResolvedValue({
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      });
      mockDatabaseService.getAIAccuracyMetrics.mockResolvedValue({
        totalSuggestions: 100,
        acceptedSuggestions: 85,
        rejectedSuggestions: 15,
        accuracyRate: 0.85,
        averageConfidence: 0.78,
        lastUpdated: new Date()
      });
      mockDatabaseService.saveReviewMetrics.mockResolvedValue();

      await reviewService.completeReviewSession(sessionId);

      expect(mockDatabaseService.updateReviewSession).toHaveBeenCalledWith(sessionId, {
        status: 'completed',
        endTime: expect.any(Date),
        duration: expect.any(Number)
      });
    });

    it('should skip a review session', async () => {
      const sessionId = 'session-123';
      const mockSession: ReviewSession = {
        id: sessionId,
        type: 'daily',
        startTime: new Date('2025-01-27T09:00:00Z'),
        status: 'in-progress',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      };

      mockDatabaseService.getReviewSession.mockResolvedValue(mockSession);
      mockDatabaseService.updateReviewSession.mockResolvedValue();

      await reviewService.skipReviewSession(sessionId);

      expect(mockDatabaseService.updateReviewSession).toHaveBeenCalledWith(sessionId, {
        status: 'skipped',
        endTime: expect.any(Date),
        duration: expect.any(Number)
      });
    });

    it('should get active review session', async () => {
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

      mockDatabaseService.getReviewSessions.mockResolvedValue([mockSession]);

      const activeSession = await reviewService.getActiveReviewSession();

      expect(activeSession).toEqual(mockSession);
      expect(mockDatabaseService.getReviewSessions).toHaveBeenCalledWith(1, 0);
    });

    it('should return null when no active session exists', async () => {
      mockDatabaseService.getReviewSessions.mockResolvedValue([]);

      const activeSession = await reviewService.getActiveReviewSession();

      expect(activeSession).toBeNull();
    });
  });

  describe('Review History', () => {
    it('should get review history with pagination', async () => {
      const mockSessions: ReviewSession[] = [
        {
          id: 'session-1',
          type: 'daily',
          startTime: new Date('2025-01-27T09:00:00Z'),
          status: 'completed',
          itemsProcessed: 5,
          aiSuggestionsAccepted: 3,
          aiSuggestionsRejected: 2,
          duration: 900
        },
        {
          id: 'session-2',
          type: 'weekly',
          startTime: new Date('2025-01-26T09:00:00Z'),
          status: 'completed',
          itemsProcessed: 10,
          aiSuggestionsAccepted: 8,
          aiSuggestionsRejected: 2,
          duration: 1800
        }
      ];

      mockDatabaseService.getReviewSessions.mockResolvedValue(mockSessions);

      const history = await reviewService.getReviewHistory(10, 0);

      expect(history).toEqual(mockSessions);
      expect(mockDatabaseService.getReviewSessions).toHaveBeenCalledWith(10, 0);
    });

    it('should get a specific review session', async () => {
      const sessionId = 'session-123';
      const mockSession: ReviewSession = {
        id: sessionId,
        type: 'daily',
        startTime: new Date('2025-01-27T09:00:00Z'),
        status: 'completed',
        itemsProcessed: 5,
        aiSuggestionsAccepted: 3,
        aiSuggestionsRejected: 2,
        duration: 900
      };

      mockDatabaseService.getReviewSession.mockResolvedValue(mockSession);

      const session = await reviewService.getReviewSession(sessionId);

      expect(session).toEqual(mockSession);
      expect(mockDatabaseService.getReviewSession).toHaveBeenCalledWith(sessionId);
    });

    it('should delete a review session', async () => {
      const sessionId = 'session-123';
      mockDatabaseService.deleteReviewSession.mockResolvedValue();

      await reviewService.deleteReviewSession(sessionId);

      expect(mockDatabaseService.deleteReviewSession).toHaveBeenCalledWith(sessionId);
    });
  });

  describe('Metrics and Analytics', () => {
    it('should get review metrics', async () => {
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

      mockDatabaseService.getReviewMetrics.mockResolvedValue(mockMetrics);

      const metrics = await reviewService.getReviewMetrics();

      expect(metrics).toEqual(mockMetrics);
      expect(mockDatabaseService.getReviewMetrics).toHaveBeenCalled();
    });

    it('should calculate productivity trends', async () => {
      const mockTrendData: TrendData = {
        period: 'daily',
        dataPoints: [
          {
            date: new Date('2025-01-25T00:00:00Z'),
            value: 7.5,
            label: 'daily review'
          },
          {
            date: new Date('2025-01-26T00:00:00Z'),
            value: 8.0,
            label: 'daily review'
          }
        ],
        trend: 'up',
        changePercentage: 6.67
      };

      mockDatabaseService.calculateProductivityTrends.mockResolvedValue(mockTrendData);

      const trends = await reviewService.calculateProductivityTrends('daily');

      expect(trends).toEqual(mockTrendData);
      expect(mockDatabaseService.calculateProductivityTrends).toHaveBeenCalledWith('daily');
    });

    it('should get AI accuracy metrics', async () => {
      const mockAccuracyMetrics: AIAccuracyMetrics = {
        totalSuggestions: 100,
        acceptedSuggestions: 85,
        rejectedSuggestions: 15,
        accuracyRate: 0.85,
        averageConfidence: 0.78,
        lastUpdated: new Date('2025-01-27T10:00:00Z')
      };

      mockDatabaseService.getAIAccuracyMetrics.mockResolvedValue(mockAccuracyMetrics);

      const accuracyMetrics = await reviewService.getAIAccuracyMetrics();

      expect(accuracyMetrics).toEqual(mockAccuracyMetrics);
      expect(mockDatabaseService.getAIAccuracyMetrics).toHaveBeenCalled();
    });

    it('should get user behavior insights', async () => {
      const mockInsights: UserBehaviorInsights = {
        mostProductiveTimeOfDay: '09:00-11:00',
        averageReviewDuration: 15,
        preferredReviewType: 'daily',
        commonSkipReasons: ['No time', 'Too many items'],
        improvementSuggestions: ['Try shorter review sessions', 'Use AI suggestions more'],
        lastUpdated: new Date('2025-01-27T10:00:00Z')
      };

      // Mock the database calls that would be used to calculate insights
      mockDatabaseService.getReviewSessions.mockResolvedValue([]);
      mockDatabaseService.getReviewMetrics.mockResolvedValue({
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 900, // 15 minutes
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date(),
        streakDays: 12,
        totalReviewsCompleted: 45
      });

      const insights = await reviewService.getUserBehaviorInsights();

      expect(insights).toBeDefined();
      expect(insights.mostActiveDays).toBeDefined();
      expect(insights.mostUsedFeatures).toBeDefined();
      expect(insights.averageSessionDuration).toBeDefined();
    });
  });

  describe('Review Checklists', () => {
    it('should get review checklist', async () => {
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
          }
        ],
        completedItems: [],
        completedAt: undefined
      };

      mockDatabaseService.getReviewChecklist.mockResolvedValue(mockChecklist);

      const checklist = await reviewService.getReviewChecklist('daily');

      expect(checklist).toEqual(mockChecklist);
      expect(mockDatabaseService.getReviewChecklist).toHaveBeenCalledWith('daily');
    });

    it('should update checklist progress', async () => {
      const checklistId = 'checklist-123';
      const itemId = 'item-1';
      const completed = true;

      mockDatabaseService.updateChecklistProgress.mockResolvedValue();

      await reviewService.updateChecklistProgress(checklistId, itemId, completed);

      expect(mockDatabaseService.updateChecklistProgress).toHaveBeenCalledWith(
        checklistId, 
        itemId, 
        completed
      );
    });

    it('should complete checklist', async () => {
      const checklistId = 'checklist-123';
      mockDatabaseService.completeChecklist.mockResolvedValue();

      await reviewService.completeChecklist(checklistId);

      expect(mockDatabaseService.completeChecklist).toHaveBeenCalledWith(
        checklistId, 
        expect.any(Date)
      );
    });
  });

  describe('Review Reminders', () => {
    it('should schedule review reminder', async () => {
      const type: ReviewType = 'daily';
      const time = new Date('2025-01-27T09:00:00Z');
      mockDatabaseService.createReviewReminder.mockResolvedValue();

      await reviewService.scheduleReviewReminder(type, time);

      expect(mockDatabaseService.createReviewReminder).toHaveBeenCalledWith({
        id: expect.any(String),
        type,
        scheduledTime: time,
        isActive: true,
        message: expect.any(String)
      });
    });

    it('should get upcoming reminders', async () => {
      const mockReminders: ReviewReminder[] = [
        {
          id: 'reminder-1',
          type: 'daily',
          scheduledTime: new Date('2025-01-27T09:00:00Z'),
          isActive: true,
          message: 'Time for your daily review!'
        }
      ];

      mockDatabaseService.getUpcomingReminders.mockResolvedValue(mockReminders);

      const reminders = await reviewService.getUpcomingReminders();

      expect(reminders).toEqual(mockReminders);
      expect(mockDatabaseService.getUpcomingReminders).toHaveBeenCalled();
    });

    it('should dismiss reminder', async () => {
      const reminderId = 'reminder-123';
      mockDatabaseService.dismissReminder.mockResolvedValue();

      await reviewService.dismissReminder(reminderId);

      expect(mockDatabaseService.dismissReminder).toHaveBeenCalledWith(reminderId);
    });
  });
});
