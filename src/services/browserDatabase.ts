import { InboxItem, GTDItem, Project, DatabaseConfig, AISuggestions, GTDCategory } from '@/types';
import { AISession, AISessionHistory } from '@/types/ai';
import { 
  ReviewSession, 
  ReviewMetrics, 
  ReviewChecklist, 
  ReviewReminder, 
  AIAccuracyMetrics, 
  TrendData, 
  TrendDataPoint,
  ReviewType 
} from '@/types/review';
import { CacheManager } from '@/performance/CacheManager';

export class BrowserDatabaseService {
  private config: DatabaseConfig;
  private storageKey = 'lucce-database';
  private cache: CacheManager;

  constructor(config: DatabaseConfig) {
    this.config = config;
    this.cache = new CacheManager({
      maxSize: 1000,
      defaultTTL: 5 * 60 * 1000, // 5 minutes
      strategy: 'lru'
    });
    this.initializeStorage();
  }

  private initializeStorage(): void {
    if (typeof window === 'undefined') return;

    const existingData = localStorage.getItem(this.storageKey);
    if (!existingData) {
      const initialData = {
        inboxItems: [],
        gtdItems: [],
        projects: [],
        version: '1.0.0',
      };
      localStorage.setItem(this.storageKey, JSON.stringify(initialData));
    }
  }

  public getData(): any {
    if (typeof window === 'undefined') return { inboxItems: [], gtdItems: [], projects: [] };
    
    const data = localStorage.getItem(this.storageKey);
    if (!data) return { inboxItems: [], gtdItems: [], projects: [] };
    
    const parsed = JSON.parse(data);
    
    // Convert date strings back to Date objects
    if (parsed.inboxItems) {
      parsed.inboxItems.forEach((item: any) => {
        item.createdAt = new Date(item.createdAt);
        item.modifiedAt = new Date(item.modifiedAt);
      });
    }
    
    if (parsed.gtdItems) {
      parsed.gtdItems.forEach((item: any) => {
        item.createdAt = new Date(item.createdAt);
        item.modifiedAt = new Date(item.modifiedAt);
        if (item.dueDate) item.dueDate = new Date(item.dueDate);
        if (item.completedAt) item.completedAt = new Date(item.completedAt);
      });
    }
    
    if (parsed.projects) {
      parsed.projects.forEach((project: any) => {
        project.createdAt = new Date(project.createdAt);
        project.modifiedAt = new Date(project.modifiedAt);
        if (project.completedAt) project.completedAt = new Date(project.completedAt);
      });
    }
    
    if (parsed.aiSessionHistory && parsed.aiSessionHistory.sessions) {
      parsed.aiSessionHistory.sessions.forEach((session: any) => {
        session.startTime = new Date(session.startTime);
        if (session.endTime) session.endTime = new Date(session.endTime);
      });
    }
    
    return parsed;
  }

  public saveData(data: any): void {
    if (typeof window === 'undefined') return;
    
    localStorage.setItem(this.storageKey, JSON.stringify(data));
  }

  // Inbox operations
  async createInboxItem(item: Omit<InboxItem, 'id' | 'createdAt' | 'modifiedAt'>): Promise<InboxItem> {
    const id = this.generateId();
    const now = new Date();
    
    const newItem: InboxItem = {
      id,
      content: item.content,
      source: item.source,
      status: item.status,
      createdAt: now,
      modifiedAt: now,
      aiSuggestions: item.aiSuggestions,
    };

    const data = this.getData();
    data.inboxItems.unshift(newItem);
    this.saveData(data);

    return newItem;
  }

  async getInboxItems(limit = 50, offset = 0): Promise<InboxItem[]> {
    const cacheKey = `inbox-items-${limit}-${offset}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached as InboxItem[];
    }
    
    const data = this.getData();
    const items = data.inboxItems
      .filter((item: InboxItem) => item.status === 'unprocessed')
      .slice(offset, offset + limit);
    
    this.cache.set(cacheKey, items);
    return items;
  }

  async updateInboxItem(id: string, updates: Partial<InboxItem>): Promise<void> {
    const data = this.getData();
    const itemIndex = data.inboxItems.findIndex((item: InboxItem) => item.id === id);
    
    if (itemIndex !== -1) {
      data.inboxItems[itemIndex] = {
        ...data.inboxItems[itemIndex],
        ...updates,
        modifiedAt: new Date(),
      };
      this.saveData(data);
      
      // Invalidate inbox items cache
      this.cache.deletePattern('inbox-items-*');
    }
  }

  async deleteInboxItem(id: string): Promise<void> {
    const data = this.getData();
    data.inboxItems = data.inboxItems.filter((item: InboxItem) => item.id !== id);
    this.saveData(data);
  }

  // GTD items operations
  async createGTDItem(item: Omit<GTDItem, 'id' | 'createdAt' | 'modifiedAt'>): Promise<GTDItem> {
    const id = this.generateId();
    const now = new Date();
    
    const newItem: GTDItem = {
      id,
      content: item.content,
      category: item.category,
      projectId: item.projectId,
      priority: item.priority,
      createdAt: now,
      modifiedAt: now,
      dueDate: item.dueDate,
      context: item.context,
      tags: item.tags,
    };

    const data = this.getData();
    data.gtdItems.push(newItem);
    this.saveData(data);

    return newItem;
  }

  async updateGTDItem(id: string, updates: Partial<GTDItem>): Promise<void> {
    const data = this.getData();
    const itemIndex = data.gtdItems.findIndex((item: GTDItem) => item.id === id);
    
    if (itemIndex !== -1) {
      data.gtdItems[itemIndex] = {
        ...data.gtdItems[itemIndex],
        ...updates,
        modifiedAt: new Date(),
      };
      this.saveData(data);
    }
  }

  async deleteGTDItem(id: string): Promise<void> {
    const data = this.getData();
    data.gtdItems = data.gtdItems.filter((item: GTDItem) => item.id !== id);
    this.saveData(data);
  }

  // Project operations
  async createProject(project: Omit<Project, 'id' | 'createdAt' | 'modifiedAt'>): Promise<Project> {
    const id = this.generateId();
    const now = new Date();
    
    const newProject: Project = {
      id,
      name: project.name,
      description: project.description,
      status: project.status,
      createdAt: now,
      modifiedAt: now,
    };

    const data = this.getData();
    data.projects.push(newProject);
    this.saveData(data);

    return newProject;
  }

  // Utility methods
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Backup and maintenance
  async backup(): Promise<void> {
    if (!this.config.autoBackup) return;
    
    const data = this.getData();
    const backupKey = `${this.storageKey}-backup-${new Date().toISOString().split('T')[0]}`;
    localStorage.setItem(backupKey, JSON.stringify(data));
  }

  // AI-specific operations
  async getUnprocessedInboxItems(): Promise<InboxItem[]> {
    const data = this.getData();
    return data.inboxItems.filter((item: InboxItem) => 
      item.status === 'unprocessed' && !item.aiSuggestions
    );
  }

  async updateInboxItemWithAI(id: string, suggestions: AISuggestions): Promise<void> {
    const data = this.getData();
    const itemIndex = data.inboxItems.findIndex((item: InboxItem) => item.id === id);
    
    if (itemIndex === -1) {
      throw new Error('Item not found');
    }

    data.inboxItems[itemIndex].aiSuggestions = suggestions;
    data.inboxItems[itemIndex].status = 'processed';
    data.inboxItems[itemIndex].modifiedAt = new Date();
    this.saveData(data);
  }

  async batchUpdateWithAI(updates: Array<{id: string, suggestions: AISuggestions}>): Promise<void> {
    const data = this.getData();
    updates.forEach(({id, suggestions}) => {
      const itemIndex = data.inboxItems.findIndex((item: InboxItem) => item.id === id);
      if (itemIndex !== -1) {
        data.inboxItems[itemIndex].aiSuggestions = suggestions;
        data.inboxItems[itemIndex].status = 'processed';
        data.inboxItems[itemIndex].modifiedAt = new Date();
      }
    });
    this.saveData(data);
  }

  async getAISessionHistory(): Promise<AISessionHistory> {
    const data = this.getData();
    return data.aiSessionHistory || {
      sessions: [],
      totalItemsProcessed: 0,
      averageProcessingTime: 0
    };
  }

  async saveAISession(session: AISession): Promise<void> {
    const data = this.getData();
    if (!data.aiSessionHistory) {
      data.aiSessionHistory = { sessions: [], totalItemsProcessed: 0, averageProcessingTime: 0 };
    }
    
    data.aiSessionHistory.sessions.push(session);
    data.aiSessionHistory.totalItemsProcessed += session.itemsProcessed;
    
    // Calculate average processing time
    const completedSessions = data.aiSessionHistory.sessions.filter((s: AISession) => s.endTime);
    if (completedSessions.length > 0) {
      const totalTime = completedSessions.reduce((sum: number, s: AISession) => {
        const duration = s.endTime!.getTime() - s.startTime.getTime();
        return sum + duration;
      }, 0);
      data.aiSessionHistory.averageProcessingTime = totalTime / completedSessions.length / 1000; // Convert to seconds
    }
    
    this.saveData(data);
  }

  // GTD Bucket Management Operations
  async getGTDItemsByCategory(category: GTDCategory): Promise<GTDItem[]> {
    const data = this.getData();
    return data.gtdItems.filter((item: GTDItem) => item.category === category);
  }

  async getNextActions(): Promise<GTDItem[]> {
    return this.getGTDItemsByCategory('next-actions');
  }

  async getWaitingFor(): Promise<GTDItem[]> {
    return this.getGTDItemsByCategory('waiting-for');
  }

  async getSomedayMaybe(): Promise<GTDItem[]> {
    return this.getGTDItemsByCategory('someday-maybe');
  }

  async getReference(): Promise<GTDItem[]> {
    return this.getGTDItemsByCategory('reference');
  }

  // Project Management Operations
  async getProjects(): Promise<Project[]> {
    const data = this.getData();
    return data.projects;
  }

  async getProject(id: string): Promise<Project | null> {
    const data = this.getData();
    return data.projects.find((project: Project) => project.id === id) || null;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<void> {
    const data = this.getData();
    const projectIndex = data.projects.findIndex((project: Project) => project.id === id);
    
    if (projectIndex !== -1) {
      data.projects[projectIndex] = {
        ...data.projects[projectIndex],
        ...updates,
        modifiedAt: new Date(),
      };
      this.saveData(data);
    }
  }

  async deleteProject(id: string): Promise<void> {
    const data = this.getData();
    data.projects = data.projects.filter((project: Project) => project.id !== id);
    this.saveData(data);
  }

  async getProjectActions(projectId: string): Promise<GTDItem[]> {
    const data = this.getData();
    return data.gtdItems.filter((item: GTDItem) => item.projectId === projectId);
  }

  // Search and Filtering Operations
  async searchItems(query: string): Promise<GTDItem[]> {
    const data = this.getData();
    const lowercaseQuery = query.toLowerCase();
    
    return data.gtdItems.filter((item: GTDItem) => {
      const contentMatch = item.content.toLowerCase().includes(lowercaseQuery);
      const tagMatch = item.tags?.some(tag => tag.toLowerCase().includes(lowercaseQuery));
      const contextMatch = item.context?.some(ctx => ctx.toLowerCase().includes(lowercaseQuery));
      
      return contentMatch || tagMatch || contextMatch;
    });
  }

  async getItemsByPriority(priority: 'high' | 'medium' | 'low'): Promise<GTDItem[]> {
    const data = this.getData();
    return data.gtdItems.filter((item: GTDItem) => item.priority === priority);
  }

  async getItemsByContext(context: string): Promise<GTDItem[]> {
    const data = this.getData();
    return data.gtdItems.filter((item: GTDItem) => 
      item.context?.includes(context)
    );
  }

  async getItemsByTags(tags: string[]): Promise<GTDItem[]> {
    const data = this.getData();
    return data.gtdItems.filter((item: GTDItem) => 
      item.tags && tags.some(tag => item.tags!.includes(tag))
    );
  }

  // Review Session Management
  async createReviewSession(session: Omit<ReviewSession, 'id'>): Promise<ReviewSession> {
    const id = this.generateId();
    const newSession: ReviewSession = {
      id,
      ...session
    };

    const data = this.getData();
    if (!data.reviewSessions) {
      data.reviewSessions = [];
    }
    data.reviewSessions.unshift(newSession);
    this.saveData(data);

    return newSession;
  }

  async updateReviewSession(id: string, updates: Partial<ReviewSession>): Promise<void> {
    const data = this.getData();
    if (!data.reviewSessions) return;

    const sessionIndex = data.reviewSessions.findIndex((session: ReviewSession) => session.id === id);
    if (sessionIndex !== -1) {
      data.reviewSessions[sessionIndex] = {
        ...data.reviewSessions[sessionIndex],
        ...updates
      };
      this.saveData(data);
    }
  }

  async getReviewSession(id: string): Promise<ReviewSession | null> {
    const data = this.getData();
    if (!data.reviewSessions) return null;

    const session = data.reviewSessions.find((session: ReviewSession) => session.id === id);
    if (session) {
      // Convert date strings back to Date objects
      session.startTime = new Date(session.startTime);
      if (session.endTime) session.endTime = new Date(session.endTime);
    }
    return session || null;
  }

  async getReviewSessions(limit: number, offset: number): Promise<ReviewSession[]> {
    const data = this.getData();
    if (!data.reviewSessions) return [];

    const sessions = data.reviewSessions.slice(offset, offset + limit);
    // Convert date strings back to Date objects
    return sessions.map((session: any) => ({
      ...session,
      startTime: new Date(session.startTime),
      endTime: session.endTime ? new Date(session.endTime) : undefined
    }));
  }

  async deleteReviewSession(id: string): Promise<void> {
    const data = this.getData();
    if (!data.reviewSessions) return;

    data.reviewSessions = data.reviewSessions.filter((session: ReviewSession) => session.id !== id);
    this.saveData(data);
  }

  // Review Metrics Management
  async saveReviewMetrics(metrics: ReviewMetrics): Promise<void> {
    const data = this.getData();
    data.reviewMetrics = metrics;
    this.saveData(data);
  }

  async getReviewMetrics(): Promise<ReviewMetrics | null> {
    const data = this.getData();
    if (!data.reviewMetrics) return null;

    const metrics = data.reviewMetrics;
    return {
      ...metrics,
      lastUpdated: new Date(metrics.lastUpdated)
    };
  }

  // Review Checklist Management
  async saveReviewChecklist(checklist: ReviewChecklist): Promise<void> {
    const data = this.getData();
    if (!data.reviewChecklists) {
      data.reviewChecklists = {};
    }
    data.reviewChecklists[checklist.type] = checklist;
    this.saveData(data);
  }

  async getReviewChecklist(type: ReviewType): Promise<ReviewChecklist | null> {
    const data = this.getData();
    if (!data.reviewChecklists || !data.reviewChecklists[type]) return null;

    const checklist = data.reviewChecklists[type];
    return {
      ...checklist,
      completedAt: checklist.completedAt ? new Date(checklist.completedAt) : undefined
    };
  }

  async updateChecklistProgress(checklistId: string, itemId: string, completed: boolean): Promise<void> {
    const data = this.getData();
    if (!data.reviewChecklists) return;

    // Find the checklist by type (since we store by type, not by ID)
    const checklistType = Object.keys(data.reviewChecklists).find(
      type => data.reviewChecklists[type].id === checklistId
    );
    
    if (checklistType) {
      const checklist = data.reviewChecklists[checklistType];
      if (completed) {
        if (!checklist.completedItems.includes(itemId)) {
          checklist.completedItems.push(itemId);
        }
      } else {
        checklist.completedItems = checklist.completedItems.filter((id: string) => id !== itemId);
      }
      this.saveData(data);
    }
  }

  async completeChecklist(checklistId: string, completedAt: Date): Promise<void> {
    const data = this.getData();
    if (!data.reviewChecklists) return;

    const checklistType = Object.keys(data.reviewChecklists).find(
      type => data.reviewChecklists[type].id === checklistId
    );
    
    if (checklistType) {
      data.reviewChecklists[checklistType].completedAt = completedAt;
      this.saveData(data);
    }
  }

  // Review Reminders Management
  async createReviewReminder(reminder: ReviewReminder): Promise<void> {
    const data = this.getData();
    if (!data.reviewReminders) {
      data.reviewReminders = [];
    }
    data.reviewReminders.push(reminder);
    this.saveData(data);
  }

  async getUpcomingReminders(): Promise<ReviewReminder[]> {
    const data = this.getData();
    if (!data.reviewReminders) return [];

    const now = new Date();
    return data.reviewReminders
      .filter((reminder: ReviewReminder) => 
        reminder.isActive && new Date(reminder.scheduledTime) > now
      )
      .map((reminder: any) => ({
        ...reminder,
        scheduledTime: new Date(reminder.scheduledTime)
      }));
  }

  async dismissReminder(reminderId: string): Promise<void> {
    const data = this.getData();
    if (!data.reviewReminders) return;

    const reminderIndex = data.reviewReminders.findIndex((reminder: ReviewReminder) => reminder.id === reminderId);
    if (reminderIndex !== -1) {
      data.reviewReminders[reminderIndex].isActive = false;
      this.saveData(data);
    }
  }

  // Review Analytics
  async calculateProductivityTrends(period: 'daily' | 'weekly' | 'monthly'): Promise<TrendData> {
    const data = this.getData();
    if (!data.reviewSessions) {
      return {
        period,
        dataPoints: [],
        trend: 'stable',
        changePercentage: 0
      };
    }

    const sessions = data.reviewSessions
      .filter((session: ReviewSession) => session.status === 'completed')
      .sort((a: ReviewSession, b: ReviewSession) => 
        new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      );

    const dataPoints: TrendDataPoint[] = sessions.map((session: ReviewSession) => ({
      date: new Date(session.startTime),
      value: this.calculateProductivityScore(session),
      label: `${session.type} review`
    }));

    const trend = this.calculateTrend(dataPoints);
    const changePercentage = this.calculateChangePercentage(dataPoints);

    return {
      period,
      dataPoints,
      trend,
      changePercentage
    };
  }

  async getAIAccuracyMetrics(): Promise<AIAccuracyMetrics> {
    const data = this.getData();
    if (!data.reviewSessions) {
      return {
        totalSuggestions: 0,
        acceptedSuggestions: 0,
        rejectedSuggestions: 0,
        accuracyRate: 0,
        averageConfidence: 0,
        lastUpdated: new Date()
      };
    }

    const completedSessions = data.reviewSessions.filter(
      (session: ReviewSession) => session.status === 'completed'
    );

    const totalSuggestions = completedSessions.reduce(
      (sum: number, session: ReviewSession) => 
        sum + session.aiSuggestionsAccepted + session.aiSuggestionsRejected, 0
    );

    const acceptedSuggestions = completedSessions.reduce(
      (sum: number, session: ReviewSession) => sum + session.aiSuggestionsAccepted, 0
    );

    const rejectedSuggestions = completedSessions.reduce(
      (sum: number, session: ReviewSession) => sum + session.aiSuggestionsRejected, 0
    );

    const accuracyRate = totalSuggestions > 0 ? acceptedSuggestions / totalSuggestions : 0;

    return {
      totalSuggestions,
      acceptedSuggestions,
      rejectedSuggestions,
      accuracyRate,
      averageConfidence: 0.8, // This would be calculated from AI session data
      lastUpdated: new Date()
    };
  }

  // Helper methods for analytics
  private calculateProductivityScore(session: ReviewSession): number {
    // Simple productivity score based on items processed and AI accuracy
    const baseScore = Math.min(session.itemsProcessed * 0.5, 10);
    const aiAccuracy = session.aiSuggestionsAccepted / 
      (session.aiSuggestionsAccepted + session.aiSuggestionsRejected || 1);
    const timeEfficiency = Math.max(0, 1 - (session.duration / 3600)); // Penalize long sessions
    
    return Math.round((baseScore + aiAccuracy * 2 + timeEfficiency) * 10) / 10;
  }

  private calculateTrend(dataPoints: TrendDataPoint[]): 'up' | 'down' | 'stable' {
    if (dataPoints.length < 2) return 'stable';
    
    const firstHalf = dataPoints.slice(0, Math.floor(dataPoints.length / 2));
    const secondHalf = dataPoints.slice(Math.floor(dataPoints.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, point) => sum + point.value, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, point) => sum + point.value, 0) / secondHalf.length;
    
    const change = (secondAvg - firstAvg) / firstAvg;
    
    if (change > 0.05) return 'up';
    if (change < -0.05) return 'down';
    return 'stable';
  }

  private calculateChangePercentage(dataPoints: TrendDataPoint[]): number {
    if (dataPoints.length < 2) return 0;
    
    const first = dataPoints[0].value;
    const last = dataPoints[dataPoints.length - 1].value;
    
    return Math.round(((last - first) / first) * 100 * 100) / 100; // Round to 2 decimal places
  }

  // User Account Management Methods
  async createUserAccount(user: { id: string; email: string; displayName: string; avatarUrl?: string }): Promise<void> {
    const data = this.getData();
    
    if (!data.userAccounts) {
      data.userAccounts = [];
    }

    const newUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      createdAt: new Date(),
      lastLoginAt: new Date(),
      isActive: true
    };

    data.userAccounts.push(newUser);
    this.saveData(data);
  }

  async getUserAccount(userId: string): Promise<any> {
    const data = this.getData();
    const userAccounts = data.userAccounts || [];
    
    const user = userAccounts.find((u: any) => u.id === userId);
    if (user) {
      // Convert date strings back to Date objects
      user.createdAt = new Date(user.createdAt);
      if (user.lastLoginAt) {
        user.lastLoginAt = new Date(user.lastLoginAt);
      }
    }
    
    return user || null;
  }

  async updateUserLastLogin(userId: string): Promise<void> {
    const data = this.getData();
    
    if (!data.userAccounts) {
      data.userAccounts = [];
    }

    const userIndex = data.userAccounts.findIndex((u: any) => u.id === userId);
    if (userIndex !== -1) {
      data.userAccounts[userIndex].lastLoginAt = new Date();
      this.saveData(data);
    }
  }

  // User Settings Methods
  async setUserSetting(userId: string, key: string, value: any, type: 'string' | 'number' | 'boolean' | 'json', isSensitive: boolean = false): Promise<void> {
    const data = this.getData();
    
    if (!data.userSettings) {
      data.userSettings = [];
    }

    const settingIndex = data.userSettings.findIndex((s: any) => s.userId === userId && s.key === key);
    const setting = {
      userId,
      key,
      value: type === 'json' ? JSON.stringify(value) : value,
      type,
      isSensitive,
      updatedAt: new Date()
    };

    if (settingIndex !== -1) {
      data.userSettings[settingIndex] = setting;
    } else {
      data.userSettings.push(setting);
    }

    this.saveData(data);
  }

  async getUserSetting(userId: string, key: string): Promise<any> {
    const data = this.getData();
    const userSettings = data.userSettings || [];
    
    const setting = userSettings.find((s: any) => s.userId === userId && s.key === key);
    if (!setting) return null;

    if (setting.type === 'json') {
      try {
        return JSON.parse(setting.value);
      } catch {
        return setting.value;
      }
    }

    return setting.value;
  }

  async getAllUserSettings(userId: string): Promise<Record<string, any>> {
    const data = this.getData();
    const userSettings = data.userSettings || [];
    
    const userSettingsMap: Record<string, any> = {};
    userSettings
      .filter((s: any) => s.userId === userId)
      .forEach((setting: any) => {
        let value = setting.value;
        if (setting.type === 'json') {
          try {
            value = JSON.parse(setting.value);
          } catch {
            // Keep original value if parsing fails
          }
        }
        userSettingsMap[setting.key] = value;
      });

    return userSettingsMap;
  }

  async deleteUserSetting(userId: string, key: string): Promise<void> {
    const data = this.getData();
    
    if (!data.userSettings) {
      data.userSettings = [];
    }

    data.userSettings = data.userSettings.filter((s: any) => !(s.userId === userId && s.key === key));
    this.saveData(data);
  }

  // Integration Settings Methods
  async createIntegrationSetting(integration: {
    id: string;
    userId: string;
    integrationType: 'notion' | 'todoist' | 'calendar' | 'slack' | 'webhook';
    integrationName: string;
    isEnabled: boolean;
    configData: any;
    credentials?: string;
    lastSyncAt?: Date;
    syncStatus: 'active' | 'inactive' | 'error' | 'pending';
  }): Promise<void> {
    const data = this.getData();
    
    if (!data.integrationSettings) {
      data.integrationSettings = [];
    }

    const newIntegration = {
      ...integration,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    data.integrationSettings.push(newIntegration);
    this.saveData(data);
  }

  async getIntegrationSettings(userId: string, integrationType?: string): Promise<any[]> {
    const data = this.getData();
    const integrationSettings = data.integrationSettings || [];
    
    let filtered = integrationSettings.filter((s: any) => s.userId === userId);
    
    if (integrationType) {
      filtered = filtered.filter((s: any) => s.integrationType === integrationType);
    }

    // Convert date strings back to Date objects
    return filtered.map((integration: any) => ({
      ...integration,
      createdAt: new Date(integration.createdAt),
      updatedAt: new Date(integration.updatedAt),
      lastSyncAt: integration.lastSyncAt ? new Date(integration.lastSyncAt) : undefined
    }));
  }

  async updateIntegrationSetting(integrationId: string, updates: {
    isEnabled?: boolean;
    configData?: any;
    credentials?: string;
    syncStatus?: 'active' | 'inactive' | 'error' | 'pending';
    lastSyncAt?: Date;
  }): Promise<void> {
    const data = this.getData();
    
    if (!data.integrationSettings) {
      data.integrationSettings = [];
    }

    const integrationIndex = data.integrationSettings.findIndex((s: any) => s.id === integrationId);
    if (integrationIndex !== -1) {
      data.integrationSettings[integrationIndex] = {
        ...data.integrationSettings[integrationIndex],
        ...updates,
        updatedAt: new Date()
      };
      this.saveData(data);
    }
  }

  async deleteIntegrationSetting(integrationId: string): Promise<void> {
    const data = this.getData();
    
    if (!data.integrationSettings) {
      data.integrationSettings = [];
    }

    data.integrationSettings = data.integrationSettings.filter((s: any) => s.id !== integrationId);
    this.saveData(data);
  }

  close(): void {
    // Browser storage doesn't need explicit closing
  }
}
