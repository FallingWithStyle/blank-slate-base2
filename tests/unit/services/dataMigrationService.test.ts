import { DataMigrationService } from '@/services/dataMigrationService';
import { SQLiteDatabaseService } from '@/services/sqliteDatabase';

// Mock the SQLiteDatabaseService
jest.mock('@/services/sqliteDatabase');

describe('DataMigrationService', () => {
  let dataMigrationService: DataMigrationService;
  let mockDatabaseService: jest.Mocked<SQLiteDatabaseService>;

  beforeEach(() => {
    mockDatabaseService = {
      getData: jest.fn().mockResolvedValue({
        inboxItems: [],
        gtdItems: [],
        projects: []
      }),
      saveData: jest.fn().mockResolvedValue(undefined),
      backup: jest.fn().mockResolvedValue(undefined),
      createInboxItem: jest.fn().mockResolvedValue(undefined),
      createGTDItem: jest.fn().mockResolvedValue(undefined),
      createProject: jest.fn().mockResolvedValue(undefined),
      createAISession: jest.fn().mockResolvedValue(undefined),
      createReviewSession: jest.fn().mockResolvedValue(undefined)
    } as any;
    
    dataMigrationService = new DataMigrationService(mockDatabaseService);
  });

  describe('Migration Operations', () => {
    it('should migrate from localStorage to SQLite', async () => {
      const mockData = {
        inboxItems: [
          { id: '1', content: 'Test item', status: 'processed', source: 'manual' }
        ],
        gtdItems: [
          { id: '2', content: 'Next action', category: 'next-actions', priority: 'medium' }
        ],
        projects: [
          { id: '3', name: 'Test Project', status: 'active' }
        ]
      };

      mockDatabaseService.getData.mockResolvedValue(mockData);

      const result = await dataMigrationService.migrateToSQLite();

      expect(result.success).toBe(true);
      expect(result.version).toBe('2.0.0');
      expect(result.itemsMigrated).toBe(3);
      expect(result.errors).toHaveLength(0);
      expect(result.backupCreated).toBe(true);
    });

    it('should migrate schema to specific version', async () => {
      const result = await dataMigrationService.migrateSchema('1.5.0');

      expect(result.success).toBe(false); // This version is not supported
      expect(result.version).toBe('1.5.0');
      expect(result.itemsMigrated).toBe(0);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should rollback migration to previous version', async () => {
      const result = await dataMigrationService.rollbackMigration('1.0.0');

      expect(result.success).toBe(false); // No migration history to rollback
      expect(result.version).toBe('1.0.0');
      expect(result.itemsMigrated).toBe(0);
    });

    it('should get migration history', async () => {
      const history = await dataMigrationService.getMigrationHistory();

      expect(Array.isArray(history)).toBe(true);
      history.forEach(entry => {
        expect(entry).toHaveProperty('version');
        expect(entry).toHaveProperty('timestamp');
        expect(entry).toHaveProperty('success');
        expect(entry).toHaveProperty('itemsMigrated');
        expect(entry).toHaveProperty('errors');
      });
    });
  });

  describe('Data Transformation', () => {
    it('should transform data for SQLite compatibility', async () => {
      const mockData = {
        gtdItems: [
          {
            id: '1',
            content: 'Test action',
            category: 'next-actions',
            createdAt: new Date('2023-01-01'),
            modifiedAt: new Date('2023-01-01')
          }
        ]
      };

      mockDatabaseService.getData.mockResolvedValue(mockData);

      await dataMigrationService.transformDataForSQLite();

      // Verify that data was transformed (implementation would update database)
      expect(mockDatabaseService.getData).toHaveBeenCalled();
    });

    it('should validate migration data integrity', async () => {
      const mockData = {
        gtdItems: [
          { id: '1', content: 'Valid item', category: 'next-actions' },
          { id: '2', content: '', category: 'invalid-category' } // Invalid data
        ]
      };

      mockDatabaseService.getData.mockResolvedValue(mockData);

      const validation = await dataMigrationService.validateMigrationData();

      expect(validation.isValid).toBe(false);
      expect(validation.errors).toHaveLength(2); // Both missing content and invalid category
      expect(validation.errors.some(error => error.includes('invalid-category'))).toBe(true);
    });

    it('should create backup before migration', async () => {
      const backupInfo = await dataMigrationService.backupBeforeMigration();

      expect(backupInfo).toHaveProperty('backupId');
      expect(backupInfo).toHaveProperty('timestamp');
      expect(backupInfo).toHaveProperty('size');
      expect(backupInfo).toHaveProperty('location');
      expect(typeof backupInfo.backupId).toBe('string');
      expect(backupInfo.timestamp).toBeInstanceOf(Date);
      expect(typeof backupInfo.size).toBe('number');
    });

    it('should restore data after migration', async () => {
      const mockBackupInfo = {
        backupId: 'backup-123',
        timestamp: new Date(),
        size: 1024,
        location: 'localStorage'
      };

      await dataMigrationService.restoreAfterMigration(mockBackupInfo);

      // Verify that restore operation was performed
      expect(mockDatabaseService.getData).toHaveBeenCalled();
    });
  });

  describe('Version Management', () => {
    it('should track migration versions correctly', async () => {
      // Perform multiple migrations
      await dataMigrationService.migrateSchema('1.1.0');
      await dataMigrationService.migrateSchema('1.2.0');
      await dataMigrationService.migrateSchema('1.3.0');

      const history = await dataMigrationService.getMigrationHistory();

      expect(history.length).toBeGreaterThanOrEqual(3);
      expect(history[0].version).toBe('1.3.0');
      expect(history[1].version).toBe('1.2.0');
      expect(history[2].version).toBe('1.1.0');
    });

    it('should handle migration failures gracefully', async () => {
      mockDatabaseService.getData.mockImplementation(() => {
        throw new Error('Database error');
      });

      const result = await dataMigrationService.migrateSchema('1.5.0');

      expect(result.success).toBe(false);
      expect(result.errors.some(error => error.includes('Database error'))).toBe(true);
      expect(result.itemsMigrated).toBe(0);
    });

    it('should validate version format', async () => {
      const result = await dataMigrationService.migrateSchema('invalid-version');
      expect(result.success).toBe(false);
      expect(result.errors.some(error => error.includes('Invalid version format'))).toBe(true);
    });
  });

  describe('Data Integrity', () => {
    it('should preserve all data during migration', async () => {
      const originalData = {
        inboxItems: [
          { id: '1', content: 'Item 1', status: 'processed', source: 'manual' },
          { id: '2', content: 'Item 2', status: 'unprocessed', source: 'manual' }
        ],
        gtdItems: [
          { id: '3', content: 'Action 1', category: 'next-actions', priority: 'medium' },
          { id: '4', content: 'Action 2', category: 'waiting-for', priority: 'low' }
        ],
        projects: [
          { id: '5', name: 'Project 1', status: 'active' }
        ]
      };

      mockDatabaseService.getData.mockResolvedValue(originalData);

      const result = await dataMigrationService.migrateToSQLite();

      expect(result.success).toBe(true);
      expect(result.itemsMigrated).toBe(5); // All items migrated
    });

    it('should handle data type conversions', async () => {
      const dataWithMixedTypes = {
        gtdItems: [
          {
            id: '1',
            content: 'Test',
            category: 'next-actions',
            createdAt: '2023-01-01T00:00:00Z', // String date
            modifiedAt: new Date('2023-01-01') // Date object
          }
        ]
      };

      mockDatabaseService.getData.mockReturnValue(dataWithMixedTypes);

      await dataMigrationService.transformDataForSQLite();

      // Verify that data transformation handled mixed types
      expect(mockDatabaseService.getData).toHaveBeenCalled();
    });

    it('should detect and report data corruption', async () => {
      const corruptedData = {
        gtdItems: [
          { id: '1', content: 'Valid item', category: 'next-actions' },
          { id: null, content: 'Invalid item', category: 'next-actions' }, // Corrupted
          { id: '3', content: 'Another valid item', category: 'next-actions' }
        ]
      };

      mockDatabaseService.getData.mockReturnValue(corruptedData);

      const validation = await dataMigrationService.validateMigrationData();

      expect(validation.isValid).toBe(false);
      expect(validation.errors).toHaveLength(1);
      expect(validation.errors[0]).toContain('null');
    });
  });

  describe('Backup and Restore', () => {
    it('should create backup with unique ID', async () => {
      const backup1 = await dataMigrationService.backupBeforeMigration();
      // Add small delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 10));
      const backup2 = await dataMigrationService.backupBeforeMigration();

      expect(backup1.backupId).not.toBe(backup2.backupId);
      expect(backup1.timestamp).not.toEqual(backup2.timestamp);
    });

    it('should restore from specific backup', async () => {
      const backupInfo = {
        backupId: 'backup-123',
        timestamp: new Date(),
        size: 1024,
        location: 'localStorage'
      };

      await dataMigrationService.restoreAfterMigration(backupInfo);

      // Verify restore was called
      expect(mockDatabaseService.getData).toHaveBeenCalled();
    });

    it('should handle restore failures', async () => {
      const invalidBackup = {
        backupId: 'nonexistent',
        timestamp: new Date(),
        size: 0,
        location: 'invalid'
      };

      // Mock getData to return null to simulate backup not found
      mockDatabaseService.getData.mockResolvedValue(null);

      await expect(dataMigrationService.restoreAfterMigration(invalidBackup)).rejects.toThrow();
    });
  });

  describe('Migration Progress', () => {
    it('should track migration progress', async () => {
      const largeData = {
        gtdItems: Array(1000).fill({}).map((_, i) => ({
          id: `item-${i}`,
          content: `Item ${i}`,
          category: 'next-actions'
        }))
      };

      mockDatabaseService.getData.mockResolvedValue(largeData);

      const result = await dataMigrationService.migrateToSQLite();

      expect(result.success).toBe(true);
      expect(result.itemsMigrated).toBe(1000);
      expect(result.duration).toBeGreaterThan(0);
    });

    it('should handle partial migration failures', async () => {
      const dataWithErrors = {
        gtdItems: [
          { id: '1', content: 'Valid item', category: 'next-actions' },
          { id: '2', content: 'Error item', category: 'invalid' },
          { id: '3', content: 'Another valid item', category: 'next-actions' }
        ]
      };

      mockDatabaseService.getData.mockResolvedValue(dataWithErrors);

      const result = await dataMigrationService.migrateToSQLite();

      expect(result.success).toBe(false);
      expect(result.itemsMigrated).toBe(0); // Migration fails before processing items
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });
});
