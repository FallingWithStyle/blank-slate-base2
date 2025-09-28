import { SQLiteDatabaseService } from './sqliteDatabase';
import { SecureStorage } from '../utils/encryption';

export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  createdAt: Date;
  lastLoginAt?: Date;
  isActive: boolean;
}

export interface IntegrationSetting {
  id: string;
  userId: string;
  integrationType: 'notion' | 'todoist' | 'calendar' | 'slack' | 'webhook';
  integrationName: string;
  isEnabled: boolean;
  configData: any;
  credentials?: string;
  lastSyncAt?: Date;
  syncStatus: 'active' | 'inactive' | 'error' | 'pending';
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  timezone: string;
  dateFormat: string;
  autoSave: boolean;
  voiceEnabled: boolean;
  aiEnabled: boolean;
  syncEnabled: boolean;
  aiModelType?: string;
  aiMaxTokens?: number;
  aiTemperature?: number;
  syncInterval?: number;
  syncRetryAttempts?: number;
  syncRetryDelay?: number;
  notifications: {
    desktop: boolean;
    email: boolean;
    push: boolean;
  };
}

export class UserSettingsService {
  private db: SQLiteDatabaseService;
  private currentUserId: string | null = null;

  constructor(databaseService: SQLiteDatabaseService) {
    this.db = databaseService;
  }

  /**
   * Set the current user ID for all operations
   */
  setCurrentUser(userId: string): void {
    this.currentUserId = userId;
  }

  /**
   * Get the current user ID
   */
  getCurrentUser(): string | null {
    return this.currentUserId;
  }

  /**
   * Create or update a user account
   */
  async createOrUpdateUser(user: {
    id: string;
    email: string;
    displayName: string;
    avatarUrl?: string;
  }): Promise<void> {
    const existingUser = await this.db.getUserAccount(user.id);
    
    if (existingUser) {
      // Update last login
      await this.db.updateUserLastLogin(user.id);
    } else {
      // Create new user
      await this.db.createUserAccount(user);
    }
    
    this.setCurrentUser(user.id);
  }

  /**
   * Get current user account
   */
  async getCurrentUserAccount(): Promise<UserAccount | null> {
    if (!this.currentUserId) return null;
    return await this.db.getUserAccount(this.currentUserId);
  }

  /**
   * Set a user preference
   */
  async setUserPreference(key: string, value: any, isSensitive: boolean = false): Promise<void> {
    if (!this.currentUserId) {
      throw new Error('No current user set');
    }

    let type: 'string' | 'number' | 'boolean' | 'json' = 'string';
    if (typeof value === 'number') type = 'number';
    else if (typeof value === 'boolean') type = 'boolean';
    else if (typeof value === 'object') type = 'json';

    await this.db.setUserSetting(this.currentUserId, key, value, type, isSensitive);
  }

  /**
   * Get a user preference
   */
  async getUserPreference(key: string): Promise<any> {
    if (!this.currentUserId) return null;
    return await this.db.getUserSetting(this.currentUserId, key);
  }

  /**
   * Get all user preferences
   */
  async getAllUserPreferences(): Promise<Record<string, any>> {
    if (!this.currentUserId) return {};
    return await this.db.getAllUserSettings(this.currentUserId);
  }

  /**
   * Get user preferences with defaults
   */
  async getUserPreferences(): Promise<UserPreferences> {
    const settings = await this.getAllUserPreferences();
    
    return {
      theme: settings.theme || 'auto',
      language: settings.language || 'en',
      timezone: settings.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      dateFormat: settings.dateFormat || 'MM/DD/YYYY',
      autoSave: settings.autoSave !== false, // Default to true
      voiceEnabled: settings.voiceEnabled !== false, // Default to true
      aiEnabled: settings.aiEnabled !== false, // Default to true
      syncEnabled: settings.syncEnabled || false, // Default to false
      notifications: {
        desktop: settings.notifications?.desktop !== false, // Default to true
        email: settings.notifications?.email || false, // Default to false
        push: settings.notifications?.push || false, // Default to false
      }
    };
  }

  /**
   * Create or update an integration setting
   */
  async setIntegrationSetting(integration: {
    integrationType: 'notion' | 'todoist' | 'calendar' | 'slack' | 'webhook';
    integrationName: string;
    isEnabled: boolean;
    configData: any;
    credentials?: string;
  }): Promise<string> {
    if (!this.currentUserId) {
      throw new Error('No current user set');
    }

    const integrationId = `${this.currentUserId}_${integration.integrationType}_${integration.integrationName}`;
    
    // Store credentials securely if provided
    let encryptedCredentials: string | undefined;
    if (integration.credentials) {
      await SecureStorage.storeSecure(
        this.currentUserId, 
        `integration_${integrationId}`, 
        integration.credentials
      );
      encryptedCredentials = 'ENCRYPTED'; // Mark as encrypted in database
    }
    
    await this.db.createIntegrationSetting({
      id: integrationId,
      userId: this.currentUserId,
      ...integration,
      credentials: encryptedCredentials
    });

    return integrationId;
  }

  /**
   * Get integration settings for current user
   */
  async getIntegrationSettings(integrationType?: string): Promise<IntegrationSetting[]> {
    if (!this.currentUserId) return [];
    const settings = await this.db.getIntegrationSettings(this.currentUserId, integrationType);
    
    // Decrypt credentials for each setting
    for (const setting of settings) {
      if (setting.credentials === 'ENCRYPTED') {
        const decryptedCredentials = await SecureStorage.getSecure(
          this.currentUserId,
          `integration_${setting.id}`
        );
        setting.credentials = decryptedCredentials || undefined;
      }
    }
    
    return settings;
  }

  /**
   * Get a specific integration setting
   */
  async getIntegrationSetting(integrationType: string, integrationName: string): Promise<IntegrationSetting | null> {
    const settings = await this.getIntegrationSettings(integrationType);
    return settings.find(s => s.integrationName === integrationName) || null;
  }

  /**
   * Update integration setting
   */
  async updateIntegrationSetting(integrationId: string, updates: {
    isEnabled?: boolean;
    configData?: any;
    credentials?: string;
    syncStatus?: 'active' | 'inactive' | 'error' | 'pending';
    lastSyncAt?: Date;
  }): Promise<void> {
    await this.db.updateIntegrationSetting(integrationId, updates);
  }

  /**
   * Delete integration setting
   */
  async deleteIntegrationSetting(integrationId: string): Promise<void> {
    await this.db.deleteIntegrationSetting(integrationId);
  }

  /**
   * Get Notion integration settings specifically
   */
  async getNotionSettings(): Promise<IntegrationSetting | null> {
    return await this.getIntegrationSetting('notion', 'default');
  }

  /**
   * Set Notion integration settings
   */
  async setNotionSettings(settings: {
    apiKey: string;
    databaseId: string;
    workspaceId: string;
    gtdDatabaseId?: string;
    projectsDatabaseId?: string;
    isEnabled: boolean;
  }): Promise<string> {
    return await this.setIntegrationSetting({
      integrationType: 'notion',
      integrationName: 'default',
      isEnabled: settings.isEnabled,
      configData: {
        databaseId: settings.databaseId,
        workspaceId: settings.workspaceId,
        gtdDatabaseId: settings.gtdDatabaseId,
        projectsDatabaseId: settings.projectsDatabaseId
      },
      credentials: settings.apiKey // Store API key securely
    });
  }

  /**
   * Get AI settings from user preferences
   */
  async getAISettings(): Promise<{
    enabled: boolean;
    modelPath: string;
    modelType: string;
    maxTokens: number;
    temperature: number;
  }> {
    const settings = await this.getAllUserPreferences();
    
    return {
      enabled: settings.aiEnabled !== false,
      modelPath: settings.aiModelPath || './models/llama-3-7B-Q4_K_M.gguf',
      modelType: settings.aiModelType || 'llama-hub',
      maxTokens: settings.aiMaxTokens || 200,
      temperature: settings.aiTemperature || 0.7
    };
  }

  /**
   * Set AI settings
   */
  async setAISettings(settings: {
    enabled: boolean;
    modelPath?: string;
    modelType?: string;
    maxTokens?: number;
    temperature?: number;
  }): Promise<void> {
    await this.setUserPreference('aiEnabled', settings.enabled);
    
    if (settings.modelPath) {
      await this.setUserPreference('aiModelPath', settings.modelPath);
    }
    if (settings.modelType) {
      await this.setUserPreference('aiModelType', settings.modelType);
    }
    if (settings.maxTokens) {
      await this.setUserPreference('aiMaxTokens', settings.maxTokens);
    }
    if (settings.temperature) {
      await this.setUserPreference('aiTemperature', settings.temperature);
    }
  }

  /**
   * Get sync settings from user preferences
   */
  async getSyncSettings(): Promise<{
    enabled: boolean;
    interval: number;
    retryAttempts: number;
    retryDelay: number;
  }> {
    const settings = await this.getAllUserPreferences();
    
    return {
      enabled: settings.syncEnabled || false,
      interval: settings.syncInterval || 60,
      retryAttempts: settings.syncRetryAttempts || 3,
      retryDelay: settings.syncRetryDelay || 1000
    };
  }

  /**
   * Set sync settings
   */
  async setSyncSettings(settings: {
    enabled: boolean;
    interval?: number;
    retryAttempts?: number;
    retryDelay?: number;
  }): Promise<void> {
    await this.setUserPreference('syncEnabled', settings.enabled);
    
    if (settings.interval) {
      await this.setUserPreference('syncInterval', settings.interval);
    }
    if (settings.retryAttempts) {
      await this.setUserPreference('syncRetryAttempts', settings.retryAttempts);
    }
    if (settings.retryDelay) {
      await this.setUserPreference('syncRetryDelay', settings.retryDelay);
    }
  }

  /**
   * Export user settings for backup or migration
   */
  async exportUserSettings(): Promise<{
    user: UserAccount | null;
    preferences: Record<string, any>;
    integrations: IntegrationSetting[];
  }> {
    const user = await this.getCurrentUserAccount();
    const preferences = await this.getAllUserPreferences();
    const integrations = await this.getIntegrationSettings();

    return {
      user,
      preferences,
      integrations
    };
  }

  /**
   * Import user settings from backup
   */
  async importUserSettings(data: {
    user?: UserAccount;
    preferences?: Record<string, any>;
    integrations?: IntegrationSetting[];
  }): Promise<void> {
    if (data.user) {
      await this.createOrUpdateUser(data.user);
    }

    if (data.preferences) {
      for (const [key, value] of Object.entries(data.preferences)) {
        await this.setUserPreference(key, value);
      }
    }

    if (data.integrations) {
      for (const integration of data.integrations) {
        await this.setIntegrationSetting({
          integrationType: integration.integrationType,
          integrationName: integration.integrationName,
          isEnabled: integration.isEnabled,
          configData: integration.configData,
          credentials: integration.credentials
        });
      }
    }
  }

  /**
   * Clear all user settings (for testing or reset)
   */
  async clearUserSettings(): Promise<void> {
    if (!this.currentUserId) return;

    // Get all settings and integrations to delete
    const settings = await this.getAllUserPreferences();
    const integrations = await this.getIntegrationSettings();

    // Delete all settings
    for (const key of Object.keys(settings)) {
      await this.db.deleteUserSetting(this.currentUserId, key);
    }

    // Delete all integrations
    for (const integration of integrations) {
      await this.db.deleteIntegrationSetting(integration.id);
    }
  }
}
