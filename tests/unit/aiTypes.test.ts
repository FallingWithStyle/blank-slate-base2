import { AIModelConfig, AIProcessingState, ClassificationPrompt, AISession, AISessionHistory } from '@/types/ai';

describe('AI Types', () => {
  describe('AIModelConfig', () => {
    test('should create valid model config', () => {
      const config: AIModelConfig = {
        modelPath: './models/llama-model.bin',
        modelType: 'llama-hub',
        maxTokens: 150,
        temperature: 0.7,
        enabled: true
      };

      expect(config.modelPath).toBe('./models/llama-model.bin');
      expect(config.modelType).toBe('llama-hub');
      expect(config.maxTokens).toBe(150);
      expect(config.temperature).toBe(0.7);
      expect(config.enabled).toBe(true);
    });

    test('should support all model types', () => {
      const llamaConfig: AIModelConfig = {
        modelPath: './models/llama.bin',
        modelType: 'llama',
        maxTokens: 100,
        temperature: 0.5,
        enabled: true
      };

      const llamaHubConfig: AIModelConfig = {
        modelPath: 'http://localhost:8080',
        modelType: 'llama-hub',
        maxTokens: 200,
        temperature: 0.8,
        enabled: true
      };

      const localServiceConfig: AIModelConfig = {
        modelPath: 'http://localhost:3001/api/ai',
        modelType: 'local-service',
        maxTokens: 300,
        temperature: 0.6,
        enabled: false
      };

      expect(llamaConfig.modelType).toBe('llama');
      expect(llamaHubConfig.modelType).toBe('llama-hub');
      expect(localServiceConfig.modelType).toBe('local-service');
    });
  });

  describe('AIProcessingState', () => {
    test('should create initial processing state', () => {
      const state: AIProcessingState = {
        isInitialized: false,
        isProcessing: false
      };

      expect(state.isInitialized).toBe(false);
      expect(state.isProcessing).toBe(false);
      expect(state.currentModel).toBeUndefined();
      expect(state.error).toBeUndefined();
    });

    test('should support all state properties', () => {
      const state: AIProcessingState = {
        isInitialized: true,
        isProcessing: true,
        currentModel: 'llama-7b',
        error: 'Model loading failed'
      };

      expect(state.isInitialized).toBe(true);
      expect(state.isProcessing).toBe(true);
      expect(state.currentModel).toBe('llama-7b');
      expect(state.error).toBe('Model loading failed');
    });
  });

  describe('ClassificationPrompt', () => {
    test('should create valid classification prompt', () => {
      const prompt: ClassificationPrompt = {
        systemPrompt: 'You are a GTD assistant.',
        userPrompt: 'Classify this item: "Call dentist"',
        maxTokens: 150
      };

      expect(prompt.systemPrompt).toBe('You are a GTD assistant.');
      expect(prompt.userPrompt).toBe('Classify this item: "Call dentist"');
      expect(prompt.maxTokens).toBe(150);
    });
  });

  describe('AISession', () => {
    test('should create valid AI session', () => {
      const session: AISession = {
        id: 'session-123',
        startTime: new Date('2025-01-27T10:00:00Z'),
        endTime: new Date('2025-01-27T10:30:00Z'),
        itemsProcessed: 25,
        suggestionsGenerated: 25,
        averageConfidence: 0.85
      };

      expect(session.id).toBe('session-123');
      expect(session.startTime).toEqual(new Date('2025-01-27T10:00:00Z'));
      expect(session.endTime).toEqual(new Date('2025-01-27T10:30:00Z'));
      expect(session.itemsProcessed).toBe(25);
      expect(session.suggestionsGenerated).toBe(25);
      expect(session.averageConfidence).toBe(0.85);
    });

    test('should support ongoing session without end time', () => {
      const session: AISession = {
        id: 'session-456',
        startTime: new Date(),
        itemsProcessed: 10,
        suggestionsGenerated: 10,
        averageConfidence: 0.75
      };

      expect(session.endTime).toBeUndefined();
    });
  });

  describe('AISessionHistory', () => {
    test('should create valid session history', () => {
      const history: AISessionHistory = {
        sessions: [
          {
            id: 'session-1',
            startTime: new Date('2025-01-27T09:00:00Z'),
            endTime: new Date('2025-01-27T09:30:00Z'),
            itemsProcessed: 15,
            suggestionsGenerated: 15,
            averageConfidence: 0.8
          }
        ],
        totalItemsProcessed: 15,
        averageProcessingTime: 1800 // 30 minutes in seconds
      };

      expect(history.sessions).toHaveLength(1);
      expect(history.totalItemsProcessed).toBe(15);
      expect(history.averageProcessingTime).toBe(1800);
    });
  });
});
