import React, { useState, useEffect } from 'react';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { CloudSyncService } from '@/services/cloudSyncService';
import { DataExportService } from '@/services/dataExportService';
import { DataMigrationService } from '@/services/dataMigrationService';
import { DatabaseOptimizer } from '@/services/databaseOptimizer';
import { SyncStatus } from '@/services/cloudSyncService';
import { ExportOptions } from '@/services/dataExportService';

interface DataManagementDashboardProps {
  databaseService: BrowserDatabaseService;
  syncService: CloudSyncService | null;
  exportService: DataExportService;
  migrationService: DataMigrationService;
  optimizerService: DatabaseOptimizer;
}

type TabType = 'optimization' | 'sync' | 'export' | 'backup' | 'migration';

export const DataManagementDashboard: React.FC<DataManagementDashboardProps> = ({
  databaseService,
  syncService,
  exportService,
  migrationService,
  optimizerService
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('optimization');
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [optimizationMetrics, setOptimizationMetrics] = useState<any>(null);

  // Use the passed optimizer service instead of creating a new one

  useEffect(() => {
    const loadData = async () => {
      try {
        await Promise.all([
          loadSyncStatus(),
          loadOptimizationMetrics()
        ]);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      }
    };
    loadData();
  }, []);

  const loadSyncStatus = async () => {
    try {
      if (syncService) {
        const status = await syncService.getSyncStatus();
        setSyncStatus(status);
      } else {
        setSyncStatus({
          status: 'disabled',
          lastSync: new Date(),
          itemsPending: 0,
          conflictsCount: 0,
          nextSync: new Date()
        });
      }
    } catch (error) {
      console.error('Failed to load sync status:', error);
    }
  };

  const loadOptimizationMetrics = async () => {
    try {
      const metrics = await optimizerService.analyzePerformance();
      setOptimizationMetrics(metrics);
    } catch (error) {
      console.error('Failed to load optimization metrics:', error);
    }
  };

  const showMessage = (type: 'success' | 'error' | 'info', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleOptimizeDatabase = async () => {
    setIsLoading(true);
    try {
      await optimizerService.optimizeSchema();
      await loadOptimizationMetrics();
      showMessage('success', 'Database optimization completed successfully');
    } catch (error) {
      showMessage('error', `Optimization failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunMaintenance = async () => {
    setIsLoading(true);
    try {
      const report = await optimizerService.runMaintenance();
      showMessage('success', `Maintenance completed. ${report.operationsPerformed.length} operations performed.`);
      await loadOptimizationMetrics();
    } catch (error) {
      showMessage('error', `Maintenance failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckIntegrity = async () => {
    setIsLoading(true);
    try {
      const report = await optimizerService.checkDataIntegrity();
      if (report.isValid) {
        showMessage('success', 'Database integrity check passed');
      } else {
        showMessage('error', `Integrity issues found: ${report.issues.join(', ')}`);
      }
    } catch (error) {
      showMessage('error', `Integrity check failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncToCloud = async () => {
    setIsLoading(true);
    try {
      if (syncService) {
        const result = await syncService.syncToCloud();
        if (result.success) {
          showMessage('success', `Sync completed successfully. ${result.itemsSynced} items synced.`);
          await loadSyncStatus();
        } else {
          showMessage('error', `Sync failed: ${result.errors.join(', ')}`);
        }
      } else {
        showMessage('error', 'Cloud sync is not available - Notion service not configured');
      }
    } catch (error) {
      showMessage('error', `Sync failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncFromCloud = async () => {
    setIsLoading(true);
    try {
      if (syncService) {
        const result = await syncService.syncFromCloud();
        if (result.success) {
          showMessage('success', `Sync completed successfully. ${result.itemsSynced} items synced.`);
          await loadSyncStatus();
        } else {
          showMessage('error', `Sync failed: ${result.errors.join(', ')}`);
        }
      } else {
        showMessage('error', 'Cloud sync is not available - Notion service not configured');
      }
    } catch (error) {
      showMessage('error', `Sync failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportJSON = async () => {
    setIsLoading(true);
    try {
      const options: ExportOptions = {
        format: 'json',
        includeArchived: false
      };
      const result = await exportService.exportToJSON(options);
      if (result.success) {
        showMessage('success', `Export completed successfully. ${result.itemsExported} items exported.`);
      } else {
        showMessage('error', `Export failed: ${result.errors.join(', ')}`);
      }
    } catch (error) {
      showMessage('error', `Export failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = async () => {
    setIsLoading(true);
    try {
      const options: ExportOptions = {
        format: 'csv',
        includeArchived: false
      };
      const result = await exportService.exportToCSV(options);
      if (result.success) {
        showMessage('success', `Export completed successfully. ${result.itemsExported} items exported.`);
      } else {
        showMessage('error', `Export failed: ${result.errors.join(', ')}`);
      }
    } catch (error) {
      showMessage('error', `Export failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        const result = await exportService.importFromJSON(data);
        if (result.success) {
          showMessage('success', `Import completed successfully. ${result.itemsImported} items imported.`);
        } else {
          showMessage('error', `Import failed: ${result.errors.join(', ')}`);
        }
      } catch (error) {
        showMessage('error', `Import failed: ${error}`);
      }
    };
    reader.readAsText(file);
  };

  const renderOptimizationTab = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Database Performance</h3>
        {optimizationMetrics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{optimizationMetrics.queryTime.toFixed(2)}ms</div>
              <div className="text-sm text-gray-600">Query Time</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{(optimizationMetrics.indexUsage * 100).toFixed(1)}%</div>
              <div className="text-sm text-gray-600">Index Usage</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{(optimizationMetrics.dataSize / 1024).toFixed(1)}KB</div>
              <div className="text-sm text-gray-600">Data Size</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{(optimizationMetrics.fragmentationLevel * 100).toFixed(1)}%</div>
              <div className="text-sm text-gray-600">Fragmentation</div>
            </div>
          </div>
        )}
        <div className="space-y-3">
          <button
            onClick={handleOptimizeDatabase}
            disabled={isLoading}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? 'Optimizing...' : 'Optimize Database'}
          </button>
          <button
            onClick={handleRunMaintenance}
            disabled={isLoading}
            className="w-full bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
          >
            {isLoading ? 'Running...' : 'Run Maintenance'}
          </button>
          <button
            onClick={handleCheckIntegrity}
            disabled={isLoading}
            className="w-full bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700 disabled:opacity-50"
          >
            {isLoading ? 'Checking...' : 'Check Integrity'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderSyncTab = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Cloud Sync Status</h3>
        {syncStatus && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-600">Last Sync</div>
                <div className="font-medium">{syncStatus.lastSync.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Status</div>
                <div className={`font-medium ${
                  syncStatus.status === 'synced' ? 'text-green-600' :
                  syncStatus.status === 'pending' ? 'text-yellow-600' :
                  syncStatus.status === 'conflict' ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {syncStatus.status.charAt(0).toUpperCase() + syncStatus.status.slice(1)}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Pending Items</div>
                <div className="font-medium">{syncStatus.itemsPending}</div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Conflicts</div>
                <div className="font-medium">{syncStatus.conflictsCount}</div>
              </div>
            </div>
            <div className="pt-4 border-t">
              <div className="flex space-x-3">
                <button
                  onClick={handleSyncToCloud}
                  disabled={isLoading}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {isLoading ? 'Syncing...' : 'Sync to Cloud'}
                </button>
                <button
                  onClick={handleSyncFromCloud}
                  disabled={isLoading}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
                >
                  {isLoading ? 'Syncing...' : 'Sync from Cloud'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderExportTab = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Export Data</h3>
        <div className="space-y-3">
          <button
            onClick={handleExportJSON}
            disabled={isLoading}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? 'Exporting...' : 'Export to JSON'}
          </button>
          <button
            onClick={handleExportCSV}
            disabled={isLoading}
            className="w-full bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
          >
            {isLoading ? 'Exporting...' : 'Export to CSV'}
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Import Data</h3>
        <div>
          <input
            type="file"
            accept=".json"
            onChange={handleFileImport}
            className="w-full p-2 border border-gray-300 rounded"
          />
          <p className="text-sm text-gray-600 mt-2">Select a JSON file to import data</p>
        </div>
      </div>
    </div>
  );

  const renderBackupTab = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Backup & Restore</h3>
        <div className="space-y-3">
          <button
            onClick={() => databaseService.backup()}
            disabled={isLoading}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Create Backup
          </button>
          <p className="text-sm text-gray-600">
            Backups are automatically created daily and stored in your browser's local storage.
          </p>
        </div>
      </div>
    </div>
  );

  const handleMigrateToSQLite = async () => {
    setIsLoading(true);
    try {
      const result = await migrationService.migrateToSQLite();
      if (result.success) {
        showMessage('success', `Migration completed successfully. ${result.itemsMigrated} items migrated.`);
      } else {
        showMessage('error', `Migration failed: ${result.errors.join(', ')}`);
      }
    } catch (error) {
      showMessage('error', `Migration failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMigrationTab = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Database Migration</h3>
        <div className="space-y-3">
          <button
            onClick={handleMigrateToSQLite}
            disabled={isLoading}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? 'Migrating...' : 'Migrate to SQLite'}
          </button>
          <p className="text-sm text-gray-600">
            Migrate your data from localStorage to SQLite for better performance and reliability.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-6">Data Management</h2>
      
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
              { id: 'optimization', label: 'Database Optimization' },
              { id: 'sync', label: 'Cloud Sync' },
              { id: 'export', label: 'Export/Import' },
              { id: 'backup', label: 'Backup/Restore' },
              { id: 'migration', label: 'Migration Tools' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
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
          {activeTab === 'optimization' && renderOptimizationTab()}
          {activeTab === 'sync' && renderSyncTab()}
          {activeTab === 'export' && renderExportTab()}
          {activeTab === 'backup' && renderBackupTab()}
          {activeTab === 'migration' && renderMigrationTab()}
        </div>
      </div>
    </div>
  );
};
