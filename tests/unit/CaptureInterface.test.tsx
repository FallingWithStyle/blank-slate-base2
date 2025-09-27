import React, { act } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CaptureInterface } from '@/components/CaptureInterface';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { InboxItem } from '@/types';

// Mock the database service
jest.mock('@/services/browserDatabase');
jest.mock('@/services/voiceRecognition', () => ({
  VoiceRecognitionService: jest.fn().mockImplementation(() => ({
    subscribe: jest.fn(() => jest.fn()),
    getState: jest.fn(() => ({
      isSupported: false,
      isListening: false,
      isProcessing: false,
    })),
    isSupported: jest.fn(() => false),
    isListening: jest.fn(() => false),
    getTranscript: jest.fn(() => undefined),
    startListening: jest.fn(),
    stopListening: jest.fn(),
    clearTranscript: jest.fn(),
  })),
}));

const MockedBrowserDatabaseService = BrowserDatabaseService as jest.MockedClass<typeof BrowserDatabaseService>;

describe('CaptureInterface', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;
  let mockOnItemCaptured: jest.Mock;

  beforeEach(() => {
    mockOnItemCaptured = jest.fn();
    mockDatabaseService = {
      createInboxItem: jest.fn(),
    } as any;

    MockedBrowserDatabaseService.mockImplementation(() => mockDatabaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders capture interface with textarea', async () => {
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Type your thoughts here... or use voice input')).toBeInTheDocument();
    expect(screen.getByText('🎤 Voice')).toBeInTheDocument();
    expect(screen.getByText('Clear')).toBeInTheDocument();
    expect(screen.getByText('Save')).toBeInTheDocument();
  });

  it('updates text content when typing', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    await act(async () => {
      await user.type(textarea, 'Test content');
    });
    
    expect(textarea).toHaveValue('Test content');
  });

  it('enables save button when content is entered', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    const saveButton = screen.getByText('Save');
    
    expect(saveButton).toBeDisabled();
    
    await act(async () => {
      await user.type(textarea, 'Test content');
    });
    
    expect(saveButton).toBeEnabled();
  });

  it('clears content when clear button is clicked', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    const clearButton = screen.getByText('Clear');
    
    await act(async () => {
      await user.type(textarea, 'Test content');
    });
    expect(textarea).toHaveValue('Test content');
    
    await act(async () => {
      await user.click(clearButton);
    });
    expect(textarea).toHaveValue('');
  });

  it('saves item when save button is clicked', async () => {
    const user = userEvent.setup();
    const mockItem: InboxItem = {
      id: 'test-id',
      content: 'Test content',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    };

    mockDatabaseService.createInboxItem.mockResolvedValue(mockItem);
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    const saveButton = screen.getByText('Save');
    
    await act(async () => {
      await user.type(textarea, 'Test content');
      await user.click(saveButton);
    });
    
    expect(mockDatabaseService.createInboxItem).toHaveBeenCalledWith({
      content: 'Test content',
      source: 'text',
      status: 'unprocessed',
    });
    
    expect(mockOnItemCaptured).toHaveBeenCalledWith(mockItem);
    expect(textarea).toHaveValue('');
  });

  it('handles keyboard shortcuts', async () => {
    const user = userEvent.setup();
    const mockItem: InboxItem = {
      id: 'test-id',
      content: 'Test content',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    };

    mockDatabaseService.createInboxItem.mockResolvedValue(mockItem);
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    await act(async () => {
      await user.type(textarea, 'Test content');
    });
    
    // Test Cmd+Enter (save)
    await act(async () => {
      await user.keyboard('{Meta>}{Enter}{/Meta}');
    });
    
    expect(mockDatabaseService.createInboxItem).toHaveBeenCalled();
    
    // Test Cmd+K (clear)
    await act(async () => {
      await user.type(textarea, 'New content');
      await user.keyboard('{Meta>}k{/Meta}');
    });
    
    expect(textarea).toHaveValue('');
  });

  it('shows save indicator after saving', async () => {
    const user = userEvent.setup();
    const mockItem: InboxItem = {
      id: 'test-id',
      content: 'Test content',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    };

    mockDatabaseService.createInboxItem.mockResolvedValue(mockItem);
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    const saveButton = screen.getByText('Save');
    
    await act(async () => {
      await user.type(textarea, 'Test content');
      await user.click(saveButton);
    });
    
    await waitFor(() => {
      expect(screen.getByText(/Last saved:/)).toBeInTheDocument();
    });
  });

  it('handles voice button click', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const voiceButton = screen.getByText('🎤 Voice');
    
    await act(async () => {
      await user.click(voiceButton);
    });
    
    // Voice button should be clickable (though functionality is mocked)
    expect(voiceButton).toBeInTheDocument();
  });

  it('disables buttons when no content', async () => {
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const clearButton = screen.getByText('Clear');
    const saveButton = screen.getByText('Save');
    
    expect(clearButton).toBeDisabled();
    expect(saveButton).toBeDisabled();
  });

  it('handles auto-save functionality', async () => {
    const user = userEvent.setup();
    const mockItem: InboxItem = {
      id: 'test-id',
      content: 'Auto-save test',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    };

    mockDatabaseService.createInboxItem.mockResolvedValue(mockItem);
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    await act(async () => {
      await user.type(textarea, 'Auto-save test');
    });

    // Wait for auto-save to trigger (2 second delay)
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 2100));
    });

    expect(mockDatabaseService.createInboxItem).toHaveBeenCalledWith({
      content: 'Auto-save test',
      source: 'text',
      status: 'unprocessed',
    });
  });

  it('handles database errors gracefully', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    
    mockDatabaseService.createInboxItem.mockRejectedValue(new Error('Database error'));
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    const saveButton = screen.getByText('Save');
    
    await act(async () => {
      await user.type(textarea, 'Test content');
      await user.click(saveButton);
    });
    
    expect(consoleSpy).toHaveBeenCalledWith('Save failed:', expect.any(Error));
    consoleSpy.mockRestore();
  });

  it('handles auto-save errors gracefully', async () => {
    const user = userEvent.setup();
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    
    mockDatabaseService.createInboxItem.mockRejectedValue(new Error('Auto-save error'));
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    await act(async () => {
      await user.type(textarea, 'Auto-save error test');
    });

    // Wait for auto-save to trigger
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 2100));
    });
    
    expect(consoleSpy).toHaveBeenCalledWith('Auto-save failed:', expect.any(Error));
    consoleSpy.mockRestore();
  });

  it('shows save indicator after successful save', async () => {
    const user = userEvent.setup();
    const mockItem: InboxItem = {
      id: 'test-id',
      content: 'Test content',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    };

    mockDatabaseService.createInboxItem.mockResolvedValue(mockItem);
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    const saveButton = screen.getByText('Save');
    
    await act(async () => {
      await user.type(textarea, 'Test content');
      await user.click(saveButton);
    });
    
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 100));
    });
    
    expect(screen.getByText(/Last saved:/)).toBeInTheDocument();
  });

  it('handles voice toggle when voice is not supported', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const voiceButton = screen.getByText('🎤 Voice');
    
    await act(async () => {
      await user.click(voiceButton);
    });
    
    // Voice button should still be clickable but functionality is mocked
    expect(voiceButton).toBeInTheDocument();
  });

  it('handles textarea focus and blur events', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(
        <CaptureInterface
          databaseService={mockDatabaseService}
          onItemCaptured={mockOnItemCaptured}
        />
      );
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    await act(async () => {
      await user.click(textarea);
    });
    
    expect(textarea).toHaveFocus();
  });
});