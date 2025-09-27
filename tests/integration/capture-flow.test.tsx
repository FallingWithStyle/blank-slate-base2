import React, { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { BrowserDatabaseService } from '@/services/browserDatabase';

// Mock the voice recognition service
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

// Mock the browser database service
jest.mock('@/services/browserDatabase', () => ({
  BrowserDatabaseService: jest.fn().mockImplementation(() => ({
    getInboxItems: jest.fn().mockResolvedValue([]),
    getUnprocessedInboxItems: jest.fn().mockResolvedValue([]),
    createInboxItem: jest.fn().mockResolvedValue({
      id: 'test-id',
      content: 'Test item',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    }),
  })),
}));

describe('Capture Flow Integration', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;
  let mockGetInboxItems: jest.Mock;
  let mockCreateInboxItem: jest.Mock;

  beforeEach(() => {
    mockGetInboxItems = jest.fn().mockResolvedValue([]);
    mockCreateInboxItem = jest.fn().mockResolvedValue({
      id: 'test-id',
      content: 'Test item',
      source: 'text',
      status: 'unprocessed',
      createdAt: new Date(),
      modifiedAt: new Date(),
    });

    mockDatabaseService = {
      getInboxItems: mockGetInboxItems,
      getUnprocessedInboxItems: jest.fn().mockResolvedValue([]),
      createInboxItem: mockCreateInboxItem,
    } as any;

    // Mock the BrowserDatabaseService constructor
    (BrowserDatabaseService as jest.MockedClass<typeof BrowserDatabaseService>).mockImplementation(() => mockDatabaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('completes full capture flow from text input to inbox', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(<App />);
    });

    // Start in capture view
    expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();

    // Type some content
    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    await act(async () => {
      await user.type(textarea, 'This is a test item');
    });

    // Save the item
    const saveButton = screen.getByText('Save');
    await act(async () => {
      await user.click(saveButton);
    });

    // Verify database was called
    expect(mockCreateInboxItem).toHaveBeenCalledWith({
      content: 'This is a test item',
      source: 'text',
      status: 'unprocessed',
    });

    // Switch to inbox view - auto-save may have created an item
    const inboxButton = screen.getByText(/Inbox \(\d+\)/);
    await act(async () => {
      await user.click(inboxButton);
    });

    // Verify inbox view is shown
    expect(screen.getByText('Inbox Items')).toBeInTheDocument();
  });

  it('handles auto-save functionality', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(<App />);
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    // Type content and wait for auto-save
    await act(async () => {
      await user.type(textarea, 'Auto-save test');
    });

    // Wait for auto-save to trigger (2 second delay)
    await waitFor(() => {
      expect(mockCreateInboxItem).toHaveBeenCalled();
    }, { timeout: 3000 });
  });

  it('handles keyboard shortcuts correctly', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(<App />);
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    
    // Type content
    await act(async () => {
      await user.type(textarea, 'Keyboard shortcut test');
    });

    // Test Cmd+Enter to save
    await act(async () => {
      await user.keyboard('{Meta>}{Enter}{/Meta}');
    });

    expect(mockCreateInboxItem).toHaveBeenCalledWith({
      content: 'Keyboard shortcut test',
      source: 'text',
      status: 'unprocessed',
    });

    // Test Cmd+K to clear
    await act(async () => {
      await user.type(textarea, 'New content');
      await user.keyboard('{Meta>}k{/Meta}');
    });

    expect(textarea).toHaveValue('');
  });
});
