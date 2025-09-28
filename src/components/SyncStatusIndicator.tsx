import React from 'react';
import { SyncStatus } from '@/services/cloudSyncService';

interface SyncStatusIndicatorProps {
  syncStatus: SyncStatus;
  onSyncNow: () => void;
  onResolveConflicts: () => void;
}

export const SyncStatusIndicator: React.FC<SyncStatusIndicatorProps> = ({
  syncStatus,
  onSyncNow,
  onResolveConflicts
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'synced':
        return 'text-green-600';
      case 'pending':
        return 'text-yellow-600';
      case 'conflict':
        return 'text-red-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'synced':
        return '✓';
      case 'pending':
        return '⏳';
      case 'conflict':
        return '⚠';
      case 'error':
        return '❌';
      default:
        return '?';
    }
  };

  const formatDate = (date: Date | undefined) => {
    if (!date) return 'Never';
    return date.toLocaleString();
  };

  if (!syncStatus) {
    return <div className="bg-white p-4 rounded-lg shadow border">Loading sync status...</div>;
  }

  const isSyncDisabled = syncStatus.status === 'synced' && syncStatus.itemsPending === 0;
  const isSyncing = syncStatus.status === 'pending';

  return (
    <div className="bg-white p-4 rounded-lg shadow border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Sync Status</h3>
        <div className={`flex items-center space-x-2 ${getStatusColor(syncStatus.status)}`}>
          <span className="text-lg">{getStatusIcon(syncStatus.status)}</span>
          <span className="font-medium">
            {isSyncing ? 'Syncing...' : `Status: ${syncStatus.status.charAt(0).toUpperCase() + syncStatus.status.slice(1)}`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <div className="text-sm text-gray-600">Last Sync</div>
          <div className="font-medium">{formatDate(syncStatus.lastSync)}</div>
        </div>
        <div>
          <div className="text-sm text-gray-600">Next Sync</div>
          <div className="font-medium">{formatDate(syncStatus.nextSync)}</div>
        </div>
        <div>
          <div className="text-sm text-gray-600">Pending Items</div>
          <div className={`font-medium ${syncStatus.itemsPending > 0 ? 'text-yellow-600' : 'text-gray-900'}`}>
            {syncStatus.itemsPending}
          </div>
        </div>
        <div>
          <div className="text-sm text-gray-600">Conflicts</div>
          <div className={`font-medium ${syncStatus.conflictsCount > 0 ? 'text-red-600' : 'text-gray-900'}`}>
            {syncStatus.conflictsCount}
          </div>
        </div>
      </div>

      <div className="flex space-x-3">
        <button
          onClick={onSyncNow}
          disabled={isSyncDisabled || isSyncing}
          className={`flex-1 px-4 py-2 rounded font-medium ${
            isSyncDisabled || isSyncing
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {isSyncing ? 'Syncing...' : 'Sync Now'}
        </button>
        
        {syncStatus.conflictsCount > 0 && (
          <button
            onClick={onResolveConflicts}
            className="px-4 py-2 bg-red-600 text-white rounded font-medium hover:bg-red-700"
          >
            Resolve Conflicts ({syncStatus.conflictsCount})
          </button>
        )}
      </div>

      {syncStatus.itemsPending > 0 && (
        <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
          <div className="text-sm text-yellow-800">
            {syncStatus.itemsPending} items are waiting to be synced
          </div>
        </div>
      )}

      {syncStatus.conflictsCount > 0 && (
        <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded">
          <div className="text-sm text-red-800">
            {syncStatus.conflictsCount} conflicts need to be resolved
          </div>
        </div>
      )}
    </div>
  );
};
