import React, { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(() => JSON.stringify({ inboxItems: [], gtdItems: [], projects: [] })),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock voice recognition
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

describe('App Integration', () => {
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

  it('shows capture interface by default', async () => {
    await act(async () => {
      render(<App />);
    });
    
    expect(screen.getByText('Capture Your Thoughts')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Type your thoughts here... or use voice input')).toBeInTheDocument();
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

  it('handles text input and saving', async () => {
    const user = userEvent.setup();
    
    await act(async () => {
      render(<App />);
    });

    const textarea = screen.getByPlaceholderText('Type your thoughts here... or use voice input');
    const saveButton = screen.getByText('Save');
    
    // Type content
    await act(async () => {
      await user.type(textarea, 'Test item');
    });
    
    expect(textarea).toHaveValue('Test item');
    expect(saveButton).toBeEnabled();
    
    // Save the item
    await act(async () => {
      await user.click(saveButton);
    });
    
    // Verify localStorage was called
    expect(localStorageMock.setItem).toHaveBeenCalled();
    
    // Verify textarea is cleared
    expect(textarea).toHaveValue('');
  });
});
