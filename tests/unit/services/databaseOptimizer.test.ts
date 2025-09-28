import { DatabaseOptimizer } from '@/services/databaseOptimizer';
import { SQLiteDatabaseService } from '@/services/sqliteDatabase';
import { DatabaseConfig } from '@/types';

// Mock the SQLiteDatabaseService
jest.mock('@/services/sqliteDatabase');

describe('DatabaseOptimizer', () => {
  let databaseOptimizer: DatabaseOptimizer;
  let mockDatabaseService: jest.Mocked<SQLiteDatabaseService>;
  let mockConfig: DatabaseConfig;

  beforeEach(() => {
    mockConfig = {
      path: 'test-db',
      autoBackup: true,
      backupInterval: 24
    };
    
    mockDatabaseService = new SQLiteDatabaseService(mockConfig) as jest.Mocked<SQLiteDatabaseService>;
    
    // Mock the getData method to return a default structure
    mockDatabaseService.getData.mockResolvedValue({
      inboxItems: [],
      gtdItems: [],
      projects: []
    });

    // Mock the db property that the optimizer accesses
    (mockDatabaseService as any).db = {
      exec: jest.fn(),
      prepare: jest.fn().mockReturnValue({
        get: jest.fn().mockReturnValue({ 
          size: 1024,
          page_count: 10,
          page_size: 1024,
          inbox_count: 5,
          gtd_count: 10,
          project_count: 3,
          ai_count: 2,
          review_count: 1
        }),
        run: jest.fn(),
        all: jest.fn().mockReturnValue([])
      })
    };
    
    databaseOptimizer = new DatabaseOptimizer(mockDatabaseService);
  });

  describe('Schema Optimization', () => {
    it('should optimize database schema for performance', async () => {
      // Test schema optimization
      const result = await databaseOptimizer.optimizeSchema();
      expect(result).toBeUndefined(); // void method
      
      // Verify that the db.exec method was called for index creation
      expect((mockDatabaseService as any).db.exec).toHaveBeenCalled();
    });

    it('should create performance indexes', async () => {
      // Test index creation
      const result = await databaseOptimizer.createIndexes();
      expect(result).toBeUndefined();
    });

    it('should analyze database performance and return metrics', async () => {
      // Mock performance data
      const mockPerformanceData = {
        queryTime: 150,
        indexUsage: 0.85,
        dataSize: 1024000,
        fragmentationLevel: 0.15
      };

      mockDatabaseService.getData.mockReturnValue({
        inboxItems: Array(100).fill({}),
        gtdItems: Array(200).fill({}),
        projects: Array(50).fill({})
      });

      const metrics = await databaseOptimizer.analyzePerformance();
      
      expect(metrics).toHaveProperty('queryTime');
      expect(metrics).toHaveProperty('indexUsage');
      expect(metrics).toHaveProperty('dataSize');
      expect(metrics).toHaveProperty('fragmentationLevel');
      expect(typeof metrics.queryTime).toBe('number');
      expect(typeof metrics.indexUsage).toBe('number');
    });

    it('should vacuum database to reclaim space', async () => {
      const result = await databaseOptimizer.vacuumDatabase();
      expect(result).toBeUndefined();
    });
  });

  describe('Data Management', () => {
    it('should archive old data based on threshold date', async () => {
      const thresholdDate = new Date('2023-01-01');
      const result = await databaseOptimizer.archiveOldData(thresholdDate);
      expect(result).toBeUndefined();
    });

    it('should compress data to reduce storage size', async () => {
      const result = await databaseOptimizer.compressData();
      expect(result).toBeUndefined();
    });

    it('should defragment database for better performance', async () => {
      const result = await databaseOptimizer.defragmentDatabase();
      expect(result).toBeUndefined();
    });

    it('should optimize queries for better performance', async () => {
      const result = await databaseOptimizer.optimizeQueries();
      expect(result).toBeUndefined();
    });
  });

  describe('Maintenance Operations', () => {
    it('should run comprehensive database maintenance', async () => {
      const report = await databaseOptimizer.runMaintenance();
      
      expect(report).toHaveProperty('operationsPerformed');
      expect(report).toHaveProperty('performanceImprovement');
      expect(report).toHaveProperty('dataSizeReduction');
      expect(report).toHaveProperty('errors');
      expect(Array.isArray(report.operationsPerformed)).toBe(true);
      expect(Array.isArray(report.errors)).toBe(true);
      expect(typeof report.performanceImprovement).toBe('number');
      expect(typeof report.dataSizeReduction).toBe('number');
    });

    it('should check data integrity and return report', async () => {
      const integrityReport = await databaseOptimizer.checkDataIntegrity();
      
      expect(integrityReport).toHaveProperty('isValid');
      expect(integrityReport).toHaveProperty('issues');
      expect(integrityReport).toHaveProperty('corruptedItems');
      expect(typeof integrityReport.isValid).toBe('boolean');
      expect(Array.isArray(integrityReport.issues)).toBe(true);
      expect(Array.isArray(integrityReport.corruptedItems)).toBe(true);
    });

    it('should repair database when corruption is detected', async () => {
      const result = await databaseOptimizer.repairDatabase();
      expect(result).toBeUndefined();
    });

    it('should create database backup before maintenance', async () => {
      const backupInfo = await databaseOptimizer.backupDatabase();
      
      expect(backupInfo).toHaveProperty('backupId');
      expect(backupInfo).toHaveProperty('timestamp');
      expect(backupInfo).toHaveProperty('size');
      expect(backupInfo).toHaveProperty('location');
      expect(typeof backupInfo.backupId).toBe('string');
      expect(backupInfo.timestamp).toBeInstanceOf(Date);
      expect(typeof backupInfo.size).toBe('number');
    });
  });

  describe('Performance Monitoring', () => {
    it('should track query performance over time', async () => {
      // Test that performance metrics are properly calculated
      const metrics = await databaseOptimizer.analyzePerformance();
      
      expect(metrics.queryTime).toBeGreaterThanOrEqual(0);
      expect(metrics.indexUsage).toBeGreaterThanOrEqual(0);
      expect(metrics.indexUsage).toBeLessThanOrEqual(1);
      expect(metrics.dataSize).toBeGreaterThanOrEqual(0);
      expect(metrics.fragmentationLevel).toBeGreaterThanOrEqual(0);
      expect(metrics.fragmentationLevel).toBeLessThanOrEqual(1);
    });

    it('should identify performance bottlenecks', async () => {
      // Mock slow query scenario with large data
      mockDatabaseService.getData.mockResolvedValue({
        inboxItems: Array(10000).fill({}),
        gtdItems: Array(20000).fill({}),
        projects: Array(5000).fill({})
      });

      // Mock larger database size
      (mockDatabaseService as any).db.prepare.mockReturnValue({
        get: jest.fn().mockReturnValue({ 
          size: 200000,
          page_count: 200,
          page_size: 1024
        }),
        run: jest.fn(),
        all: jest.fn().mockReturnValue([])
      });

      const metrics = await databaseOptimizer.analyzePerformance();
      
      // Should detect high data size and potential performance issues
      expect(metrics.dataSize).toBeGreaterThan(100000);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      // Mock database error by making prepare throw
      (mockDatabaseService as any).db.prepare.mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await expect(databaseOptimizer.analyzePerformance()).rejects.toThrow('Database connection failed');
    });

    it('should handle maintenance errors and continue with other operations', async () => {
      // Mock partial failure scenario
      mockDatabaseService.getData.mockReturnValueOnce({
        inboxItems: [],
        gtdItems: [],
        projects: []
      });

      const report = await databaseOptimizer.runMaintenance();
      
      expect(report).toHaveProperty('errors');
      expect(Array.isArray(report.errors)).toBe(true);
    });
  });

  describe('Data Archiving', () => {
    it('should archive items older than threshold date', async () => {
      const oldDate = new Date('2020-01-01');
      const recentDate = new Date();
      
      mockDatabaseService.getData.mockReturnValue({
        inboxItems: [
          { createdAt: oldDate, status: 'processed' },
          { createdAt: recentDate, status: 'processed' }
        ],
        gtdItems: [
          { createdAt: oldDate, completedAt: oldDate },
          { createdAt: recentDate, completedAt: undefined }
        ],
        projects: []
      });

      const threshold = new Date('2021-01-01');
      await databaseOptimizer.archiveOldData(threshold);
      
      // Should have called update methods for archiving
      expect(mockDatabaseService.updateInboxItem).toHaveBeenCalled();
    });

    it('should not archive recent items', async () => {
      const recentDate = new Date();
      
      mockDatabaseService.getData.mockReturnValue({
        inboxItems: [{ createdAt: recentDate, status: 'processed' }],
        gtdItems: [],
        projects: []
      });

      const threshold = new Date('2020-01-01');
      await databaseOptimizer.archiveOldData(threshold);
      
      // Should not call update methods for recent items
      expect(mockDatabaseService.updateInboxItem).not.toHaveBeenCalled();
    });
  });
});
