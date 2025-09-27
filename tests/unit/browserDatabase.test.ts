import { BrowserDatabaseService } from '@/services/browserDatabase';
import { InboxItem } from '@/types';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('BrowserDatabaseService', () => {
  let dbService: BrowserDatabaseService;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    dbService = new BrowserDatabaseService({
      path: './database/lucce.db',
      autoBackup: true,
      backupInterval: 24,
    });
  });

  describe('Inbox Operations', () => {
    it('should create an inbox item', async () => {
      const itemData = {
        content: 'Test inbox item',
        source: 'text' as const,
        status: 'unprocessed' as const,
      };

      const item = await dbService.createInboxItem(itemData);

      expect(item.id).toBeDefined();
      expect(item.content).toBe(itemData.content);
      expect(item.source).toBe(itemData.source);
      expect(item.status).toBe(itemData.status);
      expect(item.createdAt).toBeInstanceOf(Date);
      expect(item.modifiedAt).toBeInstanceOf(Date);
      expect(localStorageMock.setItem).toHaveBeenCalled();
    });

    it('should retrieve inbox items', async () => {
      const mockData = {
        inboxItems: [
          {
            id: '1',
            content: 'First item',
            source: 'text',
            status: 'unprocessed',
            createdAt: new Date().toISOString(),
            modifiedAt: new Date().toISOString(),
          },
          {
            id: '2',
            content: 'Second item',
            source: 'voice',
            status: 'unprocessed',
            createdAt: new Date().toISOString(),
            modifiedAt: new Date().toISOString(),
          },
        ],
        gtdItems: [],
        projects: [],
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockData));

      const items = await dbService.getInboxItems();

      expect(items).toHaveLength(2);
      expect(items[0].content).toBe('First item');
      expect(items[1].content).toBe('Second item');
    });

    it('should update an inbox item', async () => {
      const mockData = {
        inboxItems: [
          {
            id: '1',
            content: 'Original content',
            source: 'text',
            status: 'unprocessed',
            createdAt: new Date().toISOString(),
            modifiedAt: new Date().toISOString(),
          },
        ],
        gtdItems: [],
        projects: [],
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockData));

      await dbService.updateInboxItem('1', {
        content: 'Updated content',
        status: 'processed',
      });

      expect(localStorageMock.setItem).toHaveBeenCalled();
    });

    it('should delete an inbox item', async () => {
      const mockData = {
        inboxItems: [
          {
            id: '1',
            content: 'To be deleted',
            source: 'text',
            status: 'unprocessed',
            createdAt: new Date().toISOString(),
            modifiedAt: new Date().toISOString(),
          },
        ],
        gtdItems: [],
        projects: [],
      };

      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockData));

      await dbService.deleteInboxItem('1');

      expect(localStorageMock.setItem).toHaveBeenCalled();
    });
  });

  describe('GTD Items Operations', () => {
    it('should create a GTD item', async () => {
      const gtdItemData = {
        content: 'Test GTD item',
        category: 'next-actions' as const,
        priority: 'high' as const,
      };

      const item = await dbService.createGTDItem(gtdItemData);

      expect(item.id).toBeDefined();
      expect(item.content).toBe(gtdItemData.content);
      expect(item.category).toBe(gtdItemData.category);
      expect(item.priority).toBe(gtdItemData.priority);
    });
  });

  describe('Project Operations', () => {
    it('should create a project', async () => {
      const projectData = {
        name: 'Test Project',
        description: 'A test project',
        status: 'active' as const,
      };

      const project = await dbService.createProject(projectData);

      expect(project.id).toBeDefined();
      expect(project.name).toBe(projectData.name);
      expect(project.description).toBe(projectData.description);
      expect(project.status).toBe(projectData.status);
    });
  });
});
