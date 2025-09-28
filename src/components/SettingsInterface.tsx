import React, { useState, useEffect } from 'react';
import { UserSettingsService, UserAccount, IntegrationSetting, UserPreferences } from '../services/userSettingsService';

interface SettingsInterfaceProps {
  userSettingsService: UserSettingsService;
  onSettingsChange?: () => void;
}

type SettingsTab = 'account' | 'preferences' | 'integrations' | 'ai' | 'sync' | 'backup';

export const SettingsInterface: React.FC<SettingsInterfaceProps> = ({
  userSettingsService,
  onSettingsChange
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('account');
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationSetting[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    setLoading(true);
    try {
      const [account, prefs, integrationSettings] = await Promise.all([
        userSettingsService.getCurrentUserAccount(),
        userSettingsService.getUserPreferences(),
        userSettingsService.getIntegrationSettings()
      ]);
      
      setUserAccount(account);
      setPreferences(prefs);
      setIntegrations(integrationSettings);
    } catch (error) {
      showMessage('error', `Failed to load settings: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type: 'success' | 'error' | 'info', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handlePreferenceChange = async (key: string, value: any) => {
    try {
      await userSettingsService.setUserPreference(key, value);
      await loadUserData();
      onSettingsChange?.();
      showMessage('success', 'Settings updated successfully');
    } catch (error) {
      showMessage('error', `Failed to update setting: ${error}`);
    }
  };

  const handleNotionSettingsSave = async (settings: {
    apiKey: string;
    databaseId: string;
    workspaceId: string;
    gtdDatabaseId?: string;
    projectsDatabaseId?: string;
    isEnabled: boolean;
  }) => {
    try {
      await userSettingsService.setNotionSettings(settings);
      await loadUserData();
      onSettingsChange?.();
      showMessage('success', 'Notion integration updated successfully');
    } catch (error) {
      showMessage('error', `Failed to update Notion settings: ${error}`);
    }
  };

  const handleAISettingsSave = async (settings: {
    enabled: boolean;
    modelPath?: string;
    modelType?: string;
    maxTokens?: number;
    temperature?: number;
  }) => {
    try {
      await userSettingsService.setAISettings(settings);
      await loadUserData();
      onSettingsChange?.();
      showMessage('success', 'AI settings updated successfully');
    } catch (error) {
      showMessage('error', `Failed to update AI settings: ${error}`);
    }
  };

  const handleSyncSettingsSave = async (settings: {
    enabled: boolean;
    interval?: number;
    retryAttempts?: number;
    retryDelay?: number;
  }) => {
    try {
      await userSettingsService.setSyncSettings(settings);
      await loadUserData();
      onSettingsChange?.();
      showMessage('success', 'Sync settings updated successfully');
    } catch (error) {
      showMessage('error', `Failed to update sync settings: ${error}`);
    }
  };

  const renderAccountTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Account Information</h3>
        {userAccount ? (
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <p className="mt-1 text-sm text-gray-900">{userAccount.email}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Display Name</label>
                <p className="mt-1 text-sm text-gray-900">{userAccount.displayName}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Member Since</label>
                <p className="mt-1 text-sm text-gray-900">
                  {userAccount.createdAt.toLocaleDateString()}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Last Login</label>
                <p className="mt-1 text-sm text-gray-900">
                  {userAccount.lastLoginAt?.toLocaleString() || 'Never'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">No account information available</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderPreferencesTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">General Preferences</h3>
        {preferences && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Theme</label>
                <select
                  value={preferences.theme}
                  onChange={(e) => handlePreferenceChange('theme', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="auto">Auto</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Language</label>
                <select
                  value={preferences.language}
                  onChange={(e) => handlePreferenceChange('language', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                  <option value="de">German</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Timezone</label>
                <select
                  value={preferences.timezone}
                  onChange={(e) => handlePreferenceChange('timezone', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="America/New_York">Eastern Time</option>
                  <option value="America/Chicago">Central Time</option>
                  <option value="America/Denver">Mountain Time</option>
                  <option value="America/Los_Angeles">Pacific Time</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Date Format</label>
                <select
                  value={preferences.dateFormat}
                  onChange={(e) => handlePreferenceChange('dateFormat', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-md font-medium text-gray-900">Features</h4>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.autoSave}
                    onChange={(e) => handlePreferenceChange('autoSave', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Auto-save content</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.voiceEnabled}
                    onChange={(e) => handlePreferenceChange('voiceEnabled', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Voice input enabled</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.aiEnabled}
                    onChange={(e) => handlePreferenceChange('aiEnabled', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">AI suggestions enabled</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.syncEnabled}
                    onChange={(e) => handlePreferenceChange('syncEnabled', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Cloud sync enabled</span>
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-md font-medium text-gray-900">Notifications</h4>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.notifications.desktop}
                    onChange={(e) => handlePreferenceChange('notifications', {
                      ...preferences.notifications,
                      desktop: e.target.checked
                    })}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Desktop notifications</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.notifications.email}
                    onChange={(e) => handlePreferenceChange('notifications', {
                      ...preferences.notifications,
                      email: e.target.checked
                    })}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Email notifications</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.notifications.push}
                    onChange={(e) => handlePreferenceChange('notifications', {
                      ...preferences.notifications,
                      push: e.target.checked
                    })}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Push notifications</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderIntegrationsTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Integrations</h3>
        <div className="space-y-4">
          {integrations.map((integration) => (
            <div key={integration.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${
                    integration.isEnabled ? 'bg-green-400' : 'bg-gray-300'
                  }`} />
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 capitalize">
                      {integration.integrationType} - {integration.integrationName}
                    </h4>
                    <p className="text-sm text-gray-500">
                      Status: {integration.syncStatus} | 
                      Last sync: {integration.lastSyncAt?.toLocaleString() || 'Never'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      // Toggle integration
                      userSettingsService.updateIntegrationSetting(integration.id, {
                        isEnabled: !integration.isEnabled
                      }).then(() => loadUserData());
                    }}
                    className={`px-3 py-1 text-xs rounded-full ${
                      integration.isEnabled
                        ? 'bg-red-100 text-red-800 hover:bg-red-200'
                        : 'bg-green-100 text-green-800 hover:bg-green-200'
                    }`}
                  >
                    {integration.isEnabled ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => {
                      // Delete integration
                      if (confirm('Are you sure you want to delete this integration?')) {
                        userSettingsService.deleteIntegrationSetting(integration.id)
                          .then(() => loadUserData());
                      }
                    }}
                    className="px-3 py-1 text-xs rounded-full bg-red-100 text-red-800 hover:bg-red-200"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Add New Integration</h4>
            <p className="text-sm text-gray-500 mb-4">Connect your favorite tools and services</p>
            <div className="space-x-2">
              <button
                onClick={() => {
                  // This would open a modal or form for adding Notion integration
                  showMessage('info', 'Notion integration setup coming soon!');
                }}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Add Notion
              </button>
              <button
                onClick={() => {
                  showMessage('info', 'More integrations coming soon!');
                }}
                className="px-4 py-2 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-700"
              >
                Add Todoist
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAITab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">AI Configuration</h3>
        <div className="space-y-4">
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={preferences?.aiEnabled || false}
                onChange={(e) => handleAISettingsSave({ enabled: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-gray-700">Enable AI features</span>
            </label>
          </div>
          
          {preferences?.aiEnabled && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Model Type</label>
                <select
                  value={preferences?.aiModelType || 'llama-hub'}
                  onChange={(e) => handleAISettingsSave({ 
                    enabled: true, 
                    modelType: e.target.value 
                  })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="llama-hub">LLaMA Hub</option>
                  <option value="local">Local Model</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Max Tokens</label>
                <input
                  type="number"
                  value={preferences?.aiMaxTokens || 200}
                  onChange={(e) => handleAISettingsSave({ 
                    enabled: true, 
                    maxTokens: parseInt(e.target.value) 
                  })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  min="50"
                  max="1000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Temperature</label>
                <input
                  type="number"
                  step="0.1"
                  value={preferences?.aiTemperature || 0.7}
                  onChange={(e) => handleAISettingsSave({ 
                    enabled: true, 
                    temperature: parseFloat(e.target.value) 
                  })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  min="0"
                  max="2"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderSyncTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Sync Settings</h3>
        <div className="space-y-4">
          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={preferences?.syncEnabled || false}
                onChange={(e) => handleSyncSettingsSave({ enabled: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-gray-700">Enable cloud sync</span>
            </label>
          </div>
          
          {preferences?.syncEnabled && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Sync Interval (minutes)</label>
                <input
                  type="number"
                  value={preferences?.syncInterval || 60}
                  onChange={(e) => handleSyncSettingsSave({ 
                    enabled: true, 
                    interval: parseInt(e.target.value) 
                  })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  min="5"
                  max="1440"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Retry Attempts</label>
                <input
                  type="number"
                  value={preferences?.syncRetryAttempts || 3}
                  onChange={(e) => handleSyncSettingsSave({ 
                    enabled: true, 
                    retryAttempts: parseInt(e.target.value) 
                  })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  min="1"
                  max="10"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Retry Delay (ms)</label>
                <input
                  type="number"
                  value={preferences?.syncRetryDelay || 1000}
                  onChange={(e) => handleSyncSettingsSave({ 
                    enabled: true, 
                    retryDelay: parseInt(e.target.value) 
                  })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  min="100"
                  max="10000"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderBackupTab = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Backup & Export</h3>
        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-blue-900 mb-2">Export Settings</h4>
            <p className="text-sm text-blue-700 mb-3">
              Export your settings and integrations for backup or migration to another device.
            </p>
            <button
              onClick={async () => {
                try {
                  const settings = await userSettingsService.exportUserSettings();
                  const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `lucce-settings-${new Date().toISOString().split('T')[0]}.json`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                  showMessage('success', 'Settings exported successfully');
                } catch (error) {
                  showMessage('error', `Failed to export settings: ${error}`);
                }
              }}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Export Settings
            </button>
          </div>
          
          <div className="bg-yellow-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-yellow-900 mb-2">Import Settings</h4>
            <p className="text-sm text-yellow-700 mb-3">
              Import settings from a previously exported file.
            </p>
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  try {
                    const text = await file.text();
                    const settings = JSON.parse(text);
                    await userSettingsService.importUserSettings(settings);
                    await loadUserData();
                    showMessage('success', 'Settings imported successfully');
                  } catch (error) {
                    showMessage('error', `Failed to import settings: ${error}`);
                  }
                }
              }}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-500">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-6">Settings</h2>
      
      {message && (
        <div className={`mb-4 p-4 rounded ${
          message.type === 'success' ? 'bg-green-100 text-green-800' :
          message.type === 'error' ? 'bg-red-100 text-red-800' :
          'bg-blue-100 text-blue-800'
        }`}>
          {message.text}
        </div>
      )}

      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'account', label: 'Account' },
              { id: 'preferences', label: 'Preferences' },
              { id: 'integrations', label: 'Integrations' },
              { id: 'ai', label: 'AI' },
              { id: 'sync', label: 'Sync' },
              { id: 'backup', label: 'Backup' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as SettingsTab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'account' && renderAccountTab()}
          {activeTab === 'preferences' && renderPreferencesTab()}
          {activeTab === 'integrations' && renderIntegrationsTab()}
          {activeTab === 'ai' && renderAITab()}
          {activeTab === 'sync' && renderSyncTab()}
          {activeTab === 'backup' && renderBackupTab()}
        </div>
      </div>
    </div>
  );
};
