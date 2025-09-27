import React, { useState, useEffect } from 'react';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { ReviewService } from '@/services/reviewService';
import { useReviewSystem } from '@/hooks/useReviewSystem';
import { InboxItem, GTDItem } from '@/types';
import { ReviewChecklist, ReviewType } from '@/types/review';
import './DailyReviewInterface.css';

interface DailyReviewInterfaceProps {
  databaseService: BrowserDatabaseService;
  reviewService: ReviewService;
}

export const DailyReviewInterface: React.FC<DailyReviewInterfaceProps> = ({
  databaseService,
  reviewService
}) => {
  const {
    currentSession,
    reviewMetrics,
    isLoading,
    error,
    startReview,
    completeReview,
    skipReview,
    clearError
  } = useReviewSystem(reviewService);

  const [inboxItems, setInboxItems] = useState<InboxItem[]>([]);
  const [nextActions, setNextActions] = useState<GTDItem[]>([]);
  const [checklist, setChecklist] = useState<ReviewChecklist | null>(null);
  const [isDataLoading, setIsDataLoading] = useState(false);

  // Load data when component mounts or when review starts
  useEffect(() => {
    if (currentSession) {
      loadReviewData();
    }
  }, [currentSession]);

  const loadReviewData = async () => {
    try {
      setIsDataLoading(true);
      
      const [inboxData, nextActionsData, checklistData] = await Promise.all([
        databaseService.getInboxItems(50, 0),
        databaseService.getNextActions(),
        reviewService.getReviewChecklist('daily')
      ]);

      setInboxItems(inboxData);
      setNextActions(nextActionsData);
      setChecklist(checklistData);
    } catch (err) {
      console.error('Failed to load review data:', err);
    } finally {
      setIsDataLoading(false);
    }
  };

  const handleStartReview = async () => {
    try {
      await startReview('daily');
    } catch (err) {
      console.error('Failed to start review:', err);
    }
  };

  const handleCompleteReview = async () => {
    try {
      await completeReview();
      // Reset data after completion
      setInboxItems([]);
      setNextActions([]);
      setChecklist(null);
    } catch (err) {
      console.error('Failed to complete review:', err);
    }
  };

  const handleSkipReview = async () => {
    try {
      await skipReview();
      // Reset data after skipping
      setInboxItems([]);
      setNextActions([]);
      setChecklist(null);
    } catch (err) {
      console.error('Failed to skip review:', err);
    }
  };

  const handleChecklistItemToggle = async (itemId: string, completed: boolean) => {
    if (!checklist) return;

    try {
      await reviewService.updateChecklistProgress(checklist.id, itemId, completed);
      
      // Update local state
      setChecklist(prev => prev ? {
        ...prev,
        completedItems: completed
          ? [...prev.completedItems, itemId]
          : prev.completedItems.filter(id => id !== itemId)
      } : null);
    } catch (err) {
      console.error('Failed to update checklist:', err);
    }
  };

  const getProgressPercentage = (): number => {
    if (!checklist) return 0;
    const requiredItems = checklist.items.filter(item => item.required);
    const completedRequired = requiredItems.filter(item => 
      checklist.completedItems.includes(item.id)
    );
    return requiredItems.length > 0 ? (completedRequired.length / requiredItems.length) * 100 : 0;
  };

  const canCompleteReview = (): boolean => {
    if (!checklist) return false;
    const requiredItems = checklist.items.filter(item => item.required);
    return requiredItems.every(item => checklist.completedItems.includes(item.id));
  };

  if (error) {
    return (
      <div className="daily-review-error">
        <h2>Daily Review</h2>
        <div className="error-message">
          <p>Error: {error}</p>
          <button onClick={clearError} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!currentSession) {
    return (
      <div className="daily-review-start">
        <h2>Daily Review</h2>
        <div className="review-intro">
          <p>Take a few minutes to review your system and process your inbox.</p>
          {reviewMetrics && (
            <div className="review-stats">
              <div className="stat">
                <span className="stat-label">Streak:</span>
                <span className="stat-value">{reviewMetrics.streakDays} days</span>
              </div>
              <div className="stat">
                <span className="stat-label">Completion Rate:</span>
                <span className="stat-value">
                  {Math.round(reviewMetrics.dailyReviewCompletionRate * 100)}%
                </span>
              </div>
            </div>
          )}
        </div>
        <button 
          onClick={handleStartReview} 
          disabled={isLoading}
          className="start-review-button"
        >
          {isLoading ? 'Starting review...' : 'Start Daily Review'}
        </button>
      </div>
    );
  }

  return (
    <div className="daily-review-interface">
      <div className="review-header">
        <h2>Daily Review</h2>
        <div className="review-status">
          <span className="status-indicator">Review in Progress</span>
          {checklist && (
            <span className="progress-indicator">
              Progress: {checklist.completedItems.length}/{checklist.items.filter(item => item.required).length}
            </span>
          )}
        </div>
      </div>

      {isDataLoading ? (
        <div className="loading-state">
          <p>Loading review data...</p>
        </div>
      ) : (
        <div className="review-content">
          {/* Checklist Section */}
          {checklist && (
            <div className="checklist-section">
              <h3>Review Checklist</h3>
              <div className="checklist-items">
                {checklist.items.map(item => (
                  <div key={item.id} className="checklist-item">
                    <label className="checklist-label">
                      <input
                        type="checkbox"
                        checked={checklist.completedItems.includes(item.id)}
                        onChange={(e) => handleChecklistItemToggle(item.id, e.target.checked)}
                        className="checklist-checkbox"
                      />
                      <span className="checklist-title">{item.title}</span>
                      {item.required && <span className="required-indicator">*</span>}
                    </label>
                    <p className="checklist-description">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Inbox Processing Section */}
          <div className="inbox-section">
            <h3>Process Inbox ({inboxItems.length} items)</h3>
            {inboxItems.length === 0 ? (
              <p className="empty-state">No unprocessed items in inbox</p>
            ) : (
              <div className="inbox-items">
                {inboxItems.map(item => (
                  <div key={item.id} className="inbox-item">
                    <div className="item-content">{item.content}</div>
                    <div className="item-meta">
                      <span className="item-source">{item.source}</span>
                      <span className="item-date">
                        {item.createdAt.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Next Actions Review Section */}
          <div className="next-actions-section">
            <h3>Review Next Actions ({nextActions.length} items)</h3>
            {nextActions.length === 0 ? (
              <p className="empty-state">No next actions to review</p>
            ) : (
              <div className="next-actions-list">
                {nextActions.map(item => (
                  <div key={item.id} className="next-action-item">
                    <div className="action-content">{item.content}</div>
                    <div className="action-meta">
                      <span className={`priority priority-${item.priority}`}>
                        {item.priority}
                      </span>
                      <span className="action-date">
                        {item.createdAt.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="review-actions">
            <button 
              onClick={handleSkipReview}
              className="skip-button"
            >
              Skip Review
            </button>
            <button 
              onClick={handleCompleteReview}
              disabled={!canCompleteReview() || isLoading}
              className="complete-button"
            >
              {isLoading ? 'Completing...' : 'Complete Review'}
            </button>
          </div>
        </div>
      )}

      {/* Completion Message */}
      {!currentSession && !isLoading && (
        <div className="completion-message">
          <h3>Review Completed!</h3>
          <p>Great job maintaining your GTD system. Keep up the good work!</p>
        </div>
      )}
    </div>
  );
};
