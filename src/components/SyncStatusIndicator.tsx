import React from 'react';
import { SyncStatus } from '@/services/cloudSyncService';
import './SyncStatusIndicator.css';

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
        return 'success';
      case 'pending':
        return 'warning';
      case 'conflict':
        return 'error';
      case 'error':
        return 'error';
      default:
        return 'secondary';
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
      <div className="sync-status-loading">
        <span className="sync-loading-text">Loading sync status...</span>
      </div>
    );
  }

  const isSyncDisabled = syncStatus.status === 'synced' && syncStatus.itemsPending === 0;
  const isSyncing = syncStatus.status === 'pending';

  return (
    <div className="sync-status-indicator">
      <div className="sync-status-main">
        <div className="status-info">
          <span className={`status-icon status-${syncStatus.status}`}>
            {getStatusIcon(syncStatus.status)}
          </span>
          <span className="status-text">
            {isSyncing ? 'Syncing...' : syncStatus.status.charAt(0).toUpperCase() + syncStatus.status.slice(1)}
          </span>
        </div>
        
        <div className="sync-details">
          <div className="detail-item">
            <span className="detail-label">Last Sync</span>
            <span className="detail-value">{formatDate(syncStatus.lastSync)}</span>
          </div>
          
          {syncStatus.itemsPending > 0 && (
            <div className="detail-item">
              <span className="detail-label">Pending</span>
              <span className="detail-value pending">{syncStatus.itemsPending}</span>
            </div>
          )}
          
          {syncStatus.conflictsCount > 0 && (
            <div className="detail-item">
              <span className="detail-label">Conflicts</span>
              <span className="detail-value conflicts">{syncStatus.conflictsCount}</span>
            </div>
          )}
        </div>
      </div>

      <div className="sync-actions">
        <button
          onClick={onSyncNow}
          disabled={isSyncDisabled || isSyncing}
          className="sync-button"
        >
          <span className="sync-icon">🔄</span>
          <span className="sync-label">
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </span>
        </button>
        
        {syncStatus.conflictsCount > 0 && (
          <button
            onClick={onResolveConflicts}
            className="resolve-button"
          >
            <span className="resolve-icon">⚠️</span>
            <span className="resolve-label">
              Resolve ({syncStatus.conflictsCount})
            </span>
          </button>
        )}
      </div>

      {/* Status Messages */}
      {syncStatus.itemsPending > 0 && (
        <div className="status-message pending">
          <span className="message-icon">⏳</span>
          <span className="message-text">
            {syncStatus.itemsPending} items waiting to be synced
          </span>
        </div>
      )}

      {syncStatus.conflictsCount > 0 && (
        <div className="status-message conflicts">
          <span className="message-icon">⚠️</span>
          <span className="message-text">
            {syncStatus.conflictsCount} conflicts need to be resolved
          </span>
        </div>
      )}
    </div>
  );
};
