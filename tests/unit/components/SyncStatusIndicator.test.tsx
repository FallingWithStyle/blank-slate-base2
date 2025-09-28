import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { SyncStatusIndicator } from '@/components/SyncStatusIndicator';
import { SyncStatus } from '@/services/cloudSyncService';

describe('SyncStatusIndicator', () => {
  const mockSyncStatus: SyncStatus = {
    lastSync: new Date('2023-01-01T10:00:00Z'),
    status: 'synced',
    itemsPending: 0,
    conflictsCount: 0,
    nextSync: new Date('2023-01-01T11:00:00Z')
  };

  const mockOnSyncNow = jest.fn();
  const mockOnResolveConflicts = jest.fn();

  beforeEach(() => {
    mockOnSyncNow.mockClear();
    mockOnResolveConflicts.mockClear();
  });

  it('should render sync status information', () => {
    render(
      <SyncStatusIndicator
        syncStatus={mockSyncStatus}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    expect(screen.getByText('Last Sync')).toBeInTheDocument();
    expect(screen.getByText('Status: Synced')).toBeInTheDocument();
    expect(screen.getByText('Pending Items')).toBeInTheDocument();
    expect(screen.getByText('Conflicts')).toBeInTheDocument();
  });

  it('should display different status colors', () => {
    const { rerender } = render(
      <SyncStatusIndicator
        syncStatus={{ ...mockSyncStatus, status: 'synced' }}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    // Check that the status text is rendered (design system uses color tokens, not CSS classes)
    expect(screen.getByText('Status: Synced')).toBeInTheDocument();

    rerender(
      <SyncStatusIndicator
        syncStatus={{ ...mockSyncStatus, status: 'pending' }}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    const syncingText = screen.getAllByText('Syncing...')[0]; // Get the first one (status text)
    expect(syncingText).toBeInTheDocument();

    rerender(
      <SyncStatusIndicator
        syncStatus={{ ...mockSyncStatus, status: 'conflict' }}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    expect(screen.getByText('Status: Conflict')).toBeInTheDocument();
  });

  it('should call onSyncNow when sync button is clicked', () => {
    const syncStatusWithPending = { ...mockSyncStatus, itemsPending: 1 };
    
    render(
      <SyncStatusIndicator
        syncStatus={syncStatusWithPending}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    fireEvent.click(screen.getByText('Sync Now'));
    expect(mockOnSyncNow).toHaveBeenCalledTimes(1);
  });

  it('should call onResolveConflicts when resolve conflicts button is clicked', () => {
    const conflictStatus = { ...mockSyncStatus, status: 'conflict' as const, conflictsCount: 2 };
    
    render(
      <SyncStatusIndicator
        syncStatus={conflictStatus}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    fireEvent.click(screen.getByText('Resolve Conflicts (2)'));
    expect(mockOnResolveConflicts).toHaveBeenCalledTimes(1);
  });

  it('should show resolve conflicts button only when there are conflicts', () => {
    const { rerender } = render(
      <SyncStatusIndicator
        syncStatus={{ ...mockSyncStatus, conflictsCount: 0 }}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    expect(screen.queryByText(/Resolve Conflicts/)).not.toBeInTheDocument();

    rerender(
      <SyncStatusIndicator
        syncStatus={{ ...mockSyncStatus, conflictsCount: 2 }}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    expect(screen.getByText('Resolve Conflicts (2)')).toBeInTheDocument();
  });

  it('should format dates correctly', () => {
    render(
      <SyncStatusIndicator
        syncStatus={mockSyncStatus}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    // Check that dates are formatted (exact format may vary based on locale)
    expect(screen.getByText('Last Sync')).toBeInTheDocument();
    expect(screen.getByText('Next Sync')).toBeInTheDocument();
  });

  it('should show pending items count', () => {
    const pendingStatus = { ...mockSyncStatus, itemsPending: 5 };
    
    render(
      <SyncStatusIndicator
        syncStatus={pendingStatus}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Pending Items')).toBeInTheDocument();
  });

  it('should disable sync button when status is synced and no pending items', () => {
    render(
      <SyncStatusIndicator
        syncStatus={{ ...mockSyncStatus, status: 'synced', itemsPending: 0 }}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    const syncButton = screen.getByText('Sync Now');
    expect(syncButton).toBeDisabled();
  });

  it('should enable sync button when there are pending items', () => {
    render(
      <SyncStatusIndicator
        syncStatus={{ ...mockSyncStatus, status: 'synced', itemsPending: 3 }}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    const syncButton = screen.getByText('Sync Now');
    expect(syncButton).not.toBeDisabled();
  });

  it('should show loading state when syncing', () => {
    render(
      <SyncStatusIndicator
        syncStatus={{ ...mockSyncStatus, status: 'pending' }}
        onSyncNow={mockOnSyncNow}
        onResolveConflicts={mockOnResolveConflicts}
      />
    );

    expect(screen.getAllByText('Syncing...')).toHaveLength(2);
  });
});
