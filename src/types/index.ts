// Core GTD Types
export interface InboxItem {
  id: string;
  content: string;
  source: 'text' | 'voice';
  createdAt: Date;
  modifiedAt: Date;
  status: 'unprocessed' | 'processed' | 'archived';
  aiSuggestions?: AISuggestions;
}

export interface AISuggestions {
  isActionable: boolean;
  confidence: number;
  suggestedProject?: string;
  suggestedCategory: GTDCategory;
  suggestedNextAction?: string;
  reasoning?: string;
}

export type GTDCategory = 'next-actions' | 'waiting-for' | 'someday-maybe' | 'reference';

export interface GTDItem {
  id: string;
  content: string;
  category: GTDCategory;
  projectId?: string;
  priority: 'high' | 'medium' | 'low';
  createdAt: Date;
  modifiedAt: Date;
  completedAt?: Date;
  dueDate?: Date;
  context?: string[];
  tags?: string[];
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'active' | 'on-hold' | 'completed';
  createdAt: Date;
  modifiedAt: Date;
  completedAt?: Date;
}

// Voice Recognition Types
export interface VoiceRecognitionState {
  isSupported: boolean;
  isListening: boolean;
  isProcessing: boolean;
  error?: string;
  transcript?: string;
}

// Database Types
export interface DatabaseConfig {
  path: string;
  autoBackup: boolean;
  backupInterval: number; // in hours
}

// UI State Types
export interface CaptureState {
  isCapturing: boolean;
  currentContent: string;
  lastSavedAt?: Date;
  autoSaveEnabled: boolean;
  voiceEnabled: boolean;
}

export interface AppState {
  currentView: 'capture' | 'inbox' | 'processing' | 'daily-review' | 'weekly-review' | 'analytics';
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
}
