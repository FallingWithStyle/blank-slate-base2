import Database from 'better-sqlite3';
import { InboxItem, GTDItem, Project, AISuggestions, ReviewSession, ReviewMetrics } from '@/types';

export interface DatabaseConfig {
  path: string;
  autoBackup: boolean;
  backupInterval: number; // hours
}

export class SQLiteDatabaseService {
  private db: Database.Database;
  private config: DatabaseConfig;
  private lastBackup: Date | null = null;

  constructor(config: DatabaseConfig) {
    this.config = config;
    this.db = new Database(config.path);
    this.initializeSchema();
    
    if (config.autoBackup) {
      this.startBackupTimer();
    }
  }

  /**
   * Initialize database schema with proper indexes
   */
  private initializeSchema(): void {
    // Create schema version table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_version (
        version INTEGER PRIMARY KEY,
        applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create inbox items table with indexes
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS inbox_items (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        source TEXT NOT NULL CHECK (source IN ('text', 'voice')),
        status TEXT NOT NULL DEFAULT 'unprocessed' CHECK (status IN ('unprocessed', 'processed', 'archived')),
        ai_suggestions TEXT,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        modified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        synced_at DATETIME,
        sync_status TEXT DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'conflict', 'error'))
      );
      
      CREATE INDEX IF NOT EXISTS idx_inbox_status ON inbox_items(status);
      CREATE INDEX IF NOT EXISTS idx_inbox_created ON inbox_items(created_at);
      CREATE INDEX IF NOT EXISTS idx_inbox_sync_status ON inbox_items(sync_status);
    `);

    // Create GTD items table with indexes
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS gtd_items (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        category TEXT NOT NULL CHECK (category IN ('next-actions', 'waiting-for', 'someday-maybe', 'reference')),
        project_id TEXT,
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
        context TEXT,
        tags TEXT,
        due_date DATETIME,
        completed_at DATETIME,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        modified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        synced_at DATETIME,
        sync_status TEXT DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'conflict', 'error')),
        FOREIGN KEY (project_id) REFERENCES projects (id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_gtd_category ON gtd_items(category);
      CREATE INDEX IF NOT EXISTS idx_gtd_project ON gtd_items(project_id);
      CREATE INDEX IF NOT EXISTS idx_gtd_priority ON gtd_items(priority);
      CREATE INDEX IF NOT EXISTS idx_gtd_sync_status ON gtd_items(sync_status);
      CREATE INDEX IF NOT EXISTS idx_gtd_created ON gtd_items(created_at);
      CREATE INDEX IF NOT EXISTS idx_gtd_modified ON gtd_items(modified_at);
    `);

    // Create projects table with indexes
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'on-hold', 'completed')),
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        modified_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        synced_at DATETIME,
        sync_status TEXT DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'conflict', 'error'))
      );
      
      CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
      CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at);
      CREATE INDEX IF NOT EXISTS idx_projects_sync_status ON projects(sync_status);
    `);

    // Create AI sessions table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS ai_sessions (
        id TEXT PRIMARY KEY,
        session_type TEXT NOT NULL,
        input_data TEXT,
        output_data TEXT,
        processing_time INTEGER,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_ai_sessions_type ON ai_sessions(session_type);
      CREATE INDEX IF NOT EXISTS idx_ai_sessions_created ON ai_sessions(created_at);
    `);

    // Create review sessions table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS review_sessions (
        id TEXT PRIMARY KEY,
        session_type TEXT NOT NULL CHECK (session_type IN ('daily', 'weekly', 'monthly')),
        items_reviewed INTEGER DEFAULT 0,
        items_processed INTEGER DEFAULT 0,
        items_archived INTEGER DEFAULT 0,
        duration_minutes INTEGER DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX IF NOT EXISTS idx_review_sessions_type ON review_sessions(session_type);
      CREATE INDEX IF NOT EXISTS idx_review_sessions_created ON review_sessions(created_at);
    `);

    // Insert initial schema version
    const versionCheck = this.db.prepare('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1').get();
    if (!versionCheck) {
      this.db.prepare('INSERT INTO schema_version (version) VALUES (1)').run();
    }
  }

  /**
   * Get all data (for compatibility with existing code)
   */
  async getData(): Promise<any> {
    const inboxItems = await this.getInboxItems();
    const gtdItems = await this.getGTDItems();
    const projects = await this.getProjects();
    const aiSessions = await this.getAISessions();
    const reviewSessions = await this.getReviewSessions();

    return {
      inboxItems,
      gtdItems,
      projects,
      aiSessions,
      reviewSessions
    };
  }

  /**
   * Save all data (for compatibility with existing code)
   */
  saveData(data: any): void {
    // This method is kept for compatibility but individual CRUD methods should be used
    console.warn('saveData method is deprecated. Use individual CRUD methods instead.');
  }

  // Inbox Items CRUD
  async createInboxItem(item: InboxItem): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO inbox_items (id, content, source, status, ai_suggestions, created_at, modified_at, synced_at, sync_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      item.id,
      item.content,
      item.source,
      item.status,
      item.aiSuggestions ? JSON.stringify(item.aiSuggestions) : null,
      item.createdAt.toISOString(),
      item.modifiedAt.toISOString(),
      item.syncedAt?.toISOString() || null,
      item.syncStatus || 'pending'
    );
  }

  async getInboxItems(): Promise<InboxItem[]> {
    const stmt = this.db.prepare('SELECT * FROM inbox_items ORDER BY created_at DESC');
    const rows = stmt.all() as any[];
    
    return rows.map(row => ({
      id: row.id,
      content: row.content,
      source: row.source,
      status: row.status,
      aiSuggestions: row.ai_suggestions ? JSON.parse(row.ai_suggestions) : undefined,
      createdAt: new Date(row.created_at),
      modifiedAt: new Date(row.modified_at),
      syncedAt: row.synced_at ? new Date(row.synced_at) : undefined,
      syncStatus: row.sync_status
    }));
  }

  async getUnprocessedInboxItems(): Promise<InboxItem[]> {
    const stmt = this.db.prepare('SELECT * FROM inbox_items WHERE status = ? ORDER BY created_at DESC');
    const rows = stmt.all('unprocessed') as any[];
    
    return rows.map(row => ({
      id: row.id,
      content: row.content,
      source: row.source,
      status: row.status,
      aiSuggestions: row.ai_suggestions ? JSON.parse(row.ai_suggestions) : undefined,
      createdAt: new Date(row.created_at),
      modifiedAt: new Date(row.modified_at),
      syncedAt: row.synced_at ? new Date(row.synced_at) : undefined,
      syncStatus: row.sync_status
    }));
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
      values.push(updates.aiSuggestions ? JSON.stringify(updates.aiSuggestions) : null);
    }
    if (updates.syncedAt !== undefined) {
      fields.push('synced_at = ?');
      values.push(updates.syncedAt?.toISOString() || null);
    }
    if (updates.syncStatus !== undefined) {
      fields.push('sync_status = ?');
      values.push(updates.syncStatus);
    }
    
    fields.push('modified_at = ?');
    values.push(new Date().toISOString());
    values.push(id);
    
    const stmt = this.db.prepare(`UPDATE inbox_items SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
  }

  async deleteInboxItem(id: string): Promise<void> {
    const stmt = this.db.prepare('DELETE FROM inbox_items WHERE id = ?');
    stmt.run(id);
  }

  // GTD Items CRUD
  async createGTDItem(item: GTDItem): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO gtd_items (id, content, category, project_id, priority, context, tags, due_date, completed_at, created_at, modified_at, synced_at, sync_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      item.id,
      item.content,
      item.category,
      item.projectId || null,
      item.priority,
      item.context ? JSON.stringify(item.context) : null,
      item.tags ? JSON.stringify(item.tags) : null,
      item.dueDate?.toISOString() || null,
      item.completedAt?.toISOString() || null,
      item.createdAt.toISOString(),
      item.modifiedAt.toISOString(),
      item.syncedAt?.toISOString() || null,
      item.syncStatus || 'pending'
    );
  }

  async getGTDItems(): Promise<GTDItem[]> {
    const stmt = this.db.prepare('SELECT * FROM gtd_items ORDER BY created_at DESC');
    const rows = stmt.all() as any[];
    
    return rows.map(row => ({
      id: row.id,
      content: row.content,
      category: row.category,
      projectId: row.project_id,
      priority: row.priority,
      context: row.context ? JSON.parse(row.context) : [],
      tags: row.tags ? JSON.parse(row.tags) : [],
      dueDate: row.due_date ? new Date(row.due_date) : undefined,
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      createdAt: new Date(row.created_at),
      modifiedAt: new Date(row.modified_at),
      syncedAt: row.synced_at ? new Date(row.synced_at) : undefined,
      syncStatus: row.sync_status
    }));
  }

  async getGTDItemsByCategory(category: string): Promise<GTDItem[]> {
    const stmt = this.db.prepare('SELECT * FROM gtd_items WHERE category = ? ORDER BY created_at DESC');
    const rows = stmt.all(category) as any[];
    
    return rows.map(row => ({
      id: row.id,
      content: row.content,
      category: row.category,
      projectId: row.project_id,
      priority: row.priority,
      context: row.context ? JSON.parse(row.context) : [],
      tags: row.tags ? JSON.parse(row.tags) : [],
      dueDate: row.due_date ? new Date(row.due_date) : undefined,
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      createdAt: new Date(row.created_at),
      modifiedAt: new Date(row.modified_at),
      syncedAt: row.synced_at ? new Date(row.synced_at) : undefined,
      syncStatus: row.sync_status
    }));
  }

  async updateGTDItem(id: string, updates: Partial<GTDItem>): Promise<void> {
    const fields = [];
    const values = [];
    
    if (updates.content !== undefined) {
      fields.push('content = ?');
      values.push(updates.content);
    }
    if (updates.category !== undefined) {
      fields.push('category = ?');
      values.push(updates.category);
    }
    if (updates.projectId !== undefined) {
      fields.push('project_id = ?');
      values.push(updates.projectId);
    }
    if (updates.priority !== undefined) {
      fields.push('priority = ?');
      values.push(updates.priority);
    }
    if (updates.context !== undefined) {
      fields.push('context = ?');
      values.push(JSON.stringify(updates.context));
    }
    if (updates.tags !== undefined) {
      fields.push('tags = ?');
      values.push(JSON.stringify(updates.tags));
    }
    if (updates.dueDate !== undefined) {
      fields.push('due_date = ?');
      values.push(updates.dueDate?.toISOString() || null);
    }
    if (updates.completedAt !== undefined) {
      fields.push('completed_at = ?');
      values.push(updates.completedAt?.toISOString() || null);
    }
    if (updates.syncedAt !== undefined) {
      fields.push('synced_at = ?');
      values.push(updates.syncedAt?.toISOString() || null);
    }
    if (updates.syncStatus !== undefined) {
      fields.push('sync_status = ?');
      values.push(updates.syncStatus);
    }
    
    fields.push('modified_at = ?');
    values.push(new Date().toISOString());
    values.push(id);
    
    const stmt = this.db.prepare(`UPDATE gtd_items SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
  }

  async deleteGTDItem(id: string): Promise<void> {
    const stmt = this.db.prepare('DELETE FROM gtd_items WHERE id = ?');
    stmt.run(id);
  }

  async getProjectActions(projectId: string): Promise<GTDItem[]> {
    const stmt = this.db.prepare('SELECT * FROM gtd_items WHERE project_id = ? ORDER BY created_at DESC');
    const rows = stmt.all(projectId) as any[];
    
    return rows.map(row => ({
      id: row.id,
      content: row.content,
      category: row.category,
      projectId: row.project_id,
      priority: row.priority,
      context: row.context ? JSON.parse(row.context) : [],
      tags: row.tags ? JSON.parse(row.tags) : [],
      dueDate: row.due_date ? new Date(row.due_date) : undefined,
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      createdAt: new Date(row.created_at),
      modifiedAt: new Date(row.modified_at),
      syncedAt: row.synced_at ? new Date(row.synced_at) : undefined,
      syncStatus: row.sync_status
    }));
  }

  // Projects CRUD
  async createProject(project: Project): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO projects (id, name, description, status, created_at, modified_at, completed_at, synced_at, sync_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      project.id,
      project.name,
      project.description || null,
      project.status,
      project.createdAt.toISOString(),
      project.modifiedAt.toISOString(),
      project.completedAt?.toISOString() || null,
      project.syncedAt?.toISOString() || null,
      project.syncStatus || 'pending'
    );
  }

  async getProjects(): Promise<Project[]> {
    const stmt = this.db.prepare('SELECT * FROM projects ORDER BY created_at DESC');
    const rows = stmt.all() as any[];
    
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      status: row.status,
      createdAt: new Date(row.created_at),
      modifiedAt: new Date(row.modified_at),
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      syncedAt: row.synced_at ? new Date(row.synced_at) : undefined,
      syncStatus: row.sync_status
    }));
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<void> {
    const fields = [];
    const values = [];
    
    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.completedAt !== undefined) {
      fields.push('completed_at = ?');
      values.push(updates.completedAt?.toISOString() || null);
    }
    if (updates.syncedAt !== undefined) {
      fields.push('synced_at = ?');
      values.push(updates.syncedAt?.toISOString() || null);
    }
    if (updates.syncStatus !== undefined) {
      fields.push('sync_status = ?');
      values.push(updates.syncStatus);
    }
    
    fields.push('modified_at = ?');
    values.push(new Date().toISOString());
    values.push(id);
    
    const stmt = this.db.prepare(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
  }

  async deleteProject(id: string): Promise<void> {
    const stmt = this.db.prepare('DELETE FROM projects WHERE id = ?');
    stmt.run(id);
  }

  // AI Sessions CRUD
  async createAISession(session: any): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO ai_sessions (id, session_type, input_data, output_data, processing_time, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      session.id,
      session.sessionType,
      JSON.stringify(session.inputData),
      JSON.stringify(session.outputData),
      session.processingTime,
      session.createdAt.toISOString()
    );
  }

  async getAISessions(): Promise<any[]> {
    const stmt = this.db.prepare('SELECT * FROM ai_sessions ORDER BY created_at DESC');
    const rows = stmt.all() as any[];
    
    return rows.map(row => ({
      id: row.id,
      sessionType: row.session_type,
      inputData: JSON.parse(row.input_data),
      outputData: JSON.parse(row.output_data),
      processingTime: row.processing_time,
      createdAt: new Date(row.created_at)
    }));
  }

  // Review Sessions CRUD
  async createReviewSession(session: ReviewSession): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO review_sessions (id, session_type, items_reviewed, items_processed, items_archived, duration_minutes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      session.id,
      session.sessionType,
      session.itemsReviewed,
      session.itemsProcessed,
      session.itemsArchived,
      session.durationMinutes,
      session.createdAt.toISOString()
    );
  }

  async getReviewSessions(): Promise<ReviewSession[]> {
    const stmt = this.db.prepare('SELECT * FROM review_sessions ORDER BY created_at DESC');
    const rows = stmt.all() as any[];
    
    return rows.map(row => ({
      id: row.id,
      sessionType: row.session_type,
      itemsReviewed: row.items_reviewed,
      itemsProcessed: row.items_processed,
      itemsArchived: row.items_archived,
      durationMinutes: row.duration_minutes,
      createdAt: new Date(row.created_at)
    }));
  }

  // Backup functionality
  async backup(): Promise<void> {
    const backupData = this.getData();
    const backupKey = `backup-${Date.now()}`;
    localStorage.setItem(backupKey, JSON.stringify(backupData));
    this.lastBackup = new Date();
  }

  // Start backup timer
  private startBackupTimer(): void {
    setInterval(() => {
      const now = new Date();
      if (!this.lastBackup || (now.getTime() - this.lastBackup.getTime()) >= this.config.backupInterval * 60 * 60 * 1000) {
        this.backup();
      }
    }, 60 * 60 * 1000); // Check every hour
  }

  // Database optimization methods
  async optimizeDatabase(): Promise<void> {
    this.db.exec('VACUUM');
    this.db.exec('ANALYZE');
  }

  async getDatabaseSize(): Promise<number> {
    const result = this.db.prepare('SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size()').get() as any;
    return result.size;
  }

  // Close database connection
  close(): void {
    this.db.close();
  }
}
