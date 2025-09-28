import { CloudSyncService } from '@/services/cloudSyncService';
import { SQLiteDatabaseService } from '@/services/sqliteDatabase';
import { NotionService } from '@/services/notionService';
import { GTDCategory } from '@/types';

// Mock dependencies
jest.mock('@/services/sqliteDatabase');
jest.mock('@/services/notionService');

describe('CloudSyncService', () => {
  let cloudSyncService: CloudSyncService;
  let mockDatabaseService: jest.Mocked<SQLiteDatabaseService>;
  let mockNotionService: jest.Mocked<NotionService>;

  beforeEach(() => {
    mockDatabaseService = {
      getData: jest.fn().mockResolvedValue({
        inboxItems: [],
        gtdItems: [],
        projects: []
      }),
      getGTDItemsByCategory: jest.fn().mockResolvedValue([]),
      getProjectActions: jest.fn().mockResolvedValue([]),
      updateGTDItem: jest.fn().mockResolvedValue(undefined),
      createGTDItem: jest.fn().mockResolvedValue({})
    } as any;
    
    mockNotionService = {
      config: {
        apiKey: 'test-api-key',
        databaseId: 'test-db-id',
        workspaceId: 'test-workspace-id'
      },
      createNotionItem: jest.fn().mockResolvedValue({}),
      getNotionItems: jest.fn().mockResolvedValue([]),
      syncItem: jest.fn().mockResolvedValue('notion-id'),
      syncProject: jest.fn().mockResolvedValue('notion-id'),
      mapFromNotion: jest.fn().mockResolvedValue({}),
      detectNotionConflicts: jest.fn().mockResolvedValue([]),
      resolveNotionConflict: jest.fn().mockResolvedValue(undefined),
      mergeChanges: jest.fn().mockResolvedValue({})
    } as any;
    
    cloudSyncService = new CloudSyncService(mockDatabaseService, mockNotionService);
  });

  describe('Sync Operations', () => {
    it('should sync data to cloud successfully', async () => {
      // Mock database data
      const mockData = {
        inboxItems: [
          { id: '1', content: 'Test item', status: 'processed' },
          { id: '2', content: 'Another item', status: 'unprocessed' }
        ],
        gtdItems: [
          { id: '3', content: 'Next action', category: 'next-actions' as GTDCategory },
          { id: '4', content: 'Waiting item', category: 'waiting-for' as GTDCategory }
        ],
        projects: [
          { id: '5', name: 'Test Project', status: 'active' as const }
        ]
      };

      mockDatabaseService.getData.mockResolvedValue(mockData);
      mockNotionService.syncItem.mockResolvedValue('notion-id-1');
      mockNotionService.syncProject.mockResolvedValue('notion-id-2');

      const result = await cloudSyncService.syncToCloud();

      expect(result.success).toBe(true);
      expect(result.itemsSynced).toBeGreaterThan(0);
      expect(result.conflicts).toHaveLength(0);
      expect(result.errors).toHaveLength(0);
      expect(result.duration).toBeGreaterThan(0);
    });

    it('should sync data from cloud successfully', async () => {
      const mockNotionItems = [
        { id: 'notion-1', properties: { content: 'Cloud item 1' } },
        { id: 'notion-2', properties: { content: 'Cloud item 2' } }
      ];

      mockNotionService.getNotionItems.mockResolvedValue(mockNotionItems);
      mockNotionService.mapFromNotion.mockResolvedValue({
        id: 'local-1',
        content: 'Cloud item 1',
        category: 'next-actions' as GTDCategory,
        priority: 'medium' as const,
        createdAt: new Date(),
        modifiedAt: new Date()
      });

      const result = await cloudSyncService.syncFromCloud();

      expect(result.success).toBe(true);
      expect(result.itemsSynced).toBeGreaterThan(0);
      expect(result.conflicts).toHaveLength(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle sync errors gracefully', async () => {
      mockDatabaseService.getData.mockImplementation(() => {
        throw new Error('Database error');
      });

      const result = await cloudSyncService.syncToCloud();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Sync to cloud failed: Error: Database error');
      expect(result.itemsSynced).toBe(0);
    });

    it('should resolve conflicts when detected', async () => {
      const mockConflicts = [
        {
          id: 'conflict-1',
          type: 'gtd' as const,
          localVersion: { content: 'Local version' },
          remoteVersion: { content: 'Remote version' },
          lastModified: new Date(),
          conflictType: 'content' as const
        }
      ];

      mockDatabaseService.getData.mockReturnValue({ gtdItems: [] });
      mockNotionService.detectNotionConflicts.mockResolvedValue(mockConflicts);
      mockNotionService.resolveNotionConflict.mockResolvedValue();

      const result = await cloudSyncService.resolveConflicts(mockConflicts);

      expect(mockNotionService.resolveNotionConflict).toHaveBeenCalledWith(mockConflicts[0]);
    });

    it('should get sync status with current state', async () => {
      const mockSyncStatus = {
        lastSync: new Date(),
        status: 'synced' as const,
        itemsPending: 0,
        conflictsCount: 0,
        nextSync: new Date(Date.now() + 3600000)
      };

      // Mock the sync status calculation
      mockDatabaseService.getData.mockReturnValue({
        inboxItems: [],
        gtdItems: [],
        projects: []
      });

      const status = await cloudSyncService.getSyncStatus();

      expect(status).toHaveProperty('lastSync');
      expect(status).toHaveProperty('status');
      expect(status).toHaveProperty('itemsPending');
      expect(status).toHaveProperty('conflictsCount');
      expect(status).toHaveProperty('nextSync');
    });
  });

  describe('Conflict Resolution', () => {
    it('should detect conflicts between local and remote data', async () => {
      const mockConflicts = [
        {
          id: 'conflict-1',
          type: 'gtd' as const,
          localVersion: { content: 'Local', modifiedAt: new Date('2023-01-01') },
          remoteVersion: { content: 'Remote', modifiedAt: new Date('2023-01-02') },
          lastModified: new Date('2023-01-02'),
          conflictType: 'content' as const
        }
      ];

      mockNotionService.detectNotionConflicts.mockResolvedValue(mockConflicts);

      const conflicts = await cloudSyncService.detectConflicts();

      expect(conflicts).toHaveLength(1);
      expect(conflicts[0].id).toBe('conflict-1');
      expect(conflicts[0].conflictType).toBe('content');
    });

    it('should resolve individual conflicts with user choice', async () => {
      const mockConflict = {
        id: 'conflict-1',
        type: 'gtd' as const,
        localVersion: { content: 'Local' },
        remoteVersion: { content: 'Remote' },
        lastModified: new Date(),
        conflictType: 'content' as const
      };

      const resolution = {
        choice: 'local' as const,
        reason: 'User preference'
      };

      await cloudSyncService.resolveConflict(mockConflict, resolution);

      expect(mockNotionService.resolveNotionConflict).toHaveBeenCalledWith(mockConflict);
    });

    it('should merge changes when both versions have valid updates', async () => {
      const localData = { content: 'Local content', tags: ['local-tag'] };
      const remoteData = { content: 'Remote content', priority: 'high' };

      mockNotionService.mergeChanges.mockResolvedValue({
        content: 'Merged content',
        tags: ['local-tag'],
        priority: 'high'
      });

      const merged = await cloudSyncService.mergeChanges(localData, remoteData);

      expect(merged).toHaveProperty('content');
      expect(merged).toHaveProperty('tags');
      expect(merged).toHaveProperty('priority');
    });
  });

  describe('Selective Sync', () => {
    it('should sync specific category only', async () => {
      const category: GTDCategory = 'next-actions';
      
      mockDatabaseService.getGTDItemsByCategory.mockResolvedValue([
        { id: '1', content: 'Action 1', category },
        { id: '2', content: 'Action 2', category }
      ]);
      mockNotionService.syncItem.mockResolvedValue('notion-id');

      await cloudSyncService.syncCategory(category);

      expect(mockDatabaseService.getGTDItemsByCategory).toHaveBeenCalledWith(category);
      expect(mockNotionService.syncItem).toHaveBeenCalledTimes(2);
    });

    it('should sync specific project only', async () => {
      const projectId = 'project-1';
      
      mockDatabaseService.getProjectActions.mockResolvedValue([
        { id: '1', content: 'Project action 1', projectId },
        { id: '2', content: 'Project action 2', projectId }
      ]);
      mockNotionService.syncItem.mockResolvedValue('notion-id');

      await cloudSyncService.syncProject(projectId);

      expect(mockDatabaseService.getProjectActions).toHaveBeenCalledWith(projectId);
      expect(mockNotionService.syncItem).toHaveBeenCalledTimes(2);
    });

    it('should sync items within date range', async () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-01-31');
      
      mockDatabaseService.getData.mockReturnValue({
        gtdItems: [
          { id: '1', content: 'Item 1', createdAt: new Date('2023-01-15') },
          { id: '2', content: 'Item 2', createdAt: new Date('2023-02-15') }
        ]
      });
      mockNotionService.syncItem.mockResolvedValue('notion-id');

      await cloudSyncService.syncDateRange(startDate, endDate);

      // Should only sync items within the date range
      expect(mockNotionService.syncItem).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle Notion API errors', async () => {
      // Mock database to return some data
      mockDatabaseService.getData.mockResolvedValue({
        inboxItems: [],
        gtdItems: [{ id: '1', content: 'Test item', category: 'next-actions' }],
        projects: []
      });
      
      mockNotionService.syncItem.mockRejectedValue(new Error('Notion API error'));

      const result = await cloudSyncService.syncToCloud();

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(error => error.includes('Notion API error'))).toBe(true);
    });

    it('should handle network connectivity issues', async () => {
      mockNotionService.getNotionItems.mockRejectedValue(new Error('Network error'));

      const result = await cloudSyncService.syncFromCloud();

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Sync from cloud failed: Error: Network error');
    });

    it('should retry failed sync operations', async () => {
      let attemptCount = 0;
      mockNotionService.syncItem.mockImplementation(() => {
        attemptCount++;
        if (attemptCount < 3) {
          throw new Error('Temporary error');
        }
        return Promise.resolve('notion-id');
      });

      mockDatabaseService.getData.mockReturnValue({
        gtdItems: [{ id: '1', content: 'Test', category: 'next-actions' as GTDCategory }]
      });

      const result = await cloudSyncService.syncToCloud();

      expect(attemptCount).toBe(3);
      expect(result.success).toBe(true);
    });
  });

  describe('Sync Status Tracking', () => {
    it('should track sync progress and status', async () => {
      const status = await cloudSyncService.getSyncStatus();

      expect(status.status).toMatch(/^(synced|pending|conflict|error)$/);
      expect(typeof status.itemsPending).toBe('number');
      expect(typeof status.conflictsCount).toBe('number');
      expect(status.lastSync).toBeInstanceOf(Date);
      expect(status.nextSync).toBeInstanceOf(Date);
    });

    it('should calculate pending items count correctly', async () => {
      mockDatabaseService.getData.mockReturnValue({
        inboxItems: [
          { status: 'unprocessed' },
          { status: 'processed' }
        ],
        gtdItems: [
          { syncStatus: 'pending' },
          { syncStatus: 'synced' }
        ]
      });

      const status = await cloudSyncService.getSyncStatus();

      expect(status.itemsPending).toBeGreaterThan(0);
    });
  });
});
