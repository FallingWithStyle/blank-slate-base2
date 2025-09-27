import { BrowserDatabaseService } from '@/services/browserDatabase';
import { InboxItem, AISuggestions, GTDCategory } from '@/types';
import { AISession, AISessionHistory } from '@/types/ai';

// Mock localStorage
const localStorageMock = (() => {
  let store: { [key: string]: string } = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('BrowserDatabaseService AI Operations', () => {
  let databaseService: BrowserDatabaseService;
  const mockConfig = {
    path: 'test-db',
    autoBackup: false,
    backupInterval: 24
  };

  beforeEach(() => {
    localStorageMock.clear();
    databaseService = new BrowserDatabaseService(mockConfig);
  });

  describe('getUnprocessedInboxItems', () => {
    test('should return only unprocessed items without AI suggestions', async () => {
      // Create test data
      const processedItem = await databaseService.createInboxItem({
        content: 'Processed item',
        source: 'text',
        status: 'processed',
        aiSuggestions: {
          isActionable: true,
          confidence: 0.9,
          suggestedCategory: 'next-actions' as GTDCategory
        }
      });

      const unprocessedItem = await databaseService.createInboxItem({
        content: 'Unprocessed item',
        source: 'text',
        status: 'unprocessed'
      });

      const unprocessedWithAI = await databaseService.createInboxItem({
        content: 'Unprocessed with AI',
        source: 'text',
        status: 'unprocessed',
        aiSuggestions: {
          isActionable: false,
          confidence: 0.5,
          suggestedCategory: 'reference' as GTDCategory
        }
      });

      const result = await databaseService.getUnprocessedInboxItems();

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(unprocessedItem.id);
      expect(result[0].content).toBe('Unprocessed item');
    });

    test('should return empty array when no unprocessed items', async () => {
      const result = await databaseService.getUnprocessedInboxItems();
      expect(result).toHaveLength(0);
    });
  });

  describe('updateInboxItemWithAI', () => {
    test('should update item with AI suggestions and mark as processed', async () => {
      const item = await databaseService.createInboxItem({
        content: 'Test item',
        source: 'text',
        status: 'unprocessed'
      });

      const suggestions: AISuggestions = {
        isActionable: true,
        confidence: 0.9,
        suggestedCategory: 'next-actions' as GTDCategory,
        suggestedNextAction: 'Call the dentist',
        reasoning: 'Clear action item'
      };

      await databaseService.updateInboxItemWithAI(item.id, suggestions);

      const updatedItem = await databaseService.getInboxItems();
      expect(updatedItem).toHaveLength(0); // Should be processed now

      // Check the item was updated correctly
      const allItems = databaseService['getData']().inboxItems;
      const updated = allItems.find((i: InboxItem) => i.id === item.id);
      expect(updated?.aiSuggestions).toEqual(suggestions);
      expect(updated?.status).toBe('processed');
    });

    test('should throw error if item not found', async () => {
      const suggestions: AISuggestions = {
        isActionable: true,
        confidence: 0.9,
        suggestedCategory: 'next-actions' as GTDCategory
      };

      await expect(
        databaseService.updateInboxItemWithAI('non-existent-id', suggestions)
      ).rejects.toThrow('Item not found');
    });
  });

  describe('batchUpdateWithAI', () => {
    test('should update multiple items with AI suggestions', async () => {
      const item1 = await databaseService.createInboxItem({
        content: 'Item 1',
        source: 'text',
        status: 'unprocessed'
      });

      const item2 = await databaseService.createInboxItem({
        content: 'Item 2',
        source: 'text',
        status: 'unprocessed'
      });

      const updates = [
        {
          id: item1.id,
          suggestions: {
            isActionable: true,
            confidence: 0.9,
            suggestedCategory: 'next-actions' as GTDCategory,
            suggestedNextAction: 'Process item 1'
          } as AISuggestions
        },
        {
          id: item2.id,
          suggestions: {
            isActionable: false,
            confidence: 0.3,
            suggestedCategory: 'reference' as GTDCategory
          } as AISuggestions
        }
      ];

      await databaseService.batchUpdateWithAI(updates);

      const allItems = databaseService['getData']().inboxItems;
      const updated1 = allItems.find((i: InboxItem) => i.id === item1.id);
      const updated2 = allItems.find((i: InboxItem) => i.id === item2.id);

      expect(updated1?.aiSuggestions).toEqual(updates[0].suggestions);
      expect(updated1?.status).toBe('processed');
      expect(updated2?.aiSuggestions).toEqual(updates[1].suggestions);
      expect(updated2?.status).toBe('processed');
    });

    test('should handle partial failures gracefully', async () => {
      const item1 = await databaseService.createInboxItem({
        content: 'Item 1',
        source: 'text',
        status: 'unprocessed'
      });

      const updates = [
        {
          id: item1.id,
          suggestions: {
            isActionable: true,
            confidence: 0.9,
            suggestedCategory: 'next-actions' as GTDCategory
          } as AISuggestions
        },
        {
          id: 'non-existent-id',
          suggestions: {
            isActionable: false,
            confidence: 0.5,
            suggestedCategory: 'reference' as GTDCategory
          } as AISuggestions
        }
      ];

      // Should not throw error, just skip non-existent items
      await expect(databaseService.batchUpdateWithAI(updates)).resolves.not.toThrow();

      const allItems = databaseService['getData']().inboxItems;
      const updated1 = allItems.find((i: InboxItem) => i.id === item1.id);
      expect(updated1?.aiSuggestions).toEqual(updates[0].suggestions);
    });
  });

  describe('getAISessionHistory', () => {
    test('should return empty history when no sessions exist', async () => {
      const history = await databaseService.getAISessionHistory();
      
      expect(history.sessions).toHaveLength(0);
      expect(history.totalItemsProcessed).toBe(0);
      expect(history.averageProcessingTime).toBe(0);
    });

    test('should return existing session history', async () => {
      const session1: AISession = {
        id: 'session-1',
        startTime: new Date('2025-01-27T10:00:00Z'),
        endTime: new Date('2025-01-27T10:30:00Z'),
        itemsProcessed: 10,
        suggestionsGenerated: 10,
        averageConfidence: 0.8
      };

      const session2: AISession = {
        id: 'session-2',
        startTime: new Date('2025-01-27T11:00:00Z'),
        endTime: new Date('2025-01-27T11:15:00Z'),
        itemsProcessed: 5,
        suggestionsGenerated: 5,
        averageConfidence: 0.9
      };

      await databaseService.saveAISession(session1);
      await databaseService.saveAISession(session2);

      const history = await databaseService.getAISessionHistory();
      
      expect(history.sessions).toHaveLength(2);
      expect(history.totalItemsProcessed).toBe(15);
      expect(history.averageProcessingTime).toBe(1350); // Average of 30 and 15 minutes (1800 + 900) / 2
    });
  });

  describe('saveAISession', () => {
    test('should save AI session and update history', async () => {
      const session: AISession = {
        id: 'session-123',
        startTime: new Date('2025-01-27T10:00:00Z'),
        endTime: new Date('2025-01-27T10:30:00Z'),
        itemsProcessed: 25,
        suggestionsGenerated: 25,
        averageConfidence: 0.85
      };

      await databaseService.saveAISession(session);

      const history = await databaseService.getAISessionHistory();
      expect(history.sessions).toHaveLength(1);
      expect(history.sessions[0]).toEqual(session);
      expect(history.totalItemsProcessed).toBe(25);
    });

    test('should handle ongoing session without end time', async () => {
      const session: AISession = {
        id: 'session-ongoing',
        startTime: new Date(),
        itemsProcessed: 5,
        suggestionsGenerated: 5,
        averageConfidence: 0.75
      };

      await databaseService.saveAISession(session);

      const history = await databaseService.getAISessionHistory();
      expect(history.sessions).toHaveLength(1);
      expect(history.sessions[0].endTime).toBeUndefined();
    });

    test('should calculate average processing time correctly', async () => {
      const session1: AISession = {
        id: 'session-1',
        startTime: new Date('2025-01-27T10:00:00Z'),
        endTime: new Date('2025-01-27T10:30:00Z'), // 30 minutes
        itemsProcessed: 10,
        suggestionsGenerated: 10,
        averageConfidence: 0.8
      };

      const session2: AISession = {
        id: 'session-2',
        startTime: new Date('2025-01-27T11:00:00Z'),
        endTime: new Date('2025-01-27T11:15:00Z'), // 15 minutes
        itemsProcessed: 5,
        suggestionsGenerated: 5,
        averageConfidence: 0.9
      };

      await databaseService.saveAISession(session1);
      await databaseService.saveAISession(session2);

      const history = await databaseService.getAISessionHistory();
      expect(history.averageProcessingTime).toBe(1350); // (1800 + 900) / 2 = 1350 seconds
    });
  });
});
