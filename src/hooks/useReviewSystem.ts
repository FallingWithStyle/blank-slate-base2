import { useState, useEffect, useCallback } from 'react';
import { ReviewService } from '@/services/reviewService';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { 
  ReviewSession, 
  ReviewMetrics, 
  ReviewChecklist,
  ReviewType 
} from '@/types/review';
import { InboxItem, GTDItem } from '@/types';

export const useReviewSystem = (reviewService: ReviewService, databaseService: BrowserDatabaseService) => {
  const [currentSession, setCurrentSession] = useState<ReviewSession | null>(null);
  const [reviewMetrics, setReviewMetrics] = useState<ReviewMetrics | null>(null);
  const [currentChecklist, setCurrentChecklist] = useState<ReviewChecklist | null>(null);
  const [inboxItems, setInboxItems] = useState<InboxItem[]>([]);
  const [nextActions, setNextActions] = useState<GTDItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReviewCompleted, setIsReviewCompleted] = useState(false);

  // Load initial data on mount
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Load active session and metrics in parallel
        const [activeSession, metrics] = await Promise.all([
          reviewService.getActiveReviewSession(),
          reviewService.getReviewMetrics()
        ]);

        setCurrentSession(activeSession);
        setReviewMetrics(metrics);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load review data');
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialData();
  }, [reviewService]);

  const startReview = useCallback(async (type: ReviewType) => {
    try {
      setIsLoading(true);
      setError(null);

      const session = await reviewService.startReviewSession(type);
      setCurrentSession(session);

      // Load the checklist and data for the review session
      if (session) {
        const [checklist, inboxData, nextActionsData] = await Promise.all([
          reviewService.getReviewChecklist(type),
          databaseService.getInboxItems(50, 0),
          databaseService.getNextActions()
        ]);
        setCurrentChecklist(checklist);
        setInboxItems(inboxData);
        setNextActions(nextActionsData);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start review session');
    } finally {
      setIsLoading(false);
    }
  }, [reviewService]);

  const completeReview = useCallback(async () => {
    if (!currentSession) {
      setError('No active review session to complete');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      await reviewService.completeReviewSession(currentSession.id);
      setCurrentSession(null);

      // Reload metrics after completion
      const updatedMetrics = await reviewService.getReviewMetrics();
      setReviewMetrics(updatedMetrics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete review session');
    } finally {
      setIsLoading(false);
    }
  }, [reviewService, currentSession]);

  const skipReview = useCallback(async () => {
    if (!currentSession) {
      setError('No active review session to skip');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      await reviewService.skipReviewSession(currentSession.id);
      setCurrentSession(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to skip review session');
    } finally {
      setIsLoading(false);
    }
  }, [reviewService, currentSession]);

  const loadMetrics = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const metrics = await reviewService.getReviewMetrics();
      setReviewMetrics(metrics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load review metrics');
    } finally {
      setIsLoading(false);
    }
  }, [reviewService]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const updateChecklistItem = useCallback(async (checklistId: string, itemId: string, completed: boolean) => {
    if (!currentChecklist) return;
    try {
      await reviewService.updateChecklistProgress(checklistId, itemId, completed);
      setCurrentChecklist(prev => {
        if (!prev) return null;
        const newCompletedItems = completed
          ? [...prev.completedItems, itemId]
          : prev.completedItems.filter(id => id !== itemId);
        return { ...prev, completedItems: newCompletedItems };
      });
    } catch (err: any) {
      setError(err.message || 'Failed to update checklist item.');
    }
  }, [currentChecklist, reviewService]);

  const getProgress = useCallback(() => {
    if (!currentChecklist) return { completed: 0, total: 0, isComplete: false };
    const requiredItems = currentChecklist.items.filter(item => item.required);
    const completedRequiredItems = requiredItems.filter(item => currentChecklist.completedItems.includes(item.id));
    const isComplete = completedRequiredItems.length === requiredItems.length;
    return {
      completed: completedRequiredItems.length,
      total: requiredItems.length,
      isComplete,
    };
  }, [currentChecklist]);

  return {
    // State
    currentSession,
    reviewMetrics,
    currentChecklist,
    inboxItems,
    nextActions,
    isLoading,
    error,
    isReviewCompleted,
    
    // Actions
    startReview,
    completeReview,
    skipReview,
    loadMetrics,
    updateChecklistItem,
    getProgress,
    clearError
  };
};
