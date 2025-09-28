import Database from 'better-sqlite3';
import { InboxItem, GTDItem, Project, ReviewSession } from '@/types';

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

    // Create user accounts table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS user_accounts (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        avatar_url TEXT,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_login_at DATETIME,
        is_active BOOLEAN DEFAULT 1
      );
      
      CREATE INDEX IF NOT EXISTS idx_user_accounts_email ON user_accounts(email);
      CREATE INDEX IF NOT EXISTS idx_user_accounts_active ON user_accounts(is_active);
    `);

    // Create user settings table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS user_settings (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        setting_key TEXT NOT NULL,
        setting_value TEXT,
        setting_type TEXT NOT NULL DEFAULT 'string' CHECK (setting_type IN ('string', 'number', 'boolean', 'json')),
        is_sensitive BOOLEAN DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES user_accounts (id) ON DELETE CASCADE,
        UNIQUE(user_id, setting_key)
      );
      
      CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_settings_key ON user_settings(setting_key);
      CREATE INDEX IF NOT EXISTS idx_user_settings_sensitive ON user_settings(is_sensitive);
    `);

    // Create integration settings table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS integration_settings (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        integration_type TEXT NOT NULL CHECK (integration_type IN ('notion', 'todoist', 'calendar', 'slack', 'webhook')),
        integration_name TEXT NOT NULL,
        is_enabled BOOLEAN DEFAULT 0,
        config_data TEXT, -- JSON string with integration-specific config
        credentials TEXT, -- Encrypted sensitive data like API keys
        last_sync_at DATETIME,
        sync_status TEXT DEFAULT 'inactive' CHECK (sync_status IN ('active', 'inactive', 'error', 'pending')),
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES user_accounts (id) ON DELETE CASCADE,
        UNIQUE(user_id, integration_type, integration_name)
      );
      
      CREATE INDEX IF NOT EXISTS idx_integration_settings_user_id ON integration_settings(user_id);
      CREATE INDEX IF NOT EXISTS idx_integration_settings_type ON integration_settings(integration_type);
      CREATE INDEX IF NOT EXISTS idx_integration_settings_enabled ON integration_settings(is_enabled);
    `);

    // Insert initial schema version
    const versionCheck = this.db.prepare('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1').get() as { version: number } | undefined;
    if (!versionCheck) {
      this.db.prepare('INSERT INTO schema_version (version) VALUES (2)').run();
    } else {
      // Update schema version to 2 for new user/settings tables
      const currentVersion = versionCheck.version;
      if (currentVersion < 2) {
        this.db.prepare('INSERT INTO schema_version (version) VALUES (2)').run();
      }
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
  saveData(_data: any): void {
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
    
    return rows.map((row: any) => ({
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
    
    return rows.map((row: any) => ({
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
    
    return rows.map((row: any) => ({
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
    
    return rows.map((row: any) => ({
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
    
    return rows.map((row: any) => ({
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
    
    return rows.map((row: any) => ({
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
    
    return rows.map((row: any) => ({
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
    
    return rows.map((row: any) => ({
      id: row.id,
      type: row.session_type,
      sessionType: row.session_type,
      startTime: new Date(row.start_time || row.created_at),
      endTime: row.end_time ? new Date(row.end_time) : undefined,
      itemsReviewed: row.items_reviewed,
      itemsCompleted: row.items_completed || 0,
      itemsProcessed: row.items_processed,
      itemsArchived: row.items_archived,
      durationMinutes: row.duration_minutes,
      notes: row.notes,
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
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

  // User Account CRUD
  async createUserAccount(user: { id: string; email: string; displayName: string; avatarUrl?: string }): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO user_accounts (id, email, display_name, avatar_url, created_at, last_login_at, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      user.id,
      user.email,
      user.displayName,
      user.avatarUrl || null,
      new Date().toISOString(),
      new Date().toISOString(),
      1
    );
  }

  async getUserAccount(userId: string): Promise<any> {
    const stmt = this.db.prepare('SELECT * FROM user_accounts WHERE id = ?');
    const row = stmt.get(userId) as any;
    
    if (!row) return null;
    
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      createdAt: new Date(row.created_at),
      lastLoginAt: row.last_login_at ? new Date(row.last_login_at) : null,
      isActive: Boolean(row.is_active)
    };
  }

  async updateUserLastLogin(userId: string): Promise<void> {
    const stmt = this.db.prepare('UPDATE user_accounts SET last_login_at = ? WHERE id = ?');
    stmt.run(new Date().toISOString(), userId);
  }

  // User Settings CRUD
  async setUserSetting(userId: string, key: string, value: any, type: 'string' | 'number' | 'boolean' | 'json' = 'string', isSensitive: boolean = false): Promise<void> {
    const stringValue = type === 'json' ? JSON.stringify(value) : String(value);
    
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO user_settings (id, user_id, setting_key, setting_value, setting_type, is_sensitive, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const now = new Date().toISOString();
    stmt.run(
      `${userId}_${key}`, // Simple ID generation
      userId,
      key,
      stringValue,
      type,
      isSensitive ? 1 : 0,
      now,
      now
    );
  }

  async getUserSetting(userId: string, key: string): Promise<any> {
    const stmt = this.db.prepare('SELECT * FROM user_settings WHERE user_id = ? AND setting_key = ?');
    const row = stmt.get(userId, key) as any;
    
    if (!row) return null;
    
    switch (row.setting_type) {
      case 'number':
        return Number(row.setting_value);
      case 'boolean':
        return row.setting_value === 'true';
      case 'json':
        return JSON.parse(row.setting_value);
      default:
        return row.setting_value;
    }
  }

  async getAllUserSettings(userId: string): Promise<Record<string, any>> {
    const stmt = this.db.prepare('SELECT * FROM user_settings WHERE user_id = ?');
    const rows = stmt.all(userId);
    
    const settings: Record<string, any> = {};
    rows.forEach((row: any) => {
      let value: any;
      switch (row.setting_type) {
        case 'number':
          value = Number(row.setting_value);
          break;
        case 'boolean':
          value = row.setting_value === 'true';
          break;
        case 'json':
          value = JSON.parse(row.setting_value);
          break;
        default:
          value = row.setting_value;
      }
      settings[row.setting_key] = value;
    });
    
    return settings;
  }

  async deleteUserSetting(userId: string, key: string): Promise<void> {
    const stmt = this.db.prepare('DELETE FROM user_settings WHERE user_id = ? AND setting_key = ?');
    stmt.run(userId, key);
  }

  // Integration Settings CRUD
  async createIntegrationSetting(integration: {
    id: string;
    userId: string;
    integrationType: 'notion' | 'todoist' | 'calendar' | 'slack' | 'webhook';
    integrationName: string;
    isEnabled: boolean;
    configData: any;
    credentials?: string;
  }): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO integration_settings (id, user_id, integration_type, integration_name, is_enabled, config_data, credentials, last_sync_at, sync_status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const now = new Date().toISOString();
    stmt.run(
      integration.id,
      integration.userId,
      integration.integrationType,
      integration.integrationName,
      integration.isEnabled ? 1 : 0,
      JSON.stringify(integration.configData),
      integration.credentials || null,
      null,
      'inactive',
      now,
      now
    );
  }

  async getIntegrationSettings(userId: string, integrationType?: string): Promise<any[]> {
    let query = 'SELECT * FROM integration_settings WHERE user_id = ?';
    const params: any[] = [userId];
    
    if (integrationType) {
      query += ' AND integration_type = ?';
      params.push(integrationType);
    }
    
    const stmt = this.db.prepare(query);
    const rows = stmt.all(...params);
    
    return rows.map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      integrationType: row.integration_type,
      integrationName: row.integration_name,
      isEnabled: Boolean(row.is_enabled),
      configData: JSON.parse(row.config_data || '{}'),
      credentials: row.credentials,
      lastSyncAt: row.last_sync_at ? new Date(row.last_sync_at) : null,
      syncStatus: row.sync_status,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    }));
  }

  async updateIntegrationSetting(integrationId: string, updates: {
    isEnabled?: boolean;
    configData?: any;
    credentials?: string;
    syncStatus?: 'active' | 'inactive' | 'error' | 'pending';
    lastSyncAt?: Date;
  }): Promise<void> {
    const fields = [];
    const values = [];
    
    if (updates.isEnabled !== undefined) {
      fields.push('is_enabled = ?');
      values.push(updates.isEnabled ? 1 : 0);
    }
    
    if (updates.configData !== undefined) {
      fields.push('config_data = ?');
      values.push(JSON.stringify(updates.configData));
    }
    
    if (updates.credentials !== undefined) {
      fields.push('credentials = ?');
      values.push(updates.credentials);
    }
    
    if (updates.syncStatus !== undefined) {
      fields.push('sync_status = ?');
      values.push(updates.syncStatus);
    }
    
    if (updates.lastSyncAt !== undefined) {
      fields.push('last_sync_at = ?');
      values.push(updates.lastSyncAt.toISOString());
    }
    
    if (fields.length === 0) return;
    
    fields.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(integrationId);
    
    const stmt = this.db.prepare(`UPDATE integration_settings SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
  }

  async deleteIntegrationSetting(integrationId: string): Promise<void> {
    const stmt = this.db.prepare('DELETE FROM integration_settings WHERE id = ?');
    stmt.run(integrationId);
  }

  /**
   * Clear all data from all tables (for testing purposes)
   */
  async clearAllData(): Promise<void> {
    const tables = [
      'inbox_items',
      'gtd_items', 
      'projects',
      'review_sessions',
      'user_settings',
      'integration_settings'
    ];

    for (const table of tables) {
      const stmt = this.db.prepare(`DELETE FROM ${table}`);
      stmt.run();
    }
  }

  // Close database connection
  close(): void {
    this.db.close();
  }
}
