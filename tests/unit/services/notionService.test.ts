import { NotionService } from '@/services/notionService';
import { GTDItem, Project, GTDCategory } from '@/types';

// Mock fetch for API calls
global.fetch = jest.fn();

describe('NotionService', () => {
  let notionService: NotionService;
  const mockConfig = {
    apiKey: 'test-api-key',
    databaseId: 'test-database-id',
    workspaceId: 'test-workspace-id',
    gtdDatabaseId: 'test-gtd-database-id',
    projectsDatabaseId: 'test-projects-database-id'
  };

  beforeEach(() => {
    notionService = new NotionService(mockConfig);
    (fetch as jest.Mock).mockClear();
  });

  describe('Database Operations', () => {
    it('should create Notion database with proper schema', async () => {
      const mockSchema = {
        name: 'GTD Database',
        properties: {
          content: { type: 'title' as const, title: 'Content' },
          category: { 
            type: 'select' as const, 
            select: { 
              options: [
                { name: 'next-actions', color: 'blue' },
                { name: 'waiting-for', color: 'yellow' }
              ] 
            } 
          }
        }
      };

      const mockResponse = {
        ok: true,
        json: () => Promise.resolve({ id: 'database-123' })
      };

      (fetch as jest.Mock).mockResolvedValue(mockResponse);

      const databaseId = await notionService.createDatabase(mockSchema);

      expect(databaseId).toBe('database-123');
      expect(fetch).toHaveBeenCalledWith(
        'https://api.notion.com/v1/databases',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': `Bearer ${mockConfig.apiKey}`,
            'Content-Type': 'application/json'
          })
        })
      );
    });

    it('should sync GTD item to Notion', async () => {
      const mockItem: GTDItem = {
        id: 'item-1',
        content: 'Test action',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date()
      };

      const mockResponse = {
        ok: true,
        json: () => Promise.resolve({ id: 'notion-page-123' })
      };

      (fetch as jest.Mock).mockResolvedValue(mockResponse);

      const notionId = await notionService.syncItem(mockItem);

      expect(notionId).toBe('notion-page-123');
      expect(fetch).toHaveBeenCalledWith(
        'https://api.notion.com/v1/pages',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('Test action')
        })
      );
    });

    it('should sync project to Notion', async () => {
      const mockProject: Project = {
        id: 'project-1',
        name: 'Test Project',
        description: 'Project description',
        status: 'active',
        createdAt: new Date(),
        modifiedAt: new Date()
      };

      const mockResponse = {
        ok: true,
        json: () => Promise.resolve({ id: 'notion-project-123' })
      };

      (fetch as jest.Mock).mockResolvedValue(mockResponse);

      const notionId = await notionService.syncProject(mockProject);

      expect(notionId).toBe('notion-project-123');
    });

    it('should get items from Notion database', async () => {
      const mockItems = [
        {
          id: 'notion-1',
          properties: {
            content: { title: [{ text: { content: 'Item 1' } }] },
            category: { select: { name: 'next-actions' } }
          },
          last_edited_time: '2023-01-01T00:00:00Z',
          created_time: '2023-01-01T00:00:00Z'
        }
      ];

      const mockResponse = {
        ok: true,
        json: () => Promise.resolve({ results: mockItems })
      };

      (fetch as jest.Mock).mockResolvedValue(mockResponse);

      const items = await notionService.getNotionItems('database-123');

      expect(items).toHaveLength(1);
      expect(items[0].id).toBe('notion-1');
    });
  });

  describe('Data Mapping', () => {
    it('should map GTD item to Notion format', async () => {
      const mockItem: GTDItem = {
        id: 'item-1',
        content: 'Test action',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date(),
        tags: ['work', 'urgent']
      };

      const notionItem = await notionService.mapToNotion(mockItem);

      expect(notionItem).toHaveProperty('properties');
      expect(notionItem.properties).toHaveProperty('content');
      expect(notionItem.properties).toHaveProperty('category');
      expect(notionItem.properties).toHaveProperty('priority');
    });

    it('should map Notion item to GTD format', async () => {
      const mockNotionItem = {
        id: 'notion-1',
        properties: {
          content: { title: [{ text: { content: 'Test action' } }] },
          category: { select: { name: 'next-actions' } },
          priority: { select: { name: 'high' } }
        },
        last_edited_time: '2023-01-01T00:00:00Z',
        created_time: '2023-01-01T00:00:00Z'
      };

      const gtdItem = await notionService.mapFromNotion(mockNotionItem);

      expect(gtdItem).toHaveProperty('content', 'Test action');
      expect(gtdItem).toHaveProperty('category', 'next-actions');
      expect(gtdItem).toHaveProperty('priority', 'high');
      expect(gtdItem).toHaveProperty('createdAt');
      expect(gtdItem).toHaveProperty('modifiedAt');
    });

    it('should sync metadata between local and Notion items', async () => {
      const localItem: GTDItem = {
        id: 'local-1',
        content: 'Local content',
        category: 'next-actions',
        priority: 'medium',
        createdAt: new Date(),
        modifiedAt: new Date()
      };

      const notionItem = {
        id: 'notion-1',
        properties: {
          content: { title: [{ text: { content: 'Notion content' } }] },
          category: { select: { name: 'waiting-for' } }
        },
        last_edited_time: '2023-01-02T00:00:00Z'
      };

      await notionService.syncMetadata(localItem, notionItem);

      // Should update local item with Notion metadata
      expect(localItem.modifiedAt).toBeInstanceOf(Date);
    });
  });

  describe('Conflict Resolution', () => {
    it('should detect conflicts between local and Notion data', async () => {
      const mockConflicts = [
        {
          id: 'conflict-1',
          type: 'gtd' as const,
          localVersion: { content: 'Local version', modifiedAt: new Date('2023-01-01') },
          remoteVersion: { content: 'Remote version', modifiedAt: new Date('2023-01-02') },
          lastModified: new Date('2023-01-02'),
          conflictType: 'content' as const
        }
      ];

      const conflicts = await notionService.detectNotionConflicts();

      expect(Array.isArray(conflicts)).toBe(true);
    });

    it('should resolve Notion conflicts', async () => {
      const mockConflict = {
        id: 'conflict-1',
        type: 'gtd' as const,
        localVersion: { content: 'Local' },
        remoteVersion: { content: 'Remote' },
        lastModified: new Date(),
        conflictType: 'content' as const
      };

      const mockResponse = {
        ok: true,
        json: () => Promise.resolve({ success: true })
      };

      (fetch as jest.Mock).mockResolvedValue(mockResponse);

      await notionService.resolveNotionConflict(mockConflict);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('notion.com'),
        expect.objectContaining({
          method: 'PATCH'
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      const mockResponse = {
        ok: false,
        status: 401,
        json: () => Promise.resolve({ message: 'Unauthorized' })
      };

      (fetch as jest.Mock).mockResolvedValue(mockResponse);

      const validSchema = {
        name: 'Test Database',
        properties: {
          content: { type: 'title' as const, title: 'Content' }
        }
      };

      await expect(notionService.createDatabase(validSchema)).rejects.toThrow('Unauthorized');
    });

    it('should handle network errors', async () => {
      (fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

      const validItem: GTDItem = {
        id: '1',
        content: 'Test item',
        category: 'next-actions',
        priority: 'medium',
        createdAt: new Date(),
        modifiedAt: new Date()
      };

      await expect(notionService.syncItem(validItem)).rejects.toThrow('Network error');
    });

    it('should retry failed requests', async () => {
      let attemptCount = 0;
      (fetch as jest.Mock).mockImplementation(() => {
        attemptCount++;
        if (attemptCount < 3) {
          return Promise.reject(new Error('Temporary error'));
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ id: 'success' })
        });
      });

      const validItem: GTDItem = {
        id: '1',
        content: 'Test item',
        category: 'next-actions',
        priority: 'medium',
        createdAt: new Date(),
        modifiedAt: new Date()
      };

      const result = await notionService.syncItem(validItem);

      expect(attemptCount).toBe(3);
      expect(result).toBe('success');
    });
  });

  describe('Data Validation', () => {
    it('should validate Notion database schema', async () => {
      const invalidSchema = {
        name: '',
        properties: {}
      };

      await expect(notionService.createDatabase(invalidSchema)).rejects.toThrow();
    });

    it('should validate GTD item before syncing', async () => {
      const invalidItem = {
        id: '',
        content: '',
        category: 'invalid-category'
      } as any;

      await expect(notionService.syncItem(invalidItem)).rejects.toThrow();
    });
  });
});
