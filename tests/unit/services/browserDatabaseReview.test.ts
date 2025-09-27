import { BrowserDatabaseService } from '@/services/browserDatabase';
import { 
  ReviewSession, 
  ReviewMetrics, 
  ReviewChecklist, 
  ReviewChecklistItem,
  ReviewReminder,
  ReviewType 
} from '@/types/review';

describe('BrowserDatabaseService - Review Extensions', () => {
  let databaseService: BrowserDatabaseService;

  beforeEach(() => {
    // Create a fresh database service for each test
    databaseService = new BrowserDatabaseService({
      path: './test-database.db',
      autoBackup: false,
      backupInterval: 24
    });
  });

  afterEach(() => {
    // Clean up test data
    if (typeof window !== 'undefined') {
      localStorage.removeItem('lucce-database');
    }
  });

  describe('Review Session Management', () => {
    it('should create a review session', async () => {
      const sessionData = {
        type: 'daily' as ReviewType,
        startTime: new Date('2025-01-27T09:00:00Z'),
        status: 'in-progress' as const,
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      };

      const session = await databaseService.createReviewSession(sessionData);

      expect(session.id).toBeDefined();
      expect(session.type).toBe('daily');
      expect(session.status).toBe('in-progress');
      expect(session.startTime).toEqual(sessionData.startTime);
    });

    it('should update a review session', async () => {
      const sessionData = {
        type: 'daily' as ReviewType,
        startTime: new Date('2025-01-27T09:00:00Z'),
        status: 'in-progress' as const,
        itemsProcessed: 0,
        aiSuggestionsAccepted: 0,
        aiSuggestionsRejected: 0,
        duration: 0
      };

      const session = await databaseService.createReviewSession(sessionData);
      
      const updates = {
        status: 'completed' as const,
        endTime: new Date('2025-01-27T09:15:00Z'),
        itemsProcessed: 5,
        aiSuggestionsAccepted: 3,
        aiSuggestionsRejected: 2,
        duration: 900 // 15 minutes
      };

      await databaseService.updateReviewSession(session.id, updates);
      
      const updatedSession = await databaseService.getReviewSession(session.id);
      expect(updatedSession?.status).toBe('completed');
      expect(updatedSession?.itemsProcessed).toBe(5);
      expect(updatedSession?.duration).toBe(900);
    });

    it('should get review sessions with pagination', async () => {
      // Create multiple sessions
      for (let i = 0; i < 5; i++) {
        await databaseService.createReviewSession({
          type: 'daily' as ReviewType,
          startTime: new Date(`2025-01-${27 - i}T09:00:00Z`),
          status: 'completed' as const,
          itemsProcessed: i + 1,
          aiSuggestionsAccepted: i,
          aiSuggestionsRejected: 1,
          duration: 300 + (i * 60)
        });
      }

      const sessions = await databaseService.getReviewSessions(3, 0);
      expect(sessions).toHaveLength(3);

      const nextPage = await databaseService.getReviewSessions(3, 3);
      expect(nextPage).toHaveLength(2);
    });

    it('should delete a review session', async () => {
      const session = await databaseService.createReviewSession({
        type: 'daily' as ReviewType,
        startTime: new Date('2025-01-27T09:00:00Z'),
        status: 'completed' as const,
        itemsProcessed: 5,
        aiSuggestionsAccepted: 3,
        aiSuggestionsRejected: 2,
        duration: 900
      });

      await databaseService.deleteReviewSession(session.id);
      
      const deletedSession = await databaseService.getReviewSession(session.id);
      expect(deletedSession).toBeNull();
    });
  });

  describe('Review Metrics Management', () => {
    it('should save and retrieve review metrics', async () => {
      const metrics: ReviewMetrics = {
        dailyReviewCompletionRate: 0.85,
        weeklyReviewCompletionRate: 0.75,
        averageProcessingTime: 420,
        aiAccuracyRate: 0.92,
        productivityScore: 8.5,
        lastUpdated: new Date('2025-01-27T10:00:00Z'),
        streakDays: 12,
        totalReviewsCompleted: 45
      };

      await databaseService.saveReviewMetrics(metrics);
      const retrievedMetrics = await databaseService.getReviewMetrics();

      expect(retrievedMetrics).toEqual(metrics);
    });

    it('should update existing review metrics', async () => {
      const initialMetrics: ReviewMetrics = {
        dailyReviewCompletionRate: 0.8,
        weeklyReviewCompletionRate: 0.7,
        averageProcessingTime: 400,
        aiAccuracyRate: 0.9,
        productivityScore: 8.0,
        lastUpdated: new Date('2025-01-26T10:00:00Z'),
        streakDays: 10,
        totalReviewsCompleted: 40
      };

      await databaseService.saveReviewMetrics(initialMetrics);

      const updatedMetrics: ReviewMetrics = {
        ...initialMetrics,
        dailyReviewCompletionRate: 0.85,
        streakDays: 11,
        totalReviewsCompleted: 41,
        lastUpdated: new Date('2025-01-27T10:00:00Z')
      };

      await databaseService.saveReviewMetrics(updatedMetrics);
      const retrievedMetrics = await databaseService.getReviewMetrics();

      expect(retrievedMetrics.dailyReviewCompletionRate).toBe(0.85);
      expect(retrievedMetrics.streakDays).toBe(11);
      expect(retrievedMetrics.totalReviewsCompleted).toBe(41);
    });
  });

  describe('Review Checklist Management', () => {
    it('should create and retrieve a review checklist', async () => {
      const checklistItems: ReviewChecklistItem[] = [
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
      ];

      const checklist: ReviewChecklist = {
        id: 'checklist-daily-123',
        type: 'daily',
        items: checklistItems,
        completedItems: [],
        completedAt: undefined
      };

      await databaseService.saveReviewChecklist(checklist);
      const retrievedChecklist = await databaseService.getReviewChecklist('daily');

      expect(retrievedChecklist).toEqual(checklist);
    });

    it('should update checklist progress', async () => {
      const checklistItems: ReviewChecklistItem[] = [
        {
          id: 'item-1',
          title: 'Process Inbox',
          description: 'Review and process all unprocessed inbox items',
          required: true,
          category: 'inbox'
        }
      ];

      const checklist: ReviewChecklist = {
        id: 'checklist-daily-123',
        type: 'daily',
        items: checklistItems,
        completedItems: [],
        completedAt: undefined
      };

      await databaseService.saveReviewChecklist(checklist);
      
      // Mark item as completed
      await databaseService.updateChecklistProgress('checklist-daily-123', 'item-1', true);
      
      const updatedChecklist = await databaseService.getReviewChecklist('daily');
      expect(updatedChecklist?.completedItems).toContain('item-1');
    });

    it('should complete a checklist', async () => {
      const checklistItems: ReviewChecklistItem[] = [
        {
          id: 'item-1',
          title: 'Process Inbox',
          description: 'Review and process all unprocessed inbox items',
          required: true,
          category: 'inbox'
        }
      ];

      const checklist: ReviewChecklist = {
        id: 'checklist-daily-123',
        type: 'daily',
        items: checklistItems,
        completedItems: ['item-1'],
        completedAt: undefined
      };

      await databaseService.saveReviewChecklist(checklist);
      
      const completionTime = new Date('2025-01-27T10:00:00Z');
      await databaseService.completeChecklist('checklist-daily-123', completionTime);
      
      const completedChecklist = await databaseService.getReviewChecklist('daily');
      expect(completedChecklist?.completedAt).toEqual(completionTime);
    });
  });

  describe('Review Reminders Management', () => {
    it('should create and retrieve review reminders', async () => {
      const futureTime = new Date();
      futureTime.setHours(futureTime.getHours() + 1); // 1 hour from now
      
      const reminder: ReviewReminder = {
        id: 'reminder-123',
        type: 'daily',
        scheduledTime: futureTime,
        isActive: true,
        message: 'Time for your daily review!'
      };

      await databaseService.createReviewReminder(reminder);
      const reminders = await databaseService.getUpcomingReminders();

      expect(reminders).toHaveLength(1);
      expect(reminders[0]).toEqual(reminder);
    });

    it('should dismiss a review reminder', async () => {
      const reminder: ReviewReminder = {
        id: 'reminder-123',
        type: 'daily',
        scheduledTime: new Date('2025-01-27T09:00:00Z'),
        isActive: true,
        message: 'Time for your daily review!'
      };

      await databaseService.createReviewReminder(reminder);
      await databaseService.dismissReminder('reminder-123');
      
      const reminders = await databaseService.getUpcomingReminders();
      expect(reminders).toHaveLength(0);
    });
  });

  describe('Review Analytics', () => {
    it('should calculate productivity trends', async () => {
      // Create multiple completed sessions for trend calculation
      // Using different item counts to create clear productivity differences
      const sessions = [
        { date: '2025-01-25', itemsProcessed: 3, aiAccepted: 2, aiRejected: 1, duration: 600 },
        { date: '2025-01-26', itemsProcessed: 5, aiAccepted: 4, aiRejected: 1, duration: 900 },
        { date: '2025-01-27', itemsProcessed: 8, aiAccepted: 7, aiRejected: 1, duration: 1200 }
      ];

      for (const session of sessions) {
        await databaseService.createReviewSession({
          type: 'daily' as ReviewType,
          startTime: new Date(`${session.date}T09:00:00Z`),
          endTime: new Date(`${session.date}T09:15:00Z`),
          status: 'completed' as const,
          itemsProcessed: session.itemsProcessed,
          aiSuggestionsAccepted: session.aiAccepted,
          aiSuggestionsRejected: session.aiRejected,
          duration: session.duration
        });
      }

      const trends = await databaseService.calculateProductivityTrends('daily');
      expect(trends.period).toBe('daily');
      expect(trends.dataPoints).toHaveLength(3);
      expect(trends.trend).toBe('up');
    });

    it('should calculate AI accuracy metrics', async () => {
      // Create sessions with AI interactions
      const session1 = await databaseService.createReviewSession({
        type: 'daily' as ReviewType,
        startTime: new Date('2025-01-27T09:00:00Z'),
        status: 'completed' as const,
        itemsProcessed: 5,
        aiSuggestionsAccepted: 4,
        aiSuggestionsRejected: 1,
        duration: 900
      });

      const session2 = await databaseService.createReviewSession({
        type: 'daily' as ReviewType,
        startTime: new Date('2025-01-28T09:00:00Z'),
        status: 'completed' as const,
        itemsProcessed: 3,
        aiSuggestionsAccepted: 2,
        aiSuggestionsRejected: 1,
        duration: 600
      });

      const accuracyMetrics = await databaseService.getAIAccuracyMetrics();
      
      expect(accuracyMetrics.totalSuggestions).toBe(8); // 4+1+2+1
      expect(accuracyMetrics.acceptedSuggestions).toBe(6); // 4+2
      expect(accuracyMetrics.rejectedSuggestions).toBe(2); // 1+1
      expect(accuracyMetrics.accuracyRate).toBe(0.75); // 6/8
    });
  });
});
