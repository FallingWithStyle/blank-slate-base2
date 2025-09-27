import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ProcessingInterface } from '@/components/ProcessingInterface';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AIService } from '@/services/aiService';
import { InboxItem, AISuggestions, GTDCategory } from '@/types';
import { AIModelConfig } from '@/types/ai';

// Mock the services
jest.mock('@/services/browserDatabase');
jest.mock('@/services/aiService');

describe('ProcessingInterface', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;
  let mockAIService: jest.Mocked<AIService>;
  let mockConfig: AIModelConfig;

  beforeEach(() => {
    mockConfig = {
      modelPath: './test-model',
      modelType: 'llama-hub',
      maxTokens: 100,
      temperature: 0.5,
      enabled: true
    };

    mockDatabaseService = {
      getUnprocessedInboxItems: jest.fn(),
      updateInboxItemWithAI: jest.fn(),
      batchUpdateWithAI: jest.fn()
    } as any;

    mockAIService = {
      batchProcess: jest.fn(),
      subscribe: jest.fn(),
      initialize: jest.fn()
    } as any;
  });

  test('should render processing interface', () => {
    mockDatabaseService.getUnprocessedInboxItems.mockResolvedValue([]);

    render(
      <ProcessingInterface
        databaseService={mockDatabaseService}
        aiService={mockAIService}
      />
    );

    expect(screen.getByText('AI Processing')).toBeInTheDocument();
    expect(screen.getByText('Unprocessed: 0')).toBeInTheDocument();
  });

  test('should display unprocessed items', async () => {
    const mockItems: InboxItem[] = [
      {
        id: '1',
        content: 'Call dentist to schedule appointment',
        source: 'text',
        status: 'unprocessed',
        createdAt: new Date(),
        modifiedAt: new Date()
      },
      {
        id: '2',
        content: 'Meeting notes from yesterday',
        source: 'text',
        status: 'unprocessed',
        createdAt: new Date(),
        modifiedAt: new Date()
      }
    ];

    mockDatabaseService.getUnprocessedInboxItems.mockResolvedValue(mockItems);

    render(
      <ProcessingInterface
        databaseService={mockDatabaseService}
        aiService={mockAIService}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Unprocessed: 2')).toBeInTheDocument();
      expect(screen.getByText('Current: 1/2')).toBeInTheDocument();
    });

    expect(screen.getByText('Call dentist to schedule appointment')).toBeInTheDocument();
  });

  test('should handle batch processing', async () => {
    const mockItems: InboxItem[] = [
      {
        id: '1',
        content: 'Call dentist',
        source: 'text',
        status: 'unprocessed',
        createdAt: new Date(),
        modifiedAt: new Date()
      }
    ];

    const mockSuggestions: AISuggestions[] = [
      {
        isActionable: true,
        confidence: 0.9,
        suggestedCategory: 'next-actions' as GTDCategory,
        suggestedNextAction: 'Call the dentist office',
        reasoning: 'Clear action item'
      }
    ];

    mockDatabaseService.getUnprocessedInboxItems.mockResolvedValue(mockItems);
    mockAIService.batchProcess.mockResolvedValue(mockSuggestions);

    render(
      <ProcessingInterface
        databaseService={mockDatabaseService}
        aiService={mockAIService}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Process All (1)')).toBeInTheDocument();
    });

    const processButton = screen.getByText('Process All (1)');
    fireEvent.click(processButton);

    await waitFor(() => {
      expect(mockAIService.batchProcess).toHaveBeenCalledWith(mockItems);
      expect(mockDatabaseService.batchUpdateWithAI).toHaveBeenCalledWith([
        { id: '1', suggestions: mockSuggestions[0] }
      ]);
    });
  });

  test('should show processing state during batch processing', async () => {
    const mockItems: InboxItem[] = [
      {
        id: '1',
        content: 'Test item',
        source: 'text',
        status: 'unprocessed',
        createdAt: new Date(),
        modifiedAt: new Date()
      }
    ];

    mockDatabaseService.getUnprocessedInboxItems.mockResolvedValue(mockItems);
    
    // Mock a delayed batch process
    mockAIService.batchProcess.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve([]), 100))
    );

    render(
      <ProcessingInterface
        databaseService={mockDatabaseService}
        aiService={mockAIService}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Process All (1)')).toBeInTheDocument();
    });

    const processButton = screen.getByText('Process All (1)');
    fireEvent.click(processButton);

    // Should show processing state
    expect(screen.getByText('Processing...')).toBeInTheDocument();
    expect(processButton).toBeDisabled();
  });

  test('should handle empty state', async () => {
    mockDatabaseService.getUnprocessedInboxItems.mockResolvedValue([]);

    render(
      <ProcessingInterface
        databaseService={mockDatabaseService}
        aiService={mockAIService}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('No unprocessed items found. Great job!')).toBeInTheDocument();
    });
  });

  test('should navigate between items', async () => {
    const mockItems: InboxItem[] = [
      {
        id: '1',
        content: 'First item',
        source: 'text',
        status: 'unprocessed',
        createdAt: new Date(),
        modifiedAt: new Date()
      },
      {
        id: '2',
        content: 'Second item',
        source: 'text',
        status: 'unprocessed',
        createdAt: new Date(),
        modifiedAt: new Date()
      }
    ];

    mockDatabaseService.getUnprocessedInboxItems.mockResolvedValue(mockItems);

    render(
      <ProcessingInterface
        databaseService={mockDatabaseService}
        aiService={mockAIService}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('First item')).toBeInTheDocument();
    });

    const nextButton = screen.getByText('Next');
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByText('Second item')).toBeInTheDocument();
      expect(screen.getByText('Current: 2/2')).toBeInTheDocument();
    });

    const prevButton = screen.getByText('Previous');
    fireEvent.click(prevButton);

    await waitFor(() => {
      expect(screen.getByText('First item')).toBeInTheDocument();
      expect(screen.getByText('Current: 1/2')).toBeInTheDocument();
    });
  });

  test('should disable navigation buttons at boundaries', async () => {
    const mockItems: InboxItem[] = [
      {
        id: '1',
        content: 'Only item',
        source: 'text',
        status: 'unprocessed',
        createdAt: new Date(),
        modifiedAt: new Date()
      }
    ];

    mockDatabaseService.getUnprocessedInboxItems.mockResolvedValue(mockItems);

    render(
      <ProcessingInterface
        databaseService={mockDatabaseService}
        aiService={mockAIService}
      />
    );

    await waitFor(() => {
      const prevButton = screen.getByText('Previous');
      const nextButton = screen.getByText('Next');
      
      expect(prevButton).toBeDisabled();
      expect(nextButton).toBeDisabled();
    });
  });

  test('should handle errors gracefully', async () => {
    mockDatabaseService.getUnprocessedInboxItems.mockRejectedValue(new Error('Database error'));

    // Mock console.error to avoid noise in test output
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    render(
      <ProcessingInterface
        databaseService={mockDatabaseService}
        aiService={mockAIService}
      />
    );

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to load unprocessed items:', expect.any(Error));
    });

    consoleSpy.mockRestore();
  });
});
