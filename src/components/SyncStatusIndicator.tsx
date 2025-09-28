import React from 'react';
import { SyncStatus } from '@/services/cloudSyncService';
import { 
  Card, 
  CardHeader, 
  CardContent, 
  Button, 
  Text, 
  Stack, 
  Grid, 
  GridItem 
} from '@/design-system';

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
      <Card variant="elevated" padding="md">
        <Text>Loading sync status...</Text>
      </Card>
    );
  }

  const isSyncDisabled = syncStatus.status === 'synced' && syncStatus.itemsPending === 0;
  const isSyncing = syncStatus.status === 'pending';

  return (
    <Card variant="elevated" padding="md">
      <CardHeader>
        <Stack direction="row" justify="space-between" align="center">
          <Text as="h3" size="lg" weight="semibold">
            Sync Status
          </Text>
          <Stack direction="row" spacing="sm" align="center">
            <Text size="lg">{getStatusIcon(syncStatus.status)}</Text>
            <Text weight="medium" color={getStatusColor(syncStatus.status)}>
              {isSyncing ? 'Syncing...' : `Status: ${syncStatus.status.charAt(0).toUpperCase() + syncStatus.status.slice(1)}`}
            </Text>
          </Stack>
        </Stack>
      </CardHeader>

      <CardContent>
        <Grid columns={{ xs: 1, md: 2 }} gap="md" className="mb-4">
          <GridItem>
            <Stack spacing="xs">
              <Text size="sm" color="secondary">Last Sync</Text>
              <Text weight="medium">{formatDate(syncStatus.lastSync)}</Text>
            </Stack>
          </GridItem>
          <GridItem>
            <Stack spacing="xs">
              <Text size="sm" color="secondary">Next Sync</Text>
              <Text weight="medium">{formatDate(syncStatus.nextSync)}</Text>
            </Stack>
          </GridItem>
          <GridItem>
            <Stack spacing="xs">
              <Text size="sm" color="secondary">Pending Items</Text>
              <Text weight="medium" color={syncStatus.itemsPending > 0 ? 'warning' : 'primary'}>
                {syncStatus.itemsPending}
              </Text>
            </Stack>
          </GridItem>
          <GridItem>
            <Stack spacing="xs">
              <Text size="sm" color="secondary">Conflicts</Text>
              <Text weight="medium" color={syncStatus.conflictsCount > 0 ? 'error' : 'primary'}>
                {syncStatus.conflictsCount}
              </Text>
            </Stack>
          </GridItem>
        </Grid>

        <Stack direction="row" spacing="sm">
          <Button
            variant="primary"
            onClick={onSyncNow}
            disabled={isSyncDisabled || isSyncing}
            className="flex-1"
          >
            {isSyncing ? 'Syncing...' : 'Sync Now'}
          </Button>
          
          {syncStatus.conflictsCount > 0 && (
            <Button
              variant="primary"
              onClick={onResolveConflicts}
            >
              Resolve Conflicts ({syncStatus.conflictsCount})
            </Button>
          )}
        </Stack>

        {syncStatus.itemsPending > 0 && (
          <Card variant="filled" padding="sm" className="mt-3">
            <Text size="sm" color="warning">
              {syncStatus.itemsPending} items are waiting to be synced
            </Text>
          </Card>
        )}

        {syncStatus.conflictsCount > 0 && (
          <Card variant="filled" padding="sm" className="mt-3">
            <Text size="sm" color="error">
              {syncStatus.conflictsCount} conflicts need to be resolved
            </Text>
          </Card>
        )}
      </CardContent>
    </Card>
  );
};
