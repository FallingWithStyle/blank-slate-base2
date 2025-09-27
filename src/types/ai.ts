export interface AIModelConfig {
  modelPath: string;
  modelType: 'llama' | 'llama-hub' | 'local-service';
  maxTokens: number;
  temperature: number;
  enabled: boolean;
}

export interface AIProcessingState {
  isInitialized: boolean;
  isProcessing: boolean;
  currentModel?: string;
  error?: string;
}

export interface ClassificationPrompt {
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
}

export interface AISession {
  id: string;
  startTime: Date;
  endTime?: Date;
  itemsProcessed: number;
  suggestionsGenerated: number;
  averageConfidence: number;
}

export interface AISessionHistory {
  sessions: AISession[];
  totalItemsProcessed: number;
  averageProcessingTime: number;
}
