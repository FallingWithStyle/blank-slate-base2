// Review System Types for Epic 4

export type ReviewType = 'daily' | 'weekly' | 'monthly';

export interface ReviewSession {
  id: string;
  type: ReviewType;
  startTime: Date;
  endTime?: Date;
  status: 'in-progress' | 'completed' | 'skipped';
  itemsProcessed: number;
  aiSuggestionsAccepted: number;
  aiSuggestionsRejected: number;
  duration: number; // in seconds
  notes?: string;
}

export interface ReviewMetrics {
  dailyReviewCompletionRate: number;
  weeklyReviewCompletionRate: number;
  averageProcessingTime: number;
  aiAccuracyRate: number;
  productivityScore: number;
  lastUpdated: Date;
  streakDays: number;
  totalReviewsCompleted: number;
}

export interface ReviewChecklist {
  id: string;
  type: ReviewType;
  items: ReviewChecklistItem[];
  completedItems: string[];
  completedAt?: Date;
}

export interface ReviewChecklistItem {
  id: string;
  title: string;
  description: string;
  required: boolean;
  category: 'inbox' | 'projects' | 'next-actions' | 'waiting-for' | 'someday-maybe' | 'reference';
}

export interface TrendData {
  period: 'daily' | 'weekly' | 'monthly';
  dataPoints: TrendDataPoint[];
  trend: 'up' | 'down' | 'stable';
  changePercentage: number;
}

export interface TrendDataPoint {
  date: Date;
  value: number;
  label: string;
}

export interface ReviewReminder {
  id: string;
  type: ReviewType;
  scheduledTime: Date;
  isActive: boolean;
  message: string;
}

export interface AIAccuracyMetrics {
  totalSuggestions: number;
  acceptedSuggestions: number;
  rejectedSuggestions: number;
  accuracyRate: number;
  averageConfidence: number;
  lastUpdated: Date;
}

export interface UserBehaviorInsights {
  mostProductiveTimeOfDay: string;
  averageReviewDuration: number;
  preferredReviewType: ReviewType;
  commonSkipReasons: string[];
  improvementSuggestions: string[];
  mostActiveDays: string[];
  mostUsedFeatures: string[];
  averageSessionDuration: number;
  lastUpdated: Date;
}
