import React, { useState, useEffect } from 'react';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { ReviewService } from '@/services/reviewService';
import { useReviewSystem } from '@/hooks/useReviewSystem';
import { InboxItem, GTDItem, Project } from '@/types';
import { ReviewChecklist, ReviewType } from '@/types/review';
import './WeeklyReviewDashboard.css';

interface WeeklyReviewDashboardProps {
  databaseService: BrowserDatabaseService;
  reviewService: ReviewService;
}

export const WeeklyReviewDashboard: React.FC<WeeklyReviewDashboardProps> = ({
  databaseService,
  reviewService
}) => {
  const {
    currentSession,
    reviewMetrics,
    currentChecklist,
    inboxItems,
    nextActions,
    isLoading: reviewLoading,
    error,
    isReviewCompleted,
    startReview,
    completeReview,
    skipReview,
    updateChecklistItem,
    getProgress,
    clearError
  } = useReviewSystem(reviewService, databaseService);

  const [waitingFor, setWaitingFor] = useState<GTDItem[]>([]);
  const [somedayMaybe, setSomedayMaybe] = useState<GTDItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [isStartingReview, setIsStartingReview] = useState(false);

  // Load data when component mounts or when review starts
  useEffect(() => {
    loadSystemData();
  }, []);

  // No need for this effect since useReviewSystem handles checklist loading

  const loadSystemData = async () => {
    try {
      setIsDataLoading(true);
      
      const [inboxData, nextActionsData, waitingForData, somedayMaybeData, projectsData] = await Promise.all([
        databaseService.getInboxItems(50, 0),
        databaseService.getNextActions(),
        databaseService.getWaitingFor(),
        databaseService.getSomedayMaybe(),
        databaseService.getProjects()
      ]);

      // inboxItems and nextActions are managed by useReviewSystem hook
      setWaitingFor(waitingForData);
      setSomedayMaybe(somedayMaybeData);
      setProjects(projectsData);
    } catch (err) {
      console.error('Failed to load system data:', err);
    } finally {
      setIsDataLoading(false);
    }
  };

  // loadReviewData is handled by useReviewSystem hook

  const handleStartReview = async () => {
    try {
      setIsStartingReview(true);
      await startReview('weekly');
    } catch (err) {
      console.error('Failed to start weekly review:', err);
    } finally {
      setIsStartingReview(false);
    }
  };

  const handleCompleteReview = async () => {
    try {
      await completeReview();
      // Reset data after completion
      setChecklist(null);
    } catch (err) {
      console.error('Failed to complete weekly review:', err);
    }
  };

  const handleSkipReview = async () => {
    try {
      await skipReview();
      // Reset data after skipping
      setChecklist(null);
    } catch (err) {
      console.error('Failed to skip weekly review:', err);
    }
  };

  const handleUpdateChecklistItem = async (itemId: string, completed: boolean) => {
    if (!currentChecklist) return;
    await updateChecklistItem(currentChecklist.id, itemId, completed);
  };

  const { completed, total, isComplete } = getProgress();

  const getUnprocessedInboxCount = (): number => {
    return inboxItems.filter(item => item.status === 'unprocessed').length;
  };

  const getActiveProjectsCount = (): number => {
    return projects.filter(project => project.status === 'active').length;
  };

  if (error) {
    return (
      <div className="weekly-review-error">
        <h2>Weekly Review</h2>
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
      <div className="weekly-review-dashboard">
        <div className="dashboard-header">
          <h2>Weekly Review</h2>
          <p className="dashboard-subtitle">Comprehensive system review and maintenance</p>
        </div>

        <div className="dashboard-content">
          {/* System Overview */}
          <div className="system-overview">
            <h3>System Overview</h3>
            <div className="overview-grid">
              <div className="overview-card">
                <h4>Inbox Items</h4>
                <div className="card-content">
                  <span className="count">{getUnprocessedInboxCount()}</span>
                  <span className="label">unprocessed</span>
                </div>
              </div>
              <div className="overview-card">
                <h4>Next Actions</h4>
                <div className="card-content">
                  <span className="count">{nextActions.length}</span>
                  <span className="label">items</span>
                </div>
              </div>
              <div className="overview-card">
                <h4>Waiting For</h4>
                <div className="card-content">
                  <span className="count">{waitingFor.length}</span>
                  <span className="label">items</span>
                </div>
              </div>
              <div className="overview-card">
                <h4>Someday/Maybe</h4>
                <div className="card-content">
                  <span className="count">{somedayMaybe.length}</span>
                  <span className="label">items</span>
                </div>
              </div>
              <div className="overview-card">
                <h4>Active Projects</h4>
                <div className="card-content">
                  <span className="count">{getActiveProjectsCount()}</span>
                  <span className="label">projects</span>
                </div>
              </div>
            </div>
          </div>

          {/* Review Insights */}
          {reviewMetrics && (
            <div className="review-insights">
              <h3>Review Insights</h3>
              <div className="insights-grid">
                <div className="insight-card">
                  <div className="insight-value">{reviewMetrics.streakDays}</div>
                  <div className="insight-label">Day Streak</div>
                </div>
                <div className="insight-card">
                  <div className="insight-value">{Math.round(reviewMetrics.dailyReviewCompletionRate * 100)}%</div>
                  <div className="insight-label">Daily Completion</div>
                </div>
                <div className="insight-card">
                  <div className="insight-value">{Math.round(reviewMetrics.weeklyReviewCompletionRate * 100)}%</div>
                  <div className="insight-label">Weekly Completion</div>
                </div>
                <div className="insight-card">
                  <div className="insight-value">{reviewMetrics.productivityScore.toFixed(1)}</div>
                  <div className="insight-label">Productivity Score</div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="quick-actions">
            <button 
              onClick={handleStartReview} 
              disabled={isStartingReview || reviewLoading}
              className="start-review-button"
            >
              {isStartingReview ? 'Starting review...' : 'Start Weekly Review'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="weekly-review-interface">
      <div className="review-header">
        <h2>Weekly Review</h2>
        <div className="review-status">
          <span className="status-indicator">Weekly Review in Progress</span>
          {currentChecklist && (
            <span className="progress-indicator">
              Progress: {completed}/{total}
            </span>
          )}
        </div>
      </div>

      {isDataLoading && !currentChecklist ? (
        <div className="loading-state">
          <p>Loading review data...</p>
        </div>
      ) : (
        <div className="review-content">
          {/* Checklist Section */}
          {currentChecklist && (
            <div className="checklist-section">
              <h3>Weekly Review Checklist</h3>
              <div className="checklist-items">
                {currentChecklist.items.map(item => (
                  <div key={item.id} className="checklist-item">
                    <label className="checklist-label">
                      <input
                        type="checkbox"
                        checked={currentChecklist.completedItems.includes(item.id)}
                        onChange={(e) => handleUpdateChecklistItem(item.id, e.target.checked)}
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

          {/* Project Status Review */}
          <div className="project-review-section">
            <h3>Project Status Review ({projects.length} projects)</h3>
            <div className="projects-grid">
              {projects.map(project => (
                <div key={project.id} className="project-card">
                  <div className="project-header">
                    <h4 className="project-name">{project.name}</h4>
                    <span className={`project-status status-${project.status}`}>
                      {project.status}
                    </span>
                  </div>
                  {project.description && (
                    <p className="project-description">{project.description}</p>
                  )}
                  <div className="project-meta">
                    <span className="project-date">
                      Modified: {project.modifiedAt.toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Waiting For Follow-up */}
          <div className="waiting-for-section">
            <h3>Waiting For Follow-up ({waitingFor.length} items)</h3>
            {waitingFor.length === 0 ? (
              <p className="empty-state">No waiting for items to follow up on</p>
            ) : (
              <div className="waiting-for-list">
                {waitingFor.map(item => (
                  <div key={item.id} className="waiting-for-item">
                    <div className="item-content">{item.content}</div>
                    <div className="item-meta">
                      <span className={`priority priority-${item.priority}`}>
                        {item.priority}
                      </span>
                      <span className="item-date">
                        {item.createdAt.toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Someday/Maybe Review */}
          <div className="someday-maybe-section">
            <h3>Someday/Maybe Review ({somedayMaybe.length} items)</h3>
            {somedayMaybe.length === 0 ? (
              <p className="empty-state">No someday/maybe items to review</p>
            ) : (
              <div className="someday-maybe-list">
                {somedayMaybe.map(item => (
                  <div key={item.id} className="someday-maybe-item">
                    <div className="item-content">{item.content}</div>
                    <div className="item-meta">
                      <span className={`priority priority-${item.priority}`}>
                        {item.priority}
                      </span>
                      <span className="item-date">
                        {item.createdAt.toLocaleDateString()}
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
                disabled={!isComplete || reviewLoading}
              className="complete-button"
            >
              {reviewLoading ? 'Completing...' : 'Complete Review'}
            </button>
          </div>
        </div>
      )}

      {/* Completion Message */}
      {!currentSession && !reviewLoading && (
        <div className="completion-message">
          <h3>Weekly Review Completed!</h3>
          <p>Excellent work maintaining your GTD system. Your productivity is on track!</p>
        </div>
      )}
    </div>
  );
};
