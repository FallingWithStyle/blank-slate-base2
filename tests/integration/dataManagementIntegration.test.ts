// Mock ConfigService to avoid import.meta issues
const mockConfig = {
  database: {
    path: './test-database.db',
    autoBackup: false,
    backupInterval: 24
  },
  notion: {
    apiKey: 'test-api-key',
    databaseId: 'test-database-id',
    workspaceId: 'test-workspace-id'
  },
  ai: {
    modelPath: './models/test-model.gguf',
    modelType: 'llama-hub',
    maxTokens: 200,
    temperature: 0.7,
    enabled: false
  },
  sync: {
    enabled: true,
    interval: 60,
    retryAttempts: 3,
    retryDelay: 1000
  },
  export: {
    enabled: true,
    maxFileSize: 10485760,
    supportedFormats: ['json', 'csv', 'notion']
  }
};

jest.mock('../../src/services/configService', () => ({
  ConfigService: jest.fn().mockImplementation(() => ({
    getDatabaseConfig: () => ({
      path: './test-database.db',
      enableWAL: true,
      enableForeignKeys: true,
      pragma: {
        journal_mode: 'WAL',
        synchronous: 'NORMAL',
        cache_size: -64000,
        temp_store: 'memory'
      }
    }),
    getAIConfig: () => ({
      modelPath: './test-model.gguf',
      contextLength: 4096,
      temperature: 0.7,
      topP: 0.9,
      maxTokens: 512
    }),
    getNotionConfig: () => ({
      apiKey: 'test-api-key',
      databaseId: 'test-database-id',
      workspaceId: 'test-workspace-id',
      gtdDatabaseId: 'test-gtd-database-id',
      projectsDatabaseId: 'test-projects-database-id'
    }),
    getSyncConfig: () => ({
      enabled: false,
      interval: 30000,
      autoSync: false
    }),
    updateConfig: jest.fn().mockImplementation((updates) => {
      // Update the mock config when updateConfig is called
      Object.assign(mockConfig, updates);
    }),
    validateConfig: jest.fn().mockReturnValue({
      isValid: true,
      errors: []
    }),
    getConfig: jest.fn().mockImplementation(() => ({ ...mockConfig }))
  }))
}));

import { SQLiteDatabaseService } from '../../src/services/sqliteDatabase';
import { CloudSyncService } from '../../src/services/cloudSyncService';
import { DataExportService } from '../../src/services/dataExportService';
import { DataMigrationService } from '../../src/services/dataMigrationService';
import { DatabaseOptimizer } from '../../src/services/databaseOptimizer';
import { NotionService } from '../../src/services/notionService';
import { ConfigService } from '../../src/services/configService';
import { GTDItem, Project, InboxItem } from '../../src/types';

describe('Data Management Integration Tests', () => {
  let configService: ConfigService;
  let databaseService: SQLiteDatabaseService;
  let notionService: NotionService;
  let cloudSyncService: CloudSyncService;
  let dataExportService: DataExportService;
  let dataMigrationService: DataMigrationService;
  let databaseOptimizer: DatabaseOptimizer;

  beforeEach(async () => {
    // Create test configuration
    configService = new ConfigService();
    configService.updateConfig({
      database: {
        path: ':memory:', // Use in-memory database for testing
        autoBackup: false,
        backupInterval: 24
      },
      notion: {
        apiKey: 'test-api-key',
        databaseId: 'test-database-id',
        workspaceId: 'test-workspace-id'
      },
      ai: {
        modelPath: './models/test-model.gguf',
        modelType: 'llama-hub',
        maxTokens: 200,
        temperature: 0.7,
        enabled: false // Disable AI for testing
      },
      sync: {
        enabled: true,
        interval: 60,
        retryAttempts: 3,
        retryDelay: 1000
      },
      export: {
        enabled: true,
        maxFileSize: 10485760,
        supportedFormats: ['json', 'csv', 'notion']
      }
    });

    // Initialize services
    databaseService = new SQLiteDatabaseService(configService.getDatabaseConfig());
    notionService = new NotionService(configService.getNotionConfig());
    cloudSyncService = new CloudSyncService(databaseService, notionService);
    dataExportService = new DataExportService(databaseService);
    dataMigrationService = new DataMigrationService(databaseService);
    databaseOptimizer = new DatabaseOptimizer(databaseService);

    // Clean up any existing data
    await databaseService.clearAllData();
  });

  afterEach(() => {
    // Clean up database
    databaseService.close();
  });

  describe('Database Operations', () => {
    it('should create and retrieve GTD items', async () => {
      const gtdItem: GTDItem = {
        id: 'test-gtd-1',
        content: 'Test GTD item',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date(),
        context: ['@office'],
        tags: ['urgent']
      };

      await databaseService.createGTDItem(gtdItem);
      const items = await databaseService.getGTDItems();
      
      expect(items).toHaveLength(1);
      expect(items[0].content).toBe('Test GTD item');
      expect(items[0].category).toBe('next-actions');
    });

    it('should create and retrieve projects', async () => {
      const project: Project = {
        id: 'test-project-1',
        name: 'Test Project',
        description: 'A test project',
        status: 'active',
        createdAt: new Date(),
        modifiedAt: new Date()
      };

      await databaseService.createProject(project);
      const projects = await databaseService.getProjects();
      
      expect(projects).toHaveLength(1);
      expect(projects[0].name).toBe('Test Project');
      expect(projects[0].status).toBe('active');
    });

    it('should create and retrieve inbox items', async () => {
      const inboxItem: InboxItem = {
        id: 'test-inbox-1',
        content: 'Test inbox item',
        source: 'text',
        status: 'unprocessed',
        createdAt: new Date(),
        modifiedAt: new Date()
      };

      await databaseService.createInboxItem(inboxItem);
      const items = await databaseService.getInboxItems();
      
      expect(items).toHaveLength(1);
      expect(items[0].content).toBe('Test inbox item');
      expect(items[0].status).toBe('unprocessed');
    });
  });

  describe('Database Optimization', () => {
    it('should analyze database performance', async () => {
      // Add some test data
      const gtdItem: GTDItem = {
        id: 'test-gtd-1',
        content: 'Test GTD item',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date()
      };
      await databaseService.createGTDItem(gtdItem);

      const metrics = await databaseOptimizer.analyzePerformance();
      
      expect(metrics).toHaveProperty('queryTime');
      expect(metrics).toHaveProperty('indexUsage');
      expect(metrics).toHaveProperty('dataSize');
      expect(metrics).toHaveProperty('fragmentationLevel');
      expect(metrics.queryTime).toBeGreaterThan(0);
    });

    it('should create indexes for performance', async () => {
      await expect(databaseOptimizer.createIndexes()).resolves.not.toThrow();
    });

    it('should run database maintenance', async () => {
      const report = await databaseOptimizer.runMaintenance();
      
      expect(report).toHaveProperty('operationsPerformed');
      expect(report).toHaveProperty('performanceImprovement');
      expect(report).toHaveProperty('dataSizeReduction');
      expect(report).toHaveProperty('errors');
      expect(Array.isArray(report.operationsPerformed)).toBe(true);
    });

    it('should check data integrity', async () => {
      const report = await databaseOptimizer.checkDataIntegrity();
      
      expect(report).toHaveProperty('isValid');
      expect(report).toHaveProperty('issues');
      expect(report).toHaveProperty('corruptedItems');
      expect(typeof report.isValid).toBe('boolean');
    });
  });

  describe('Data Export/Import', () => {
    beforeEach(async () => {
      // Add test data
      const gtdItem: GTDItem = {
        id: 'test-gtd-1',
        content: 'Test GTD item',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date()
      };
      await databaseService.createGTDItem(gtdItem);
    });

    it('should export data to JSON', async () => {
      const result = await dataExportService.exportToJSON({
        format: 'json',
        includeArchived: false
      });

      console.log('JSON Export Result:', result);
      expect(result.success).toBe(true);
      expect(result.itemsExported).toBeGreaterThan(0);
      expect(result.dataSize).toBeGreaterThan(0);
    });

    it('should export data to CSV', async () => {
      const result = await dataExportService.exportToCSV({
        format: 'csv',
        includeArchived: false
      });

      expect(result.success).toBe(true);
      expect(result.itemsExported).toBeGreaterThan(0);
      expect(result.dataSize).toBeGreaterThan(0);
    });

    it('should import data from JSON', async () => {
      const testData = {
        gtdItems: [{
          id: 'imported-gtd-1',
          content: 'Imported GTD item',
          category: 'next-actions',
          priority: 'medium',
          createdAt: new Date(),
          modifiedAt: new Date()
        }]
      };

      const result = await dataExportService.importFromJSON(testData);
      
      console.log('JSON Import Result:', result);
      expect(result.success).toBe(true);
      expect(result.itemsImported).toBe(1);
    });
  });

  describe('Data Migration', () => {
    it('should migrate data to SQLite', async () => {
      // Add test data to simulate localStorage data
      const gtdItem: GTDItem = {
        id: 'migration-test-1',
        content: 'Migration test item',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date()
      };
      await databaseService.createGTDItem(gtdItem);

      const result = await dataMigrationService.migrateToSQLite();
      
      expect(result.success).toBe(true);
      expect(result.itemsMigrated).toBeGreaterThan(0);
      expect(result.backupCreated).toBe(true);
    });

    it('should validate migration data', async () => {
      const result = await dataMigrationService.validateMigrationData();
      
      expect(result).toHaveProperty('isValid');
      expect(result).toHaveProperty('errors');
      expect(result).toHaveProperty('warnings');
      expect(typeof result.isValid).toBe('boolean');
    });
  });

  describe('Cloud Sync', () => {
    it('should get sync status', async () => {
      const status = await cloudSyncService.getSyncStatus();
      
      expect(status).toHaveProperty('lastSync');
      expect(status).toHaveProperty('status');
      expect(status).toHaveProperty('itemsPending');
      expect(status).toHaveProperty('conflictsCount');
      expect(status).toHaveProperty('nextSync');
      expect(['synced', 'pending', 'conflict', 'error']).toContain(status.status);
    });

    it('should detect conflicts', async () => {
      const conflicts = await cloudSyncService.detectConflicts();
      
      expect(Array.isArray(conflicts)).toBe(true);
    });
  });

  describe('Configuration Management', () => {
    it('should validate configuration', () => {
      const validation = configService.validateConfig();
      
      expect(validation).toHaveProperty('isValid');
      expect(validation).toHaveProperty('errors');
      expect(typeof validation.isValid).toBe('boolean');
    });

    it('should update configuration', () => {
      const newConfig = {
        sync: {
          enabled: false,
          interval: 120,
          retryAttempts: 5,
          retryDelay: 2000
        }
      };

      configService.updateConfig(newConfig);
      const updatedConfig = configService.getConfig();
      
      expect(updatedConfig.sync.enabled).toBe(false);
      expect(updatedConfig.sync.interval).toBe(120);
    });
  });

  describe('End-to-End Workflow', () => {
    it('should complete full data management workflow', async () => {
      // 1. Create test data
      const gtdItem: GTDItem = {
        id: 'e2e-test-1',
        content: 'E2E test item',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date()
      };
      await databaseService.createGTDItem(gtdItem);

      // 2. Optimize database
      await databaseOptimizer.optimizeSchema();
      const metrics = await databaseOptimizer.analyzePerformance();
      expect(metrics.queryTime).toBeGreaterThan(0);

      // 3. Export data
      const exportResult = await dataExportService.exportToJSON({
        format: 'json',
        includeArchived: false
      });
      expect(exportResult.success).toBe(true);

      // 4. Check sync status
      const syncStatus = await cloudSyncService.getSyncStatus();
      expect(syncStatus).toBeDefined();

      // 5. Run maintenance
      const maintenanceReport = await databaseOptimizer.runMaintenance();
      expect(maintenanceReport.operationsPerformed.length).toBeGreaterThan(0);

      // 6. Check integrity
      const integrityReport = await databaseOptimizer.checkDataIntegrity();
      expect(integrityReport.isValid).toBe(true);
    });
  });
});
