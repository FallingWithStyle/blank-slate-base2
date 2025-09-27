import { InboxItem, GTDItem, Project, DatabaseConfig } from '@/types';

export class BrowserDatabaseService {
  private config: DatabaseConfig;
  private storageKey = 'lucce-database';

  constructor(config: DatabaseConfig) {
    this.config = config;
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

  private getData(): any {
    if (typeof window === 'undefined') return { inboxItems: [], gtdItems: [], projects: [] };
    
    const data = localStorage.getItem(this.storageKey);
    return data ? JSON.parse(data) : { inboxItems: [], gtdItems: [], projects: [] };
  }

  private saveData(data: any): void {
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
    const data = this.getData();
    return data.inboxItems
      .filter((item: InboxItem) => item.status === 'unprocessed')
      .slice(offset, offset + limit);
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

  close(): void {
    // Browser storage doesn't need explicit closing
  }
}
