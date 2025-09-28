import { AISuggestions, InboxItem } from '@/types';
import { AIModelConfig, AIProcessingState, ClassificationPrompt } from '@/types/ai';

export class AIService {
  private config: AIModelConfig;
  private state: AIProcessingState;
  private listeners: ((state: AIProcessingState) => void)[] = [];

  constructor(config: AIModelConfig) {
    this.config = config;
    this.state = { isInitialized: false, isProcessing: false };
  }

  async initialize(): Promise<void> {
    try {
      this.updateState({ isProcessing: true });
      
      // Implementation depends on chosen AI backend
      if (this.config.modelType === 'llama-hub') {
        await this.initializeLlamaHub();
      } else if (this.config.modelType === 'local-service') {
        await this.initializeLocalService();
      } else if (this.config.modelType === 'llama') {
        await this.initializeLlama();
      }
      
      this.updateState({ 
        isInitialized: true, 
        isProcessing: false,
        currentModel: this.config.modelPath 
      });
    } catch (error) {
      this.updateState({ 
        isProcessing: false, 
        error: `Failed to initialize AI: ${error}` 
      });
      throw error;
    }
  }

  async classifyItem(content: string): Promise<AISuggestions> {
    if (!this.state.isInitialized) {
      throw new Error('AI service not initialized');
    }

    // Core classification logic
    const prompt = this.buildClassificationPrompt(content);
    const response = await this.sendToAI(prompt);
    return this.parseAIResponse(response);
  }

  async batchProcess(items: InboxItem[]): Promise<AISuggestions[]> {
    this.updateState({ isProcessing: true });
    
    const suggestions: AISuggestions[] = [];
    for (let i = 0; i < items.length; i++) {
      try {
        const suggestion = await this.classifyItem(items[i].content);
        suggestions.push(suggestion);
        
        // Notify progress
        this.updateState({ 
          isProcessing: true,
          currentModel: `Processing ${i + 1}/${items.length}` 
        });
      } catch (error) {
        console.error(`Failed to process item ${i}:`, error);
        suggestions.push(this.createFallbackSuggestion(items[i].content));
      }
    }
    
    this.updateState({ isProcessing: false });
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

  private updateState(updates: Partial<AIProcessingState>): void {
    this.state = { ...this.state, ...updates };
    this.listeners.forEach(listener => listener(this.state));
  }

  buildClassificationPrompt(content: string): ClassificationPrompt {
    return {
      systemPrompt: `You are a GTD (Getting Things Done) assistant. Classify the following item as actionable or non-actionable, suggest a GTD category, and provide a next action if applicable.`,
      userPrompt: `Item: "${content}"\n\nRespond with JSON: {"isActionable": boolean, "confidence": number, "suggestedCategory": "next-actions|waiting-for|someday-maybe|reference", "suggestedNextAction": "string", "reasoning": "string"}`,
      maxTokens: this.config.maxTokens
    };
  }

  private async sendToAI(prompt: ClassificationPrompt): Promise<any> {
    // Implementation depends on chosen backend
    if (this.config.modelType === 'llama-hub') {
      return this.sendToLlamaHub(prompt);
    } else if (this.config.modelType === 'local-service') {
      return this.sendToLocalService(prompt);
    } else if (this.config.modelType === 'llama') {
      return this.sendToLlama(prompt);
    }
    throw new Error('Unsupported model type');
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
      return this.createFallbackSuggestion('Failed to parse AI response');
    }
  }

  private createFallbackSuggestion(_content: string): AISuggestions {
    return {
      isActionable: false,
      confidence: 0.1,
      suggestedCategory: 'reference',
      suggestedNextAction: undefined,
      reasoning: 'AI processing failed, manual review required'
    };
  }

  // Backend-specific implementations
  private async initializeLlamaHub(): Promise<void> {
    // llama-hub service initialization
    // For now, we'll simulate successful initialization
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  private async initializeLocalService(): Promise<void> {
    // Local AI service initialization
    // For now, we'll simulate successful initialization
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  private async initializeLlama(): Promise<void> {
    // LLaMA model initialization
    // For now, we'll simulate successful initialization
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  private async sendToLlamaHub(prompt: ClassificationPrompt): Promise<any> {
    // llama-hub HTTP client implementation
    try {
      const response = await fetch('http://localhost:3001/classify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: prompt.userPrompt.match(/Item: "(.+)"/)?.[1] || 'Unknown'
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return JSON.stringify(result);
    } catch (error) {
      // Only log error in development mode, not in production
      if (process.env.NODE_ENV === 'development') {
        console.warn('Llama server not available, using fallback response:', error);
      }
      
      // Fallback to mock response if server is not available
      return JSON.stringify({
        isActionable: prompt.userPrompt.toLowerCase().includes('call') || prompt.userPrompt.toLowerCase().includes('schedule'),
        confidence: 0.9,
        suggestedCategory: 'next-actions',
        suggestedNextAction: `Process: ${prompt.userPrompt.match(/Item: "(.+)"/)?.[1] || 'Unknown'}`,
        reasoning: 'Fallback response - llama server unavailable'
      });
    }
  }

  private async sendToLocalService(prompt: ClassificationPrompt): Promise<any> {
    // Local service communication
    // For now, return mock response
    return JSON.stringify({
      isActionable: prompt.userPrompt.toLowerCase().includes('call') || prompt.userPrompt.toLowerCase().includes('schedule'),
      confidence: 0.8,
      suggestedCategory: 'next-actions',
      suggestedNextAction: `Process: ${prompt.userPrompt.match(/Item: "(.+)"/)?.[1] || 'Unknown'}`,
      reasoning: 'Mock response for development'
    });
  }

  private async sendToLlama(prompt: ClassificationPrompt): Promise<any> {
    // LLaMA model communication
    // For now, return mock response
    return JSON.stringify({
      isActionable: prompt.userPrompt.toLowerCase().includes('call') || prompt.userPrompt.toLowerCase().includes('schedule'),
      confidence: 0.85,
      suggestedCategory: 'next-actions',
      suggestedNextAction: `Process: ${prompt.userPrompt.match(/Item: "(.+)"/)?.[1] || 'Unknown'}`,
      reasoning: 'Mock response for development'
    });
  }
}
