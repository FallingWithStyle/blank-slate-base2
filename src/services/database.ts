import Database from 'better-sqlite3';
import { join } from 'path';
import { InboxItem, GTDItem, Project, DatabaseConfig } from '@/types';

export class DatabaseService {
  private db: Database.Database;
  private config: DatabaseConfig;

  constructor(config: DatabaseConfig) {
    this.config = config;
    this.db = new Database(config.path);
    this.initializeTables();
  }

  private initializeTables(): void {
    // Inbox items table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS inbox_items (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        source TEXT NOT NULL CHECK (source IN ('text', 'voice')),
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        modified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        status TEXT NOT NULL DEFAULT 'unprocessed' CHECK (status IN ('unprocessed', 'processed', 'archived')),
        ai_suggestions TEXT
      )
    `);

    // GTD items table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS gtd_items (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        category TEXT NOT NULL CHECK (category IN ('next-actions', 'waiting-for', 'someday-maybe', 'reference')),
        project_id TEXT,
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        modified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        due_date DATETIME,
        context TEXT,
        tags TEXT,
        FOREIGN KEY (project_id) REFERENCES projects (id)
      )
    `);

    // Projects table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'on-hold', 'completed')),
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        modified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME
      )
    `);

    // Create indexes for better performance
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_inbox_created_at ON inbox_items(created_at);
      CREATE INDEX IF NOT EXISTS idx_inbox_status ON inbox_items(status);
      CREATE INDEX IF NOT EXISTS idx_gtd_category ON gtd_items(category);
      CREATE INDEX IF NOT EXISTS idx_gtd_project_id ON gtd_items(project_id);
      CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
    `);
  }

  // Inbox operations
  async createInboxItem(item: Omit<InboxItem, 'id' | 'createdAt' | 'modifiedAt'>): Promise<InboxItem> {
    const id = this.generateId();
    const now = new Date();
    
    const stmt = this.db.prepare(`
      INSERT INTO inbox_items (id, content, source, status, ai_suggestions)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      item.content,
      item.source,
      item.status,
      item.aiSuggestions ? JSON.stringify(item.aiSuggestions) : null
    );

    return {
      id,
      content: item.content,
      source: item.source,
      status: item.status,
      createdAt: now,
      modifiedAt: now,
      aiSuggestions: item.aiSuggestions,
    };
  }

  async getInboxItems(limit = 50, offset = 0): Promise<InboxItem[]> {
    const stmt = this.db.prepare(`
      SELECT * FROM inbox_items 
      WHERE status = 'unprocessed'
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `);

    const rows = stmt.all(limit, offset) as any[];
    return rows.map(this.mapInboxItemFromRow);
  }

  async updateInboxItem(id: string, updates: Partial<InboxItem>): Promise<void> {
    const fields = [];
    const values = [];

    if (updates.content !== undefined) {
      fields.push('content = ?');
      values.push(updates.content);
    }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.aiSuggestions !== undefined) {
      fields.push('ai_suggestions = ?');
      values.push(JSON.stringify(updates.aiSuggestions));
    }

    if (fields.length === 0) return;

    fields.push('modified_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE inbox_items 
      SET ${fields.join(', ')} 
      WHERE id = ?
    `);

    stmt.run(...values);
  }

  async deleteInboxItem(id: string): Promise<void> {
    const stmt = this.db.prepare('DELETE FROM inbox_items WHERE id = ?');
    stmt.run(id);
  }

  // GTD items operations
  async createGTDItem(item: Omit<GTDItem, 'id' | 'createdAt' | 'modifiedAt'>): Promise<GTDItem> {
    const id = this.generateId();
    const now = new Date();
    
    const stmt = this.db.prepare(`
      INSERT INTO gtd_items (id, content, category, project_id, priority, due_date, context, tags)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      item.content,
      item.category,
      item.projectId || null,
      item.priority,
      item.dueDate?.toISOString() || null,
      item.context ? JSON.stringify(item.context) : null,
      item.tags ? JSON.stringify(item.tags) : null
    );

    return {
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
  }

  // Project operations
  async createProject(project: Omit<Project, 'id' | 'createdAt' | 'modifiedAt'>): Promise<Project> {
    const id = this.generateId();
    const now = new Date();
    
    const stmt = this.db.prepare(`
      INSERT INTO projects (id, name, description, status)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(id, project.name, project.description || null, project.status);

    return {
      id,
      name: project.name,
      description: project.description,
      status: project.status,
      createdAt: now,
      modifiedAt: now,
    };
  }

  // Utility methods
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private mapInboxItemFromRow(row: any): InboxItem {
    return {
      id: row.id,
      content: row.content,
      source: row.source,
      status: row.status,
      createdAt: new Date(row.created_at),
      modifiedAt: new Date(row.modified_at),
      aiSuggestions: row.ai_suggestions ? JSON.parse(row.ai_suggestions) : undefined,
    };
  }

  // Backup and maintenance
  async backup(): Promise<void> {
    if (!this.config.autoBackup) return;
    
    const backupPath = join(
      this.config.path,
      '..',
      `backup-${new Date().toISOString().split('T')[0]}.db`
    );
    
    this.db.backup(backupPath);
  }

  close(): void {
    this.db.close();
  }
}
