import React, { useState, useEffect, useCallback } from 'react';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { ReviewService } from '@/services/reviewService';
import {
  ReviewMetrics,
  AIAccuracyMetrics,
  TrendData,
  UserBehaviorInsights,
} from '@/types/review';
import './AnalyticsDashboard.css';

interface AnalyticsDashboardProps {
  databaseService: BrowserDatabaseService;
  reviewService: ReviewService;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  databaseService,
  reviewService,
}) => {
  const [reviewMetrics, setReviewMetrics] = useState<ReviewMetrics | null>(null);
  const [aiAccuracyMetrics, setAIAccuracyMetrics] = useState<AIAccuracyMetrics | null>(null);
  const [productivityTrend, setProductivityTrend] = useState<TrendData | null>(null);
  const [userBehaviorInsights, setUserBehaviorInsights] = useState<UserBehaviorInsights | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalyticsData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [
        metrics,
        aiMetrics,
        trend,
        behaviorInsights,
      ] = await Promise.all([
        reviewService.getReviewMetrics(),
        reviewService.getAIAccuracyMetrics(),
        reviewService.calculateProductivityTrends('daily'),
        reviewService.getUserBehaviorInsights(),
      ]);

      setReviewMetrics(metrics);
      setAIAccuracyMetrics(aiMetrics);
      setProductivityTrend(trend);
      setUserBehaviorInsights(behaviorInsights);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics data');
    } finally {
      setIsLoading(false);
    }
  }, [reviewService]);

  useEffect(() => {
    loadAnalyticsData();
  }, [loadAnalyticsData]);

  const handleRefresh = () => {
    loadAnalyticsData();
  };

  if (isLoading) {
    return (
      <div className="analytics-dashboard">
        <div className="analytics-loading">
          <h2>Analytics Dashboard</h2>
          <p>Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-dashboard">
        <div className="analytics-error">
          <h2>Analytics Dashboard</h2>
          <p>Error loading analytics data</p>
          <button onClick={handleRefresh} className="refresh-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-dashboard">
      <div className="analytics-header">
        <h2>Analytics Dashboard</h2>
        <button onClick={handleRefresh} className="refresh-button">
          Refresh Data
        </button>
      </div>

      <div className="analytics-content">
        {/* Review Metrics Section */}
        {reviewMetrics && (
          <div className="metrics-section">
            <h3>Review Metrics</h3>
            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-value">{(reviewMetrics.dailyReviewCompletionRate * 100).toFixed(0)}%</div>
                <div className="metric-label">Daily Completion Rate</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{(reviewMetrics.weeklyReviewCompletionRate * 100).toFixed(0)}%</div>
                <div className="metric-label">Weekly Completion Rate</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{reviewMetrics.streakDays}</div>
                <div className="metric-label">Current Streak (Days)</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{reviewMetrics.totalReviewsCompleted}</div>
                <div className="metric-label">Total Reviews Completed</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{Math.round(reviewMetrics.averageProcessingTime / 60)}m</div>
                <div className="metric-label">Avg Processing Time</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{reviewMetrics.productivityScore.toFixed(1)}</div>
                <div className="metric-label">Productivity Score</div>
              </div>
            </div>
          </div>
        )}

        {/* AI Performance Section */}
        {aiAccuracyMetrics && (
          <div className="metrics-section">
            <h3>AI Performance</h3>
            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-value">{(aiAccuracyMetrics.accuracyRate * 100).toFixed(0)}%</div>
                <div className="metric-label">Accuracy Rate</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{aiAccuracyMetrics.totalSuggestions}</div>
                <div className="metric-label">Total Suggestions</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{aiAccuracyMetrics.acceptedSuggestions}</div>
                <div className="metric-label">Accepted</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{aiAccuracyMetrics.rejectedSuggestions}</div>
                <div className="metric-label">Rejected</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{(aiAccuracyMetrics.averageConfidence * 100).toFixed(0)}%</div>
                <div className="metric-label">Avg Confidence</div>
              </div>
            </div>
          </div>
        )}

        {/* Productivity Trends Section */}
        {productivityTrend && (
          <div className="metrics-section">
            <h3>Productivity Trends</h3>
            <div className="trend-container">
              <div className="trend-summary">
                <div className="trend-value">
                  {productivityTrend.changePercentage > 0 ? '+' : ''}{productivityTrend.changePercentage.toFixed(1)}%
                </div>
                <div className="trend-direction">
                  <span className={`trend-indicator trend-${productivityTrend.trend}`}>
                    {productivityTrend.trend === 'up' ? '↗' : productivityTrend.trend === 'down' ? '↘' : '→'}
                  </span>
                  {productivityTrend.trend === 'up' ? 'Up' : productivityTrend.trend === 'down' ? 'Down' : 'Stable'}
                </div>
              </div>
              <div className="trend-chart" data-testid="productivity-trend-chart">
                <div className="chart-container">
                  {productivityTrend.dataPoints.map((point, index) => (
                    <div key={index} className="chart-bar">
                      <div 
                        className="bar-fill" 
                        style={{ 
                          height: `${(point.value / Math.max(...productivityTrend.dataPoints.map(p => p.value))) * 100}%` 
                        }}
                      />
                      <div className="bar-label">{point.label}</div>
                      <div className="bar-value">{point.value.toFixed(1)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* User Behavior Insights Section */}
        {userBehaviorInsights && (
          <div className="metrics-section">
            <h3>User Behavior Insights</h3>
            <div className="insights-grid">
              <div className="insight-card">
                <h4>Most Active Days</h4>
                <div className="insight-list">
                  {userBehaviorInsights.mostActiveDays.map((day, index) => (
                    <span key={index} className="insight-item">{day}</span>
                  ))}
                </div>
              </div>
              <div className="insight-card">
                <h4>Most Used Features</h4>
                <div className="insight-list">
                  {userBehaviorInsights.mostUsedFeatures.map((feature, index) => (
                    <span key={index} className="insight-item">{feature}</span>
                  ))}
                </div>
              </div>
              <div className="insight-card">
                <h4>Average Session Duration</h4>
                <div className="insight-value">
                  {Math.round(userBehaviorInsights.averageSessionDuration / 60)} minutes
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
