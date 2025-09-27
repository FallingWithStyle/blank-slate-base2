import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CaptureInterface } from '@/components/CaptureInterface';
import { DatabaseService } from '@/services/database';
import { InboxItem } from '@/types';

// Mock the database service
jest.mock('@/services/database');
jest.mock('@/services/voiceRecognition');

const MockedDatabaseService = DatabaseService as jest.MockedClass<typeof DatabaseService>;

describe('CaptureInterface', () => {
  let mockDatabaseService: jest.Mocked<DatabaseService>;
  let mockOnItemCaptured: jest.Mock;

  beforeEach(() => {
    mockOnItemCaptured = jest.fn();
    mockDatabaseService = {
      createInboxItem: jest.fn(),
    } as any;

    MockedDatabaseService.mockImplementation(() => mockDatabaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders capture interface with textarea', () => {
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

    expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Type your thoughts here... or use voice input')).toBeInTheDocument();
    expect(screen.getByText('🎤 Voice')).toBeInTheDocument();
    expect(screen.getByText('Clear')).toBeInTheDocument();
    expect(screen.getByText('Save')).toBeInTheDocument();
  });

  it('updates text content when typing', async () => {
    const user = userEvent.setup();
    
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    await act(async () => {
      await user.type(textarea, 'Test content');
    });
    
    expect(textarea).toHaveValue('Test content');
  });

  it('enables save button when content is entered', async () => {
    const user = userEvent.setup();
    
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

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
    
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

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
    
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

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
    
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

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
    
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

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
    
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

    const voiceButton = screen.getByText('🎤 Voice');
    
    await act(async () => {
      await user.click(voiceButton);
    });
    
    // Voice button should be clickable (though functionality is mocked)
    expect(voiceButton).toBeInTheDocument();
  });

  it('disables buttons when no content', () => {
    render(
      <CaptureInterface
        databaseService={mockDatabaseService}
        onItemCaptured={mockOnItemCaptured}
      />
    );

    const clearButton = screen.getByText('Clear');
    const saveButton = screen.getByText('Save');
    
    expect(clearButton).toBeDisabled();
    expect(saveButton).toBeDisabled();
  });
});