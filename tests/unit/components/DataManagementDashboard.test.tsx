import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DataManagementDashboard } from '@/components/DataManagementDashboard';
import { SQLiteDatabaseService } from '@/services/sqliteDatabase';
import { CloudSyncService } from '@/services/cloudSyncService';
import { DataExportService } from '@/services/dataExportService';
import { DataMigrationService } from '@/services/dataMigrationService';
import { DatabaseOptimizer } from '@/services/databaseOptimizer';

// Mock dependencies
jest.mock('@/services/sqliteDatabase');
jest.mock('@/services/cloudSyncService');
jest.mock('@/services/dataExportService');
jest.mock('@/services/dataMigrationService');
jest.mock('@/services/databaseOptimizer');

describe('DataManagementDashboard', () => {
  let mockDatabaseService: jest.Mocked<SQLiteDatabaseService>;
  let mockSyncService: jest.Mocked<CloudSyncService>;
  let mockExportService: jest.Mocked<DataExportService>;
  let mockMigrationService: jest.Mocked<DataMigrationService>;
  let mockOptimizerService: jest.Mocked<DatabaseOptimizer>;

  beforeEach(() => {
    mockDatabaseService = {
      getData: jest.fn().mockResolvedValue({
        inboxItems: [],
        gtdItems: [],
        projects: []
      }),
      backup: jest.fn().mockResolvedValue(undefined)
    } as any;
    
    mockSyncService = {
      getSyncStatus: jest.fn().mockResolvedValue({
        lastSync: new Date(),
        status: 'synced',
        itemsPending: 0,
        conflictsCount: 0,
        nextSync: new Date(Date.now() + 3600000)
      }),
      syncToCloud: jest.fn().mockResolvedValue({
        success: true,
        itemsSynced: 0,
        conflicts: [],
        errors: [],
        duration: 0
      })
    } as any;
    
    mockExportService = {
      exportToJSON: jest.fn().mockResolvedValue({
        success: true,
        filePath: 'export.json',
        dataSize: 1024,
        itemsExported: 10,
        errors: []
      })
    } as any;

    mockMigrationService = {
      migrateToSQLite: jest.fn().mockResolvedValue({
        success: true,
        version: '2.0.0',
        itemsMigrated: 0,
        errors: []
      })
    } as any;

    mockOptimizerService = {
      analyzePerformance: jest.fn().mockResolvedValue({
        dataSize: 1024,
        itemCount: 0,
        averageItemSize: 0,
        fragmentationLevel: 0,
        indexCount: 0,
        lastOptimized: null,
        queryTime: 1.5,
        indexUsage: 0.85
      }),
      optimizeSchema: jest.fn().mockResolvedValue(undefined),
      runMaintenance: jest.fn().mockResolvedValue(undefined)
    } as any;
  });

  it('should render dashboard with all tabs', () => {
    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    expect(screen.getByText('Database Optimization')).toBeInTheDocument();
    expect(screen.getByText('Cloud Sync')).toBeInTheDocument();
    expect(screen.getByText('Export/Import')).toBeInTheDocument();
    expect(screen.getByText('Backup/Restore')).toBeInTheDocument();
    expect(screen.getByText('Migration Tools')).toBeInTheDocument();
  });

  it('should switch between tabs when clicked', () => {
    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    // Click on Cloud Sync tab
    fireEvent.click(screen.getByText('Cloud Sync'));
    expect(screen.getByText('Cloud Sync Status')).toBeInTheDocument();

    // Click on Export/Import tab
    fireEvent.click(screen.getByText('Export/Import'));
    expect(screen.getByText('Export Data')).toBeInTheDocument();
  });

  it('should display database optimization tools', () => {
    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    expect(screen.getByText('Optimize Database')).toBeInTheDocument();
    expect(screen.getByText('Run Maintenance')).toBeInTheDocument();
    expect(screen.getByText('Check Integrity')).toBeInTheDocument();
  });

  it('should display sync status and controls', async () => {
    mockSyncService.getSyncStatus.mockResolvedValue({
      lastSync: new Date(),
      status: 'synced',
      itemsPending: 0,
      conflictsCount: 0,
      nextSync: new Date(Date.now() + 3600000)
    });

    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    // Click on Cloud Sync tab
    fireEvent.click(screen.getByText('Cloud Sync'));

    await waitFor(() => {
      expect(screen.getByText('Last Sync')).toBeInTheDocument();
      expect(screen.getByText('Synced')).toBeInTheDocument();
    });
  });

  it('should display export/import options', () => {
    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    // Click on Export/Import tab
    fireEvent.click(screen.getByText('Export/Import'));

    expect(screen.getByText('Export to JSON')).toBeInTheDocument();
    expect(screen.getByText('Export to CSV')).toBeInTheDocument();
    expect(screen.getByText('Select a JSON file to import data')).toBeInTheDocument();
  });

  it('should handle database optimization', async () => {
    mockDatabaseService.getData.mockResolvedValue({
      inboxItems: [],
      gtdItems: [],
      projects: []
    });

    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    // Click optimize database button
    fireEvent.click(screen.getByText('Optimize Database'));

    await waitFor(() => {
      expect(screen.getByText('Database optimization completed successfully')).toBeInTheDocument();
    });
  });

  it('should handle sync operations', async () => {
    mockSyncService.syncToCloud.mockResolvedValue({
      success: true,
      itemsSynced: 5,
      conflicts: [],
      errors: [],
      duration: 1000
    });

    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    // Click on Cloud Sync tab
    fireEvent.click(screen.getByText('Cloud Sync'));

    // Wait for sync status to load and buttons to appear
    await waitFor(() => {
      expect(screen.getByText('Sync to Cloud')).toBeInTheDocument();
    });

    // Click sync to cloud button
    fireEvent.click(screen.getByText('Sync to Cloud'));

    await waitFor(() => {
      expect(screen.getByText('Sync completed successfully. 5 items synced.')).toBeInTheDocument();
    });
  });

  it('should handle export operations', async () => {
    mockExportService.exportToJSON.mockResolvedValue({
      success: true,
      filePath: 'export.json',
      dataSize: 1024,
      itemsExported: 10,
      errors: []
    });

    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    // Click on Export/Import tab
    fireEvent.click(screen.getByText('Export/Import'));

    // Click export JSON button
    fireEvent.click(screen.getByText('Export to JSON'));

    await waitFor(() => {
      expect(screen.getByText('Export completed successfully. 10 items exported.')).toBeInTheDocument();
    });
  });

  it('should display error messages when operations fail', async () => {
    mockOptimizerService.optimizeSchema.mockRejectedValue(new Error('Database error'));

    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    // Click optimize database button
    fireEvent.click(screen.getByText('Optimize Database'));

    await waitFor(() => {
      expect(screen.getByText(/Optimization failed/)).toBeInTheDocument();
    });
  });

  it('should show loading states during operations', async () => {
    mockSyncService.syncToCloud.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve({
        success: true,
        itemsSynced: 0,
        conflicts: [],
        errors: [],
        duration: 0
      }), 100))
    );

    render(
      <DataManagementDashboard
        databaseService={mockDatabaseService}
        syncService={mockSyncService}
        exportService={mockExportService}
        migrationService={mockMigrationService}
        optimizerService={mockOptimizerService}
      />
    );

    // Click on Cloud Sync tab
    fireEvent.click(screen.getByText('Cloud Sync'));

    // Wait for sync status to load and buttons to appear
    await waitFor(() => {
      expect(screen.getByText('Sync to Cloud')).toBeInTheDocument();
    });

    // Click sync to cloud button
    fireEvent.click(screen.getByText('Sync to Cloud'));

    expect(screen.getAllByText('Syncing...')).toHaveLength(2);

    await waitFor(() => {
      expect(screen.queryByText('Syncing...')).not.toBeInTheDocument();
    });
  });
});
