import { 
  ReviewSession, 
  ReviewMetrics, 
  ReviewChecklist, 
  ReviewChecklistItem, 
  TrendData, 
  TrendDataPoint,
  ReviewReminder,
  AIAccuracyMetrics,
  UserBehaviorInsights,
  ReviewType
} from '@/types/review';

describe('Review Types', () => {
  describe('ReviewSession', () => {
    it('should create a valid review session', () => {
      const session: ReviewSession = {
        id: 'session-123',
        type: 'daily',
        startTime: new Date('2025-01-27T09:00:00Z'),
        status: 'in-progress',
        itemsProcessed: 5,
        aiSuggestionsAccepted: 3,
        aiSuggestionsRejected: 2,
        duration: 300 // 5 minutes
      };

      expect(session.id).toBe('session-123');
      expect(session.type).toBe('daily');
      expect(session.status).toBe('in-progress');
      expect(session.itemsProcessed).toBe(5);
    });

    it('should support completed review session', () => {
      const session: ReviewSession = {
        id: 'session-456',
        type: 'weekly',
        startTime: new Date('2025-01-27T09:00:00Z'),
        endTime: new Date('2025-01-27T10:30:00Z'),
        status: 'completed',
        itemsProcessed: 15,
        aiSuggestionsAccepted: 12,
        aiSuggestionsRejected: 3,
        duration: 5400, // 90 minutes
        notes: 'Completed all weekly review tasks'
      };

      expect(session.status).toBe('completed');
      expect(session.endTime).toBeDefined();
      expect(session.notes).toBe('Completed all weekly review tasks');
    });

    it('should support skipped review session', () => {
      const session: ReviewSession = {
        id: 'session-789',
        type: 'daily',
        startTime: new Date('2025-01-27T09:00:00Z'),
        status: 'skipped',
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      };

      expect(session.status).toBe('skipped');
      expect(session.itemsProcessed).toBe(0);
    });
  });

  describe('ReviewMetrics', () => {
    it('should create valid review metrics', () => {
      const metrics: ReviewMetrics = {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420, // 7 minutes
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date('2025-01-27T10:00:00Z'),
        streakDays: 12,
        totalReviewsCompleted: 45
      };

      expect(metrics.dailyReviewCompletionRate).toBe(0.85);
      expect(metrics.aiAccuracyRate).toBe(0.92);
      expect(metrics.streakDays).toBe(12);
    });

    it('should support zero values for new users', () => {
      const metrics: ReviewMetrics = {
        dailyReviewCompletionRate: 0,
        weeklyReviewCompletionRate: 0,
        averageProcessingTime: 0,
        aiAccuracyRate: 0,
        productivityScore: 0,
        lastUpdated: new Date(),
        streakDays: 0,
        totalReviewsCompleted: 0
      };

      expect(metrics.dailyReviewCompletionRate).toBe(0);
      expect(metrics.streakDays).toBe(0);
    });
  });

  describe('ReviewChecklist', () => {
    it('should create a valid review checklist', () => {
      const checklistItem: ReviewChecklistItem = {
        id: 'item-1',
        title: 'Process Inbox',
        description: 'Review and process all unprocessed inbox items',
        required: true,
        category: 'inbox'
      };

      const checklist: ReviewChecklist = {
        id: 'checklist-daily-123',
        type: 'daily',
        items: [checklistItem],
        completedItems: [],
        completedAt: undefined
      };

      expect(checklist.type).toBe('daily');
      expect(checklist.items).toHaveLength(1);
      expect(checklist.completedItems).toHaveLength(0);
    });

    it('should support completed checklist', () => {
      const checklistItem: ReviewChecklistItem = {
        id: 'item-1',
        title: 'Process Inbox',
        description: 'Review and process all unprocessed inbox items',
        required: true,
        category: 'inbox'
      };

      const checklist: ReviewChecklist = {
        id: 'checklist-daily-123',
        type: 'daily',
        items: [checklistItem],
        completedItems: ['item-1'],
        completedAt: new Date('2025-01-27T10:00:00Z')
      };

      expect(checklist.completedItems).toContain('item-1');
      expect(checklist.completedAt).toBeDefined();
    });
  });

  describe('TrendData', () => {
    it('should create valid trend data', () => {
      const dataPoint: TrendDataPoint = {
        date: new Date('2025-01-27T00:00:00Z'),
        value: 8.5,
        label: 'Productivity Score'
      };

      const trendData: TrendData = {
        period: 'daily',
        dataPoints: [dataPoint],
        trend: 'up',
        changePercentage: 12.5
      };

      expect(trendData.period).toBe('daily');
      expect(trendData.trend).toBe('up');
      expect(trendData.changePercentage).toBe(12.5);
      expect(trendData.dataPoints).toHaveLength(1);
    });

    it('should support different trend directions', () => {
      const upTrend: TrendData = {
        period: 'weekly',
        dataPoints: [],
        trend: 'up',
        changePercentage: 5.2
      };

      const downTrend: TrendData = {
        period: 'monthly',
        dataPoints: [],
        trend: 'down',
        changePercentage: -3.1
      };

      const stableTrend: TrendData = {
        period: 'daily',
        dataPoints: [],
        trend: 'stable',
        changePercentage: 0
      };

      expect(upTrend.trend).toBe('up');
      expect(downTrend.trend).toBe('down');
      expect(stableTrend.trend).toBe('stable');
    });
  });

  describe('ReviewReminder', () => {
    it('should create a valid review reminder', () => {
      const reminder: ReviewReminder = {
        id: 'reminder-123',
        type: 'daily',
        scheduledTime: new Date('2025-01-27T09:00:00Z'),
        isActive: true,
        message: 'Time for your daily review!'
      };

      expect(reminder.type).toBe('daily');
      expect(reminder.isActive).toBe(true);
      expect(reminder.message).toBe('Time for your daily review!');
    });
  });

  describe('AIAccuracyMetrics', () => {
    it('should create valid AI accuracy metrics', () => {
      const metrics: AIAccuracyMetrics = {
        totalSuggestions: 100,
        acceptedSuggestions: 85,
        rejectedSuggestions: 15,
        accuracyRate: 0.85,
        averageConfidence: 0.78,
        lastUpdated: new Date('2025-01-27T10:00:00Z')
      };

      expect(metrics.accuracyRate).toBe(0.85);
      expect(metrics.totalSuggestions).toBe(100);
      expect(metrics.acceptedSuggestions + metrics.rejectedSuggestions).toBe(100);
    });
  });

  describe('UserBehaviorInsights', () => {
    it('should create valid user behavior insights', () => {
      const insights: UserBehaviorInsights = {
        mostProductiveTimeOfDay: '09:00-11:00',
        averageReviewDuration: 15, // minutes
        preferredReviewType: 'daily',
        commonSkipReasons: ['No time', 'Too many items'],
        improvementSuggestions: ['Try shorter review sessions', 'Use AI suggestions more'],
        lastUpdated: new Date('2025-01-27T10:00:00Z')
      };

      expect(insights.mostProductiveTimeOfDay).toBe('09:00-11:00');
      expect(insights.preferredReviewType).toBe('daily');
      expect(insights.commonSkipReasons).toHaveLength(2);
      expect(insights.improvementSuggestions).toHaveLength(2);
    });
  });

  describe('ReviewType', () => {
    it('should support all review types', () => {
      const daily: ReviewType = 'daily';
      const weekly: ReviewType = 'weekly';
      const monthly: ReviewType = 'monthly';

      expect(daily).toBe('daily');
      expect(weekly).toBe('weekly');
      expect(monthly).toBe('monthly');
    });
  });
});
