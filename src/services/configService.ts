export interface AppConfig {
  database: {
    path: string;
    autoBackup: boolean;
    backupInterval: number;
  };
  notion: {
    apiKey: string;
    databaseId: string;
    workspaceId: string;
    gtdDatabaseId?: string;
    projectsDatabaseId?: string;
  };
  ai: {
    modelPath: string;
    modelType: string;
    maxTokens: number;
    temperature: number;
    enabled: boolean;
  };
  sync: {
    enabled: boolean;
    interval: number; // minutes
    retryAttempts: number;
    retryDelay: number; // milliseconds
  };
  export: {
    enabled: boolean;
    maxFileSize: number; // bytes
    supportedFormats: string[];
  };
}

export class ConfigService {
  private config: AppConfig;

  constructor() {
    this.config = this.loadConfiguration();
  }

  /**
   * Load configuration from environment variables and defaults
   */
  private loadConfiguration(): AppConfig {
    return {
      database: {
        path: import.meta.env.VITE_DATABASE_PATH || './database/lucce.db',
        autoBackup: import.meta.env.VITE_AUTO_BACKUP === 'true' || true,
        backupInterval: parseInt(import.meta.env.VITE_BACKUP_INTERVAL || '24')
      },
      notion: {
        apiKey: import.meta.env.VITE_NOTION_API_KEY || '',
        databaseId: import.meta.env.VITE_NOTION_DATABASE_ID || '',
        workspaceId: import.meta.env.VITE_NOTION_WORKSPACE_ID || '',
        gtdDatabaseId: import.meta.env.VITE_NOTION_GTD_DATABASE_ID || undefined,
        projectsDatabaseId: import.meta.env.VITE_NOTION_PROJECTS_DATABASE_ID || undefined
      },
      ai: {
        modelPath: import.meta.env.VITE_AI_MODEL_PATH || './models/llama-3-7B-Q4_K_M.gguf',
        modelType: import.meta.env.VITE_AI_MODEL_TYPE || 'llama-hub',
        maxTokens: parseInt(import.meta.env.VITE_AI_MAX_TOKENS || '200'),
        temperature: parseFloat(import.meta.env.VITE_AI_TEMPERATURE || '0.7'),
        enabled: import.meta.env.VITE_AI_ENABLED === 'true' || true
      },
      sync: {
        enabled: import.meta.env.VITE_SYNC_ENABLED === 'true' || false,
        interval: parseInt(import.meta.env.VITE_SYNC_INTERVAL || '60'),
        retryAttempts: parseInt(import.meta.env.VITE_SYNC_RETRY_ATTEMPTS || '3'),
        retryDelay: parseInt(import.meta.env.VITE_SYNC_RETRY_DELAY || '1000')
      },
      export: {
        enabled: import.meta.env.VITE_EXPORT_ENABLED === 'true' || true,
        maxFileSize: parseInt(import.meta.env.VITE_EXPORT_MAX_FILE_SIZE || '10485760'), // 10MB
        supportedFormats: (import.meta.env.VITE_EXPORT_FORMATS || 'json,csv,notion').split(',')
      }
    };
  }

  /**
   * Get the current configuration
   */
  getConfig(): AppConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(updates: Partial<AppConfig>): void {
    this.config = { ...this.config, ...updates };
    this.saveConfiguration();
  }

  /**
   * Save configuration to localStorage
   */
  private saveConfiguration(): void {
    try {
      localStorage.setItem('lucce-config', JSON.stringify(this.config));
    } catch (error) {
      console.error('Failed to save configuration:', error);
    }
  }

  /**
   * Load configuration from localStorage
   */
  private loadStoredConfiguration(): Partial<AppConfig> | null {
    try {
      const stored = localStorage.getItem('lucce-config');
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Failed to load stored configuration:', error);
      return null;
    }
  }

  /**
   * Validate configuration
   */
  validateConfig(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate database config
    if (!this.config.database.path) {
      errors.push('Database path is required');
    }

    // Validate Notion config if sync is enabled
    if (this.config.sync.enabled) {
      if (!this.config.notion.apiKey) {
        errors.push('Notion API key is required when sync is enabled');
      }
      if (!this.config.notion.databaseId) {
        errors.push('Notion database ID is required when sync is enabled');
      }
      if (!this.config.notion.workspaceId) {
        errors.push('Notion workspace ID is required when sync is enabled');
      }
    }

    // Validate AI config if AI is enabled
    if (this.config.ai.enabled) {
      if (!this.config.ai.modelPath) {
        errors.push('AI model path is required when AI is enabled');
      }
      if (this.config.ai.maxTokens < 1 || this.config.ai.maxTokens > 4000) {
        errors.push('AI max tokens must be between 1 and 4000');
      }
      if (this.config.ai.temperature < 0 || this.config.ai.temperature > 2) {
        errors.push('AI temperature must be between 0 and 2');
      }
    }

    // Validate sync config
    if (this.config.sync.enabled) {
      if (this.config.sync.interval < 1) {
        errors.push('Sync interval must be at least 1 minute');
      }
      if (this.config.sync.retryAttempts < 1) {
        errors.push('Sync retry attempts must be at least 1');
      }
      if (this.config.sync.retryDelay < 100) {
        errors.push('Sync retry delay must be at least 100ms');
      }
    }

    // Validate export config
    if (this.config.export.enabled) {
      if (this.config.export.maxFileSize < 1024) {
        errors.push('Export max file size must be at least 1KB');
      }
      if (this.config.export.supportedFormats.length === 0) {
        errors.push('At least one export format must be supported');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Reset configuration to defaults
   */
  resetConfig(): void {
    this.config = this.loadConfiguration();
    this.saveConfiguration();
  }

  /**
   * Get database configuration
   */
  getDatabaseConfig() {
    return this.config.database;
  }

  /**
   * Get Notion configuration
   */
  getNotionConfig() {
    return this.config.notion;
  }

  /**
   * Get AI configuration
   */
  getAIConfig() {
    return this.config.ai;
  }

  /**
   * Get sync configuration
   */
  getSyncConfig() {
    return this.config.sync;
  }

  /**
   * Get export configuration
   */
  getExportConfig() {
    return this.config.export;
  }
}
