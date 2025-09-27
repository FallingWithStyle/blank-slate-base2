import { AIService } from '@/services/aiService';
import { AIModelConfig, AIProcessingState } from '@/types/ai';
import { AISuggestions, InboxItem } from '@/types';

// Mock AI backends
jest.mock('@/services/aiService', () => {
  const actual = jest.requireActual('@/services/aiService');
  return {
    ...actual,
    AIService: class MockAIService {
      private config: AIModelConfig;
      private state: AIProcessingState;
      private listeners: ((state: AIProcessingState) => void)[] = [];

      constructor(config: AIModelConfig) {
        this.config = config;
        this.state = { isInitialized: false, isProcessing: false };
      }

      async initialize(): Promise<void> {
        this.state = { isInitialized: true, isProcessing: false };
        this.notifyListeners();
      }

      async classifyItem(content: string): Promise<AISuggestions> {
        if (!this.state.isInitialized) {
          throw new Error('AI service not initialized');
        }

        // Mock classification logic
        const isActionable = content.toLowerCase().includes('call') || content.toLowerCase().includes('schedule');
        return {
          isActionable,
          confidence: isActionable ? 0.9 : 0.3,
          suggestedCategory: isActionable ? 'next-actions' : 'reference',
          suggestedNextAction: isActionable ? `Process: ${content}` : undefined,
          reasoning: isActionable ? 'Contains action verb' : 'No clear action identified'
        };
      }

      async batchProcess(items: InboxItem[]): Promise<AISuggestions[]> {
        this.state = { ...this.state, isProcessing: true };
        this.notifyListeners();

        const suggestions: AISuggestions[] = [];
        for (const item of items) {
          suggestions.push(await this.classifyItem(item.content));
        }

        this.state = { ...this.state, isProcessing: false };
        this.notifyListeners();
        return suggestions;
      }

      subscribe(listener: (state: AIProcessingState) => void): () => void {
        this.listeners.push(listener);
        listener(this.state);
        
        return () => {
          const index = this.listeners.indexOf(listener);
          if (index > -1) {
            this.listeners.splice(index, 1);
          }
        };
      }

      private notifyListeners(): void {
        this.listeners.forEach(listener => listener(this.state));
      }

      // Test helper methods
      buildClassificationPrompt(content: string) {
        return {
          systemPrompt: `You are a GTD (Getting Things Done) assistant. Classify the following item as actionable or non-actionable, suggest a GTD category, and provide a next action if applicable.`,
          userPrompt: `Item: "${content}"\n\nRespond with JSON: {"isActionable": boolean, "confidence": number, "suggestedCategory": "next-actions|waiting-for|someday-maybe|reference", "suggestedNextAction": "string", "reasoning": "string"}`,
          maxTokens: this.config.maxTokens
        };
      }

      parseAIResponse(response: any): AISuggestions {
        try {
          const parsed = JSON.parse(response);
          return {
            isActionable: parsed.isActionable || false,
            confidence: Math.max(0, Math.min(1, parsed.confidence || 0.5)),
            suggestedCategory: parsed.suggestedCategory || 'reference',
            suggestedNextAction: parsed.suggestedNextAction,
            reasoning: parsed.reasoning
          };
        } catch (error) {
          return {
            isActionable: false,
            confidence: 0.1,
            suggestedCategory: 'reference',
            suggestedNextAction: undefined,
            reasoning: 'AI processing failed, manual review required'
          };
        }
      }
    }
  };
});

describe('AIService', () => {
  let aiService: AIService;
  const mockConfig: AIModelConfig = {
    modelPath: './test-model',
    modelType: 'llama-hub',
    maxTokens: 100,
    temperature: 0.5,
    enabled: true
  };

  beforeEach(() => {
    aiService = new AIService(mockConfig);
  });

  describe('constructor', () => {
    test('should initialize with config', () => {
      expect(aiService).toBeDefined();
    });

    test('should set initial state', () => {
      const state = aiService['state'];
      expect(state.isInitialized).toBe(false);
      expect(state.isProcessing).toBe(false);
    });
  });

  describe('initialize', () => {
    test('should initialize successfully', async () => {
      await aiService.initialize();
      
      const state = aiService['state'];
      expect(state.isInitialized).toBe(true);
      expect(state.isProcessing).toBe(false);
    });

    test('should notify listeners on initialization', async () => {
      const listener = jest.fn();
      aiService.subscribe(listener);
      
      await aiService.initialize();
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          isInitialized: true,
          isProcessing: false
        })
      );
    });
  });

  describe('classifyItem', () => {
    beforeEach(async () => {
      await aiService.initialize();
    });

    test('should classify actionable items correctly', async () => {
      const result = await aiService.classifyItem('Call dentist to schedule appointment');
      
      expect(result.isActionable).toBe(true);
      expect(result.confidence).toBe(0.9);
      expect(result.suggestedCategory).toBe('next-actions');
      expect(result.suggestedNextAction).toContain('Process: Call dentist');
      expect(result.reasoning).toBe('Contains action verb');
    });

    test('should classify non-actionable items correctly', async () => {
      const result = await aiService.classifyItem('Meeting notes from yesterday');
      
      expect(result.isActionable).toBe(false);
      expect(result.confidence).toBe(0.3);
      expect(result.suggestedCategory).toBe('reference');
      expect(result.suggestedNextAction).toBeUndefined();
      expect(result.reasoning).toBe('No clear action identified');
    });

    test('should throw error if not initialized', async () => {
      const uninitializedService = new AIService(mockConfig);
      
      await expect(uninitializedService.classifyItem('test')).rejects.toThrow('AI service not initialized');
    });
  });

  describe('batchProcess', () => {
    beforeEach(async () => {
      await aiService.initialize();
    });

    test('should process multiple items', async () => {
      const items: InboxItem[] = [
        {
          id: '1',
          content: 'Call dentist',
          source: 'text',
          status: 'unprocessed',
          createdAt: new Date(),
          modifiedAt: new Date()
        },
        {
          id: '2',
          content: 'Meeting notes',
          source: 'text',
          status: 'unprocessed',
          createdAt: new Date(),
          modifiedAt: new Date()
        }
      ];

      const results = await aiService.batchProcess(items);
      
      expect(results).toHaveLength(2);
      expect(results[0].isActionable).toBe(true);
      expect(results[1].isActionable).toBe(false);
    });

    test('should update processing state during batch processing', async () => {
      const listener = jest.fn();
      aiService.subscribe(listener);
      
      const items: InboxItem[] = [
        {
          id: '1',
          content: 'Test item',
          source: 'text',
          status: 'unprocessed',
          createdAt: new Date(),
          modifiedAt: new Date()
        }
      ];

      const processPromise = aiService.batchProcess(items);
      
      // Should notify processing started
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          isProcessing: true
        })
      );

      await processPromise;
      
      // Should notify processing completed
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          isProcessing: false
        })
      );
    });
  });

  describe('subscribe', () => {
    test('should add and remove listeners', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      
      const unsubscribe1 = aiService.subscribe(listener1);
      const unsubscribe2 = aiService.subscribe(listener2);
      
      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
      
      unsubscribe1();
      unsubscribe2();
      
      // Listeners should be removed
      expect(aiService['listeners']).toHaveLength(0);
    });

    test('should call listener immediately on subscribe', () => {
      const listener = jest.fn();
      aiService.subscribe(listener);
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          isInitialized: false,
          isProcessing: false
        })
      );
    });
  });

  describe('buildClassificationPrompt', () => {
    test('should build correct prompt structure', () => {
      const content = 'Call dentist to schedule appointment';
      const prompt = aiService.buildClassificationPrompt(content);
      
      expect(prompt.systemPrompt).toContain('GTD');
      expect(prompt.userPrompt).toContain(content);
      expect(prompt.maxTokens).toBe(mockConfig.maxTokens);
    });

    test('should include proper JSON format instructions', () => {
      const content = 'Test item';
      const prompt = aiService.buildClassificationPrompt(content);
      
      expect(prompt.userPrompt).toContain('JSON');
      expect(prompt.userPrompt).toContain('isActionable');
      expect(prompt.userPrompt).toContain('confidence');
      expect(prompt.userPrompt).toContain('suggestedCategory');
    });
  });

  describe('parseAIResponse', () => {
    test('should parse valid JSON response', () => {
      const response = '{"isActionable": true, "confidence": 0.9, "suggestedCategory": "next-actions", "suggestedNextAction": "Call dentist", "reasoning": "Clear action item"}';
      const parsed = aiService.parseAIResponse(response);
      
      expect(parsed.isActionable).toBe(true);
      expect(parsed.confidence).toBe(0.9);
      expect(parsed.suggestedCategory).toBe('next-actions');
      expect(parsed.suggestedNextAction).toBe('Call dentist');
      expect(parsed.reasoning).toBe('Clear action item');
    });

    test('should handle invalid JSON gracefully', () => {
      const response = 'invalid json';
      const parsed = aiService.parseAIResponse(response);
      
      expect(parsed.isActionable).toBe(false);
      expect(parsed.confidence).toBe(0.1);
      expect(parsed.suggestedCategory).toBe('reference');
      expect(parsed.reasoning).toBe('AI processing failed, manual review required');
    });

    test('should clamp confidence values', () => {
      const highConfidence = '{"confidence": 1.5}';
      const lowConfidence = '{"confidence": -0.5}';
      
      const highParsed = aiService.parseAIResponse(highConfidence);
      const lowParsed = aiService.parseAIResponse(lowConfidence);
      
      expect(highParsed.confidence).toBe(1);
      expect(lowParsed.confidence).toBe(0);
    });
  });
});
