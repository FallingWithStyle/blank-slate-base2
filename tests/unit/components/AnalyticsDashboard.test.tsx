import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { ReviewService } from '@/services/reviewService';
import { AIService } from '@/services/aiService';
import {
  ReviewMetrics,
  AIAccuracyMetrics,
  TrendData,
  UserBehaviorInsights,
} from '@/types/review';

// Mock the services
jest.mock('@/services/browserDatabase');
jest.mock('@/services/aiService');
jest.mock('@/services/reviewService');

// Mock data
const mockReviewMetrics: ReviewMetrics = {
  dailyReviewCompletionRate: 0.85,
  weeklyReviewCompletionRate: 0.75,
  averageProcessingTime: 300,
  aiAccuracyRate: 0.9,
  productivityScore: 8.5,
  lastUpdated: new Date(),
  streakDays: 12,
  totalReviewsCompleted: 50,
};

const mockAIAccuracyMetrics: AIAccuracyMetrics = {
  totalSuggestions: 100,
  acceptedSuggestions: 90,
  rejectedSuggestions: 10,
  accuracyRate: 0.9,
  averageConfidence: 0.85,
  lastUpdated: new Date(),
};

const mockProductivityTrend: TrendData = {
  period: 'daily',
  dataPoints: [
    { date: new Date('2024-01-01'), value: 7.5, label: 'Day 1' },
    { date: new Date('2024-01-02'), value: 8.0, label: 'Day 2' },
    { date: new Date('2024-01-03'), value: 8.5, label: 'Day 3' },
  ],
  trend: 'up',
  changePercentage: 13.3,
};

const mockUserBehaviorInsights: UserBehaviorInsights = {
  mostActiveDays: ['Monday', 'Wednesday', 'Friday'],
  mostUsedFeatures: ['Inbox Processing', 'Next Actions Review', 'Project Management'],
  averageSessionDuration: 900,
  lastUpdated: new Date(),
};

describe('AnalyticsDashboard', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;
  let mockAIService: jest.Mocked<AIService>;
  let mockReviewService: jest.Mocked<ReviewService>;

  beforeEach(() => {
    mockDatabaseService = {
      getReviewMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      getAIAccuracyMetrics: jest.fn().mockResolvedValue(mockAIAccuracyMetrics),
      calculateProductivityTrends: jest.fn().mockResolvedValue(mockProductivityTrend),
    } as unknown as jest.Mocked<BrowserDatabaseService>;

    mockAIService = {
      // Mock AIService methods if needed
    } as unknown as jest.Mocked<AIService>;

    mockReviewService = {
      getReviewMetrics: jest.fn().mockResolvedValue(mockReviewMetrics),
      getAIAccuracyMetrics: jest.fn().mockResolvedValue(mockAIAccuracyMetrics),
      calculateProductivityTrends: jest.fn().mockResolvedValue(mockProductivityTrend),
      getUserBehaviorInsights: jest.fn().mockResolvedValue(mockUserBehaviorInsights),
    } as unknown as jest.Mocked<ReviewService>;
  });

  it('should render analytics dashboard', async () => {
    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Analytics Dashboard')).toBeInTheDocument();
    });
  });

  it('should display review metrics', async () => {
    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Review Metrics')).toBeInTheDocument();
    });

    expect(screen.getAllByText('85%')).toHaveLength(2); // Daily completion rate and AI confidence
    expect(screen.getByText('75%')).toBeInTheDocument(); // Weekly completion rate
    expect(screen.getByText('12')).toBeInTheDocument(); // Streak days
    expect(screen.getByText('50')).toBeInTheDocument(); // Total reviews
  });

  it('should display AI accuracy metrics', async () => {
    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('AI Performance')).toBeInTheDocument();
    });

    expect(screen.getByText('90%')).toBeInTheDocument(); // AI accuracy rate
    expect(screen.getByText('100')).toBeInTheDocument(); // Total suggestions
    expect(screen.getByText('90')).toBeInTheDocument(); // Accepted suggestions
    expect(screen.getByText('10')).toBeInTheDocument(); // Rejected suggestions
  });

  it('should display productivity trends', async () => {
    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Productivity Trends')).toBeInTheDocument();
    });

    expect(screen.getByText('+13.3%')).toBeInTheDocument(); // Change percentage
    expect(screen.getByText('Up')).toBeInTheDocument(); // Trend direction
  });

  it('should display user behavior insights', async () => {
    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('User Behavior Insights')).toBeInTheDocument();
    });

    expect(screen.getByText('Monday')).toBeInTheDocument();
    expect(screen.getByText('Wednesday')).toBeInTheDocument();
    expect(screen.getByText('Friday')).toBeInTheDocument();
    expect(screen.getByText('Inbox Processing')).toBeInTheDocument();
  });

  it('should handle loading state', async () => {
    mockReviewService.getReviewMetrics.mockImplementation(() => new Promise(() => {})); // Never resolves

    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    expect(screen.getByText('Loading analytics...')).toBeInTheDocument();
  });

  it('should handle errors gracefully', async () => {
    mockReviewService.getReviewMetrics.mockRejectedValue(new Error('Failed to load metrics'));

    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Error loading analytics data')).toBeInTheDocument();
    });
  });

  it('should display trend chart when data is available', async () => {
    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Productivity Trends')).toBeInTheDocument();
    });

    // Check for chart container
    expect(screen.getByTestId('productivity-trend-chart')).toBeInTheDocument();
  });

  it('should show refresh button', async () => {
    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Refresh Data')).toBeInTheDocument();
    });
  });

  it('should refresh data when refresh button is clicked', async () => {
    const refreshSpy = jest.fn();
    mockReviewService.getReviewMetrics = refreshSpy;

    render(<AnalyticsDashboard databaseService={mockDatabaseService} reviewService={mockReviewService} />);

    await waitFor(() => {
      expect(screen.getByText('Refresh Data')).toBeInTheDocument();
    });

    // Get the initial call count
    const initialCallCount = refreshSpy.mock.calls.length;

    const refreshButton = screen.getByText('Refresh Data');
    
    await act(async () => {
      refreshButton.click();
    });

    await waitFor(() => {
      expect(refreshSpy).toHaveBeenCalledTimes(initialCallCount + 1); // One additional call on click
    });
  });
});
