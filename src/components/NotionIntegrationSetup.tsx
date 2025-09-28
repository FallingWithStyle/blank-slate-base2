import React, { useState } from 'react';
import { UserSettingsService } from '../services/userSettingsService';

interface NotionIntegrationSetupProps {
  userSettingsService: UserSettingsService;
  onClose: () => void;
  onSuccess: () => void;
}

export const NotionIntegrationSetup: React.FC<NotionIntegrationSetupProps> = ({
  userSettingsService,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    apiKey: '',
    databaseId: '',
    workspaceId: '',
    gtdDatabaseId: '',
    projectsDatabaseId: '',
    isEnabled: true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Validate required fields
      if (!formData.apiKey || !formData.databaseId || !formData.workspaceId) {
        throw new Error('API Key, Database ID, and Workspace ID are required');
      }

      await userSettingsService.setNotionSettings({
        apiKey: formData.apiKey,
        databaseId: formData.databaseId,
        workspaceId: formData.workspaceId,
        gtdDatabaseId: formData.gtdDatabaseId || undefined,
        projectsDatabaseId: formData.projectsDatabaseId || undefined,
        isEnabled: formData.isEnabled
      });

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save Notion settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Notion Integration Setup</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <span className="sr-only">Close</span>
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="mb-4 p-3 bg-blue-50 rounded-md">
            <h4 className="text-sm font-medium text-blue-900 mb-2">How to get your Notion credentials:</h4>
            <ol className="text-xs text-blue-800 space-y-1">
              <li>1. Go to <a href="https://www.notion.so/my-integrations" target="_blank" rel="noopener noreferrer" className="underline">notion.so/my-integrations</a></li>
              <li>2. Click "New integration"</li>
              <li>3. Give it a name and select your workspace</li>
              <li>4. Copy the "Internal Integration Token" (API Key)</li>
              <li>5. Share your database with the integration</li>
            </ol>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700">
                API Key *
              </label>
              <input
                type="password"
                id="apiKey"
                name="apiKey"
                value={formData.apiKey}
                onChange={handleInputChange}
                placeholder="secret_..."
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="databaseId" className="block text-sm font-medium text-gray-700">
                Database ID *
              </label>
              <input
                type="text"
                id="databaseId"
                name="databaseId"
                value={formData.databaseId}
                onChange={handleInputChange}
                placeholder="32-character database ID"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="workspaceId" className="block text-sm font-medium text-gray-700">
                Workspace ID *
              </label>
              <input
                type="text"
                id="workspaceId"
                name="workspaceId"
                value={formData.workspaceId}
                onChange={handleInputChange}
                placeholder="32-character workspace ID"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="gtdDatabaseId" className="block text-sm font-medium text-gray-700">
                GTD Database ID (Optional)
              </label>
              <input
                type="text"
                id="gtdDatabaseId"
                name="gtdDatabaseId"
                value={formData.gtdDatabaseId}
                onChange={handleInputChange}
                placeholder="32-character GTD database ID"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="projectsDatabaseId" className="block text-sm font-medium text-gray-700">
                Projects Database ID (Optional)
              </label>
              <input
                type="text"
                id="projectsDatabaseId"
                name="projectsDatabaseId"
                value={formData.projectsDatabaseId}
                onChange={handleInputChange}
                placeholder="32-character projects database ID"
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="isEnabled"
                name="isEnabled"
                checked={formData.isEnabled}
                onChange={handleInputChange}
                className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
              <label htmlFor="isEnabled" className="ml-2 text-sm text-gray-700">
                Enable this integration
              </label>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Integration'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
