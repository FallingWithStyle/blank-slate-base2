# User Settings System

## Overview

The Lucce app now includes a comprehensive user settings system that allows users to configure integrations and preferences directly in the app, rather than requiring manual `.env` file editing. Settings are stored securely in the local SQLite database and can be shared across devices through cloud sync.

## Features

### 🏠 **In-App Settings Management**
- **Account Information**: View user profile and account details
- **Preferences**: Theme, language, timezone, date format, and feature toggles
- **Integrations**: Configure Notion, Todoist, Calendar, and other services
- **AI Settings**: Configure AI model parameters and behavior
- **Sync Settings**: Control cloud synchronization preferences
- **Backup & Export**: Export/import settings for backup or migration

### 🔐 **Secure Storage**
- API keys and sensitive data are encrypted before storage
- Simple XOR encryption with user-specific keys
- Credentials stored separately from configuration data
- Secure storage utility for sensitive information

### 👤 **User Account System**
- User accounts with email and display name
- Settings tied to specific users
- Support for multiple users (future enhancement)
- Account creation and management

### 🔄 **Cross-Device Sync**
- Settings can be exported and imported
- Integration with existing Notion sync system
- Backup and restore functionality
- Migration between devices

## Architecture

### Database Schema

#### User Accounts Table
```sql
CREATE TABLE user_accounts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME,
  is_active BOOLEAN DEFAULT 1
);
```

#### User Settings Table
```sql
CREATE TABLE user_settings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  setting_key TEXT NOT NULL,
  setting_value TEXT,
  setting_type TEXT NOT NULL DEFAULT 'string',
  is_sensitive BOOLEAN DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_accounts (id) ON DELETE CASCADE,
  UNIQUE(user_id, setting_key)
);
```

#### Integration Settings Table
```sql
CREATE TABLE integration_settings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  integration_type TEXT NOT NULL,
  integration_name TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT 0,
  config_data TEXT, -- JSON string
  credentials TEXT, -- Encrypted sensitive data
  last_sync_at DATETIME,
  sync_status TEXT DEFAULT 'inactive',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_accounts (id) ON DELETE CASCADE,
  UNIQUE(user_id, integration_type, integration_name)
);
```

### Services

#### UserSettingsService
- Manages user accounts and preferences
- Handles integration configuration
- Provides secure credential storage
- Supports settings export/import

#### ConfigService (Enhanced)
- Supports user-specific configuration
- Falls back to environment variables
- Integrates with UserSettingsService
- Maintains backward compatibility

#### SecureStorage Utility
- Encrypts sensitive data before storage
- User-specific encryption keys
- Local storage management
- Credential retrieval and cleanup

### Components

#### SettingsInterface
- Main settings UI with tabbed interface
- Account, Preferences, Integrations, AI, Sync, Backup tabs
- Real-time settings updates
- Integration management

#### NotionIntegrationSetup
- Modal for Notion API configuration
- Step-by-step setup instructions
- Form validation and error handling
- Secure credential storage

## Usage

### Setting Up Integrations

1. **Navigate to Settings**: Click the "Settings" button in the main navigation
2. **Go to Integrations Tab**: Select the "Integrations" tab
3. **Add Notion Integration**: Click "Add Notion" button
4. **Enter Credentials**: Fill in API key, database ID, and workspace ID
5. **Save Configuration**: Settings are automatically saved and encrypted

### Managing Preferences

1. **Go to Preferences Tab**: Select the "Preferences" tab in settings
2. **Configure Options**: Adjust theme, language, timezone, etc.
3. **Toggle Features**: Enable/disable auto-save, voice input, AI features
4. **Set Notifications**: Configure desktop, email, and push notifications

### Exporting/Importing Settings

1. **Go to Backup Tab**: Select the "Backup" tab in settings
2. **Export Settings**: Click "Export Settings" to download a JSON file
3. **Import Settings**: Use "Choose File" to import previously exported settings
4. **Cross-Device Sync**: Settings can be shared between devices

## Security Considerations

### Encryption
- Simple XOR encryption for API keys and credentials
- User-specific encryption keys
- Base64 encoding for storage compatibility

### Data Storage
- Sensitive data stored separately from configuration
- Encrypted credentials in localStorage
- Configuration data in SQLite database

### Access Control
- Settings tied to user accounts
- No cross-user data access
- Secure credential retrieval

## Future Enhancements

### Planned Features
- **OAuth Integration**: Direct OAuth flows for services
- **Team Settings**: Shared settings for teams
- **Advanced Encryption**: More robust encryption algorithms
- **Settings Templates**: Pre-configured setting profiles
- **Real-time Sync**: Live settings synchronization across devices

### Integration Support
- **Todoist**: Task management integration
- **Google Calendar**: Calendar synchronization
- **Slack**: Team communication integration
- **Webhooks**: Custom webhook integrations

## Migration from .env Files

The system maintains backward compatibility with existing `.env` file configurations:

1. **Environment Variables**: Still supported as fallback
2. **Gradual Migration**: Users can migrate settings over time
3. **No Breaking Changes**: Existing functionality preserved
4. **Enhanced Features**: New settings available through UI

## API Reference

### UserSettingsService Methods

```typescript
// User Management
createOrUpdateUser(user: UserAccount): Promise<void>
getCurrentUserAccount(): Promise<UserAccount | null>

// Preferences
setUserPreference(key: string, value: any, isSensitive?: boolean): Promise<void>
getUserPreference(key: string): Promise<any>
getUserPreferences(): Promise<UserPreferences>

// Integrations
setIntegrationSetting(integration: IntegrationConfig): Promise<string>
getIntegrationSettings(integrationType?: string): Promise<IntegrationSetting[]>
updateIntegrationSetting(id: string, updates: Partial<IntegrationSetting>): Promise<void>

// Export/Import
exportUserSettings(): Promise<SettingsExport>
importUserSettings(data: SettingsExport): Promise<void>
```

### ConfigService Methods

```typescript
// User-specific configuration
getUserConfig(): Promise<AppConfig>
getUserDatabaseConfig(): Promise<DatabaseConfig>
getUserNotionConfig(): Promise<NotionConfig>
getUserAIConfig(): Promise<AIConfig>
getUserSyncConfig(): Promise<SyncConfig>
```

## Troubleshooting

### Common Issues

1. **Settings Not Saving**: Check database permissions and user account
2. **Integration Not Working**: Verify API credentials and permissions
3. **Export/Import Fails**: Ensure JSON file format is correct
4. **Encryption Errors**: Check user ID and key generation

### Debug Mode

Enable debug logging to troubleshoot issues:
```typescript
// In browser console
localStorage.setItem('lucce-debug', 'true');
```

## Conclusion

The user settings system provides a modern, secure, and user-friendly way to configure the Lucce app. Users can now manage all their preferences and integrations directly in the app, with settings automatically synced across devices through the existing cloud sync infrastructure.
