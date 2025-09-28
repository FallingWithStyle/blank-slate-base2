import React from 'react';
import { SyncStatus } from '@/services/cloudSyncService';
import { Card, CardHeader, CardContent, Button, Text } from '@/design-system';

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
        return 'text-muted-foreground';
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
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
        <div className="w-2 h-2 bg-muted-foreground rounded-full"></div>
        Loading sync status...
      </div>
    );
  }

  const isSyncDisabled = syncStatus.status === 'synced' && syncStatus.itemsPending === 0;
  const isSyncing = syncStatus.status === 'pending';

  return (
    <div className="flex items-center gap-4 text-sm">
      {/* Status indicator */}
      <div className="flex items-center gap-2">
        <span className={`text-lg ${getStatusColor(syncStatus.status)}`}>
          {getStatusIcon(syncStatus.status)}
        </span>
        <span className={`font-medium ${getStatusColor(syncStatus.status)}`}>
          {isSyncing ? 'Syncing...' : `${syncStatus.status.charAt(0).toUpperCase() + syncStatus.status.slice(1)}`}
        </span>
      </div>

      {/* Quick stats */}
      <div className="hidden sm:flex items-center gap-4 text-muted-foreground">
        {syncStatus.itemsPending > 0 && (
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
            {syncStatus.itemsPending} pending
          </span>
        )}
        
        {syncStatus.conflictsCount > 0 && (
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
            {syncStatus.conflictsCount} conflicts
          </span>
        )}
        
        <span>Last: {formatDate(syncStatus.lastSync)}</span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={onSyncNow}
          disabled={isSyncDisabled || isSyncing}
          className="transition-all duration-200 hover:scale-105 active:scale-95"
        >
          {isSyncing ? 'Syncing...' : 'Sync'}
        </Button>
        
        {syncStatus.conflictsCount > 0 && (
          <Button
            variant="tertiary"
            size="sm"
            onClick={onResolveConflicts}
            className="transition-all duration-200 hover:scale-105 active:scale-95"
          >
            Resolve ({syncStatus.conflictsCount})
          </Button>
        )}
      </div>
    </div>
  );
};