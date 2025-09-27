import { BrowserDatabaseService } from './browserDatabase';
import { AIService } from './aiService';
import { 
  ReviewSession, 
  ReviewMetrics, 
  ReviewChecklist, 
  ReviewReminder,
  AIAccuracyMetrics,
  UserBehaviorInsights,
  TrendData,
  ReviewType 
} from '@/types/review';

export class ReviewService {
  constructor(
    private databaseService: BrowserDatabaseService,
    private aiService: AIService
  ) {}

  // Review Session Management
  async startReviewSession(type: ReviewType): Promise<ReviewSession> {
    const sessionData = {
      type,
      startTime: new Date(),
      status: 'in-progress' as const,
      itemsProcessed: 0,
      aiSuggestionsAccepted: 0,
      aiSuggestionsRejected: 0,
      duration: 0
    };

    return await this.databaseService.createReviewSession(sessionData);
  }

  async completeReviewSession(sessionId: string): Promise<void> {
    const session = await this.databaseService.getReviewSession(sessionId);
    if (!session) {
      throw new Error('Review session not found');
    }

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - session.startTime.getTime()) / 1000);

    await this.databaseService.updateReviewSession(sessionId, {
      status: 'completed',
      endTime,
      duration
    });

    // Update review metrics after completion
    await this.updateReviewMetrics();
  }

  async skipReviewSession(sessionId: string): Promise<void> {
    const session = await this.databaseService.getReviewSession(sessionId);
    if (!session) {
      throw new Error('Review session not found');
    }

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - session.startTime.getTime()) / 1000);

    await this.databaseService.updateReviewSession(sessionId, {
      status: 'skipped',
      endTime,
      duration
    });
  }

  async getActiveReviewSession(): Promise<ReviewSession | null> {
    const sessions = await this.databaseService.getReviewSessions(1, 0);
    const activeSession = sessions.find(session => session.status === 'in-progress');
    return activeSession || null;
  }

  // Review History
  async getReviewHistory(limit: number, offset: number): Promise<ReviewSession[]> {
    return await this.databaseService.getReviewSessions(limit, offset);
  }

  async getReviewSession(id: string): Promise<ReviewSession | null> {
    return await this.databaseService.getReviewSession(id);
  }

  async deleteReviewSession(id: string): Promise<void> {
    await this.databaseService.deleteReviewSession(id);
  }

  // Metrics and Analytics
  async getReviewMetrics(): Promise<ReviewMetrics> {
    const metrics = await this.databaseService.getReviewMetrics();
    
    if (!metrics) {
      // Return default metrics for new users
      return {
        dailyReviewCompletionRate: 0,
        weeklyReviewCompletionRate: 0,
        averageProcessingTime: 0,
        aiAccuracyRate: 0,
        productivityScore: 0,
        lastUpdated: new Date(),
        streakDays: 0,
        totalReviewsCompleted: 0
      };
    }

    return metrics;
  }

  async calculateProductivityTrends(period: 'daily' | 'weekly' | 'monthly'): Promise<TrendData> {
    return await this.databaseService.calculateProductivityTrends(period);
  }

  async getAIAccuracyMetrics(): Promise<AIAccuracyMetrics> {
    return await this.databaseService.getAIAccuracyMetrics();
  }

  async getUserBehaviorInsights(): Promise<UserBehaviorInsights> {
    const sessions = await this.databaseService.getReviewSessions(100, 0);
    const metrics = await this.getReviewMetrics();

    // Calculate most productive time of day
    const timeSlots = this.calculateTimeSlots(sessions);
    const mostProductiveTime = this.findMostProductiveTimeSlot(timeSlots);

    // Calculate average review duration
    const completedSessions = sessions.filter(s => s.status === 'completed');
    const averageDuration = completedSessions.length > 0 
      ? completedSessions.reduce((sum, s) => sum + s.duration, 0) / completedSessions.length / 60 // Convert to minutes
      : 0;

    // Determine preferred review type
    const typeCounts = this.countReviewTypes(sessions);
    const preferredReviewType = this.findPreferredReviewType(typeCounts);

    // Analyze skip reasons (simplified - in real implementation, this would track actual reasons)
    const commonSkipReasons = this.analyzeSkipReasons(sessions);

    // Generate improvement suggestions
    const improvementSuggestions = this.generateImprovementSuggestions(metrics, sessions);

    // Calculate most active days
    const dayCounts: { [key: string]: number } = {};
    completedSessions.forEach(session => {
      const day = session.startTime.toLocaleDateString('en-US', { weekday: 'long' });
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });
    
    const mostActiveDays = Object.entries(dayCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([day]) => day);

    return {
      mostActiveDays: mostActiveDays.length > 0 ? mostActiveDays : ['Monday', 'Wednesday', 'Friday'],
      mostUsedFeatures: ['Inbox Processing', 'Next Actions Review', 'Project Management'],
      averageSessionDuration: Math.round(averageDuration * 60), // Convert back to seconds
      lastUpdated: new Date(),
    };
  }

  // Review Checklists
  async getReviewChecklist(type: ReviewType): Promise<ReviewChecklist> {
    let checklist = await this.databaseService.getReviewChecklist(type);
    
    if (!checklist) {
      // Create default checklist if none exists
      checklist = this.createDefaultChecklist(type);
      await this.databaseService.saveReviewChecklist(checklist);
    }

    return checklist;
  }

  async updateChecklistProgress(checklistId: string, itemId: string, completed: boolean): Promise<void> {
    await this.databaseService.updateChecklistProgress(checklistId, itemId, completed);
  }

  async completeChecklist(checklistId: string): Promise<void> {
    await this.databaseService.completeChecklist(checklistId, new Date());
  }

  // Review Reminders
  async scheduleReviewReminder(type: ReviewType, time: Date): Promise<void> {
    const reminder: ReviewReminder = {
      id: this.generateId(),
      type,
      scheduledTime: time,
      isActive: true,
      message: this.getReminderMessage(type)
    };

    await this.databaseService.createReviewReminder(reminder);
  }

  async getUpcomingReminders(): Promise<ReviewReminder[]> {
    return await this.databaseService.getUpcomingReminders();
  }

  async dismissReminder(reminderId: string): Promise<void> {
    await this.databaseService.dismissReminder(reminderId);
  }

  // Private helper methods
  private async updateReviewMetrics(): Promise<void> {
    const sessions = await this.databaseService.getReviewSessions(100, 0);
    const completedSessions = sessions.filter(s => s.status === 'completed');
    
    // Calculate daily completion rate (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentSessions = completedSessions.filter(s => s.startTime >= thirtyDaysAgo);
    const dailySessions = recentSessions.filter(s => s.type === 'daily');
    const weeklySessions = recentSessions.filter(s => s.type === 'weekly');
    
    const dailyReviewCompletionRate = this.calculateCompletionRate(dailySessions, 30);
    const weeklyReviewCompletionRate = this.calculateCompletionRate(weeklySessions, 4); // 4 weeks
    
    // Calculate average processing time
    const averageProcessingTime = completedSessions.length > 0
      ? completedSessions.reduce((sum, s) => sum + s.duration, 0) / completedSessions.length
      : 0;

    // Calculate AI accuracy rate
    const aiAccuracyMetrics = await this.databaseService.getAIAccuracyMetrics();
    
    // Calculate productivity score (simplified)
    const productivityScore = this.calculateProductivityScore(completedSessions);
    
    // Calculate streak days
    const streakDays = this.calculateStreakDays(completedSessions);

    const metrics: ReviewMetrics = {
      dailyReviewCompletionRate,
      weeklyReviewCompletionRate,
      averageProcessingTime,
      aiAccuracyRate: aiAccuracyMetrics.accuracyRate,
      productivityScore,
      lastUpdated: new Date(),
      streakDays,
      totalReviewsCompleted: completedSessions.length
    };

    await this.databaseService.saveReviewMetrics(metrics);
  }

  private calculateCompletionRate(sessions: ReviewSession[], expectedCount: number): number {
    if (expectedCount === 0) return 0;
    return Math.min(sessions.length / expectedCount, 1);
  }

  private calculateProductivityScore(sessions: ReviewSession[]): number {
    if (sessions.length === 0) return 0;
    
    const totalScore = sessions.reduce((sum, session) => {
      const baseScore = Math.min(session.itemsProcessed * 0.5, 10);
      const aiAccuracy = session.aiSuggestionsAccepted / 
        (session.aiSuggestionsAccepted + session.aiSuggestionsRejected || 1);
      const timeEfficiency = Math.max(0, 1 - (session.duration / 3600));
      
      return sum + (baseScore + aiAccuracy * 2 + timeEfficiency);
    }, 0);

    return Math.round((totalScore / sessions.length) * 10) / 10;
  }

  private calculateStreakDays(sessions: ReviewSession[]): number {
    if (sessions.length === 0) return 0;

    const sortedSessions = sessions
      .filter(s => s.status === 'completed')
      .sort((a, b) => b.startTime.getTime() - a.startTime.getTime());

    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    for (const session of sortedSessions) {
      const sessionDate = new Date(session.startTime);
      sessionDate.setHours(0, 0, 0, 0);

      if (sessionDate.getTime() === currentDate.getTime()) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else if (sessionDate.getTime() < currentDate.getTime()) {
        break;
      }
    }

    return streak;
  }

  private createDefaultChecklist(type: ReviewType): ReviewChecklist {
    const baseItems: ReviewChecklistItem[] = [
      {
        id: 'inbox-process',
        title: 'Process Inbox',
        description: 'Review and process all unprocessed inbox items',
        required: true,
        category: 'inbox'
      },
      {
        id: 'next-actions-review',
        title: 'Review Next Actions',
        description: 'Review and update next actions list',
        required: true,
        category: 'next-actions'
      }
    ];

    if (type === 'weekly') {
      baseItems.push(
        {
          id: 'project-review',
          title: 'Review Projects',
          description: 'Review all active projects and their status',
          required: true,
          category: 'projects'
        },
        {
          id: 'waiting-for-followup',
          title: 'Follow up on Waiting For',
          description: 'Contact people for updates on waiting for items',
          required: true,
          category: 'waiting-for'
        },
        {
          id: 'someday-maybe-review',
          title: 'Review Someday/Maybe',
          description: 'Review and update someday/maybe list',
          required: false,
          category: 'someday-maybe'
        }
      );
    }

    return {
      id: `checklist-${type}-${this.generateId()}`,
      type,
      items: baseItems,
      completedItems: [],
      completedAt: undefined
    };
  }

  private getReminderMessage(type: ReviewType): string {
    const messages = {
      daily: 'Time for your daily review! Process your inbox and review next actions.',
      weekly: 'Time for your weekly review! Complete your comprehensive system review.',
      monthly: 'Time for your monthly review! Reflect on your productivity and goals.'
    };
    return messages[type];
  }

  private calculateTimeSlots(sessions: ReviewSession[]): Map<string, number> {
    const timeSlots = new Map<string, number>();
    
    sessions.forEach(session => {
      const hour = session.startTime.getHours();
      const slot = `${hour.toString().padStart(2, '0')}:00-${(hour + 1).toString().padStart(2, '0')}:00`;
      timeSlots.set(slot, (timeSlots.get(slot) || 0) + 1);
    });

    return timeSlots;
  }

  private findMostProductiveTimeSlot(timeSlots: Map<string, number>): string {
    let maxCount = 0;
    let mostProductive = '09:00-10:00'; // Default

    timeSlots.forEach((count, slot) => {
      if (count > maxCount) {
        maxCount = count;
        mostProductive = slot;
      }
    });

    return mostProductive;
  }

  private countReviewTypes(sessions: ReviewSession[]): Map<ReviewType, number> {
    const counts = new Map<ReviewType, number>();
    
    sessions.forEach(session => {
      counts.set(session.type, (counts.get(session.type) || 0) + 1);
    });

    return counts;
  }

  private findPreferredReviewType(typeCounts: Map<ReviewType, number>): ReviewType {
    let maxCount = 0;
    let preferred: ReviewType = 'daily';

    typeCounts.forEach((count, type) => {
      if (count > maxCount) {
        maxCount = count;
        preferred = type;
      }
    });

    return preferred;
  }

  private analyzeSkipReasons(sessions: ReviewSession[]): string[] {
    // Simplified analysis - in real implementation, this would track actual skip reasons
    const skippedSessions = sessions.filter(s => s.status === 'skipped');
    
    if (skippedSessions.length === 0) return [];
    
    // Mock common reasons based on session characteristics
    const reasons = [];
    
    if (skippedSessions.some(s => s.duration < 60)) {
      reasons.push('No time');
    }
    
    if (skippedSessions.some(s => s.itemsProcessed === 0)) {
      reasons.push('Empty inbox');
    }
    
    if (reasons.length === 0) {
      reasons.push('Other commitments');
    }

    return reasons;
  }

  private generateImprovementSuggestions(metrics: ReviewMetrics, sessions: ReviewSession[]): string[] {
    const suggestions = [];

    if (metrics.dailyReviewCompletionRate < 0.8) {
      suggestions.push('Try to complete daily reviews more consistently');
    }

    if (metrics.averageProcessingTime > 1800) { // 30 minutes
      suggestions.push('Consider shorter, more focused review sessions');
    }

    if (metrics.aiAccuracyRate < 0.7) {
      suggestions.push('Review AI suggestions more carefully before accepting');
    }

    if (sessions.filter(s => s.status === 'skipped').length > sessions.length * 0.3) {
      suggestions.push('Set up review reminders to avoid skipping sessions');
    }

    if (suggestions.length === 0) {
      suggestions.push('Keep up the great work! Your review habits are excellent.');
    }

    return suggestions;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
