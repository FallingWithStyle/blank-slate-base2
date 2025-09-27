import React, { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';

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

describe('App', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the main application', async () => {
    await act(async () => {
      render(<App />);
    });
    
    expect(screen.getByText('Lucce')).toBeInTheDocument();
    expect(screen.getByText('Capture')).toBeInTheDocument();
    expect(screen.getByText('Inbox (0)')).toBeInTheDocument();
  });

  it('switches between capture and inbox views', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(<App />);
    });
    
    const inboxButton = screen.getByText('Inbox (0)');
    
    await act(async () => {
      await user.click(inboxButton);
    });
    
    expect(screen.getByText('Inbox Items')).toBeInTheDocument();
    expect(screen.getByText('No items in inbox')).toBeInTheDocument();
  });

  it('shows capture interface by default', async () => {
    await act(async () => {
      render(<App />);
    });
    
    expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Type your thoughts here... or use voice input')).toBeInTheDocument();
  });
});
