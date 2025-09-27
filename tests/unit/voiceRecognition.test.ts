import { VoiceRecognitionService } from '@/services/voiceRecognition';

// Mock the Web Speech API
const mockSpeechRecognition = {
  continuous: false,
  interimResults: false,
  lang: '',
  start: jest.fn(),
  stop: jest.fn(),
  onstart: null,
  onresult: null,
  onerror: null,
  onend: null,
};

// Mock window.SpeechRecognition
Object.defineProperty(window, 'SpeechRecognition', {
  writable: true,
  configurable: true,
  value: jest.fn(() => mockSpeechRecognition),
});

Object.defineProperty(window, 'webkitSpeechRecognition', {
  writable: true,
  configurable: true,
  value: jest.fn(() => mockSpeechRecognition),
});

describe('VoiceRecognitionService', () => {
  let voiceService: VoiceRecognitionService;

  beforeEach(() => {
    voiceService = new VoiceRecognitionService();
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize with supported state when SpeechRecognition is available', () => {
      const state = voiceService.getState();
      expect(state.isSupported).toBe(true);
      expect(state.isListening).toBe(false);
      expect(state.isProcessing).toBe(false);
    });

    it('should handle missing SpeechRecognition gracefully', () => {
      // Store original values
      const originalSpeechRecognition = (window as any).SpeechRecognition;
      const originalWebkitSpeechRecognition = (window as any).webkitSpeechRecognition;
      
      // Remove SpeechRecognition from window
      delete (window as any).SpeechRecognition;
      delete (window as any).webkitSpeechRecognition;

      // Create a new service instance after removing SpeechRecognition
      // Don't use the one from beforeEach since it was created before deletion
      const testService = new VoiceRecognitionService();
      const state = testService.getState();
      
      expect(state.isSupported).toBe(false);
      expect(state.error).toContain('Speech recognition not supported');
      
      // Restore original values
      (window as any).SpeechRecognition = originalSpeechRecognition;
      (window as any).webkitSpeechRecognition = originalWebkitSpeechRecognition;
    });
  });

  describe('State Management', () => {
    it('should notify subscribers of state changes', () => {
      const mockListener = jest.fn();
      const unsubscribe = voiceService.subscribe(mockListener);

      expect(mockListener).toHaveBeenCalledWith(voiceService.getState());

      unsubscribe();
    });

    it('should allow unsubscribing from state changes', () => {
      const mockListener = jest.fn();
      const unsubscribe = voiceService.subscribe(mockListener);
      
      unsubscribe();
      
      // Trigger a state change
      voiceService.clearTranscript();
      
      // Listener should not be called after unsubscribe
      expect(mockListener).toHaveBeenCalledTimes(1); // Only the initial call
    });
  });

  describe('Voice Control', () => {
    it('should start listening when startListening is called', () => {
      voiceService.startListening();
      expect(mockSpeechRecognition.start).toHaveBeenCalled();
    });

    it('should stop listening when stopListening is called', () => {
      voiceService.startListening();
      // Manually trigger the onstart event to set isListening to true
      if (mockSpeechRecognition.onstart) {
        mockSpeechRecognition.onstart();
      }
      voiceService.stopListening();
      expect(mockSpeechRecognition.stop).toHaveBeenCalled();
    });

    it('should clear transcript when clearTranscript is called', () => {
      voiceService.clearTranscript();
      const state = voiceService.getState();
      expect(state.transcript).toBeUndefined();
      expect(state.error).toBeUndefined();
    });

    it('should handle start listening when already listening', () => {
      // First start listening
      voiceService.startListening();
      if (mockSpeechRecognition.onstart) {
        mockSpeechRecognition.onstart();
      }
      
      // Try to start again - should stop first
      voiceService.startListening();
      expect(mockSpeechRecognition.stop).toHaveBeenCalled();
    });

    it('should handle start listening when not supported', () => {
      // Create service without SpeechRecognition
      const originalSpeechRecognition = (window as any).SpeechRecognition;
      delete (window as any).SpeechRecognition;
      delete (window as any).webkitSpeechRecognition;
      
      const testService = new VoiceRecognitionService();
      testService.startListening();
      
      const state = testService.getState();
      expect(state.error).toContain('Speech recognition not available');
      
      // Restore
      (window as any).SpeechRecognition = originalSpeechRecognition;
    });

    it('should handle start listening errors', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      mockSpeechRecognition.start.mockImplementation(() => {
        throw new Error('Start failed');
      });
      
      voiceService.startListening();
      
      const state = voiceService.getState();
      expect(state.error).toContain('Failed to start listening');
      
      consoleSpy.mockRestore();
    });
  });

  describe('Speech Recognition Events', () => {
    it('should handle onstart event', () => {
      const mockListener = jest.fn();
      voiceService.subscribe(mockListener);
      
      if (mockSpeechRecognition.onstart) {
        mockSpeechRecognition.onstart();
      }
      
      const state = voiceService.getState();
      expect(state.isListening).toBe(true);
      expect(state.isProcessing).toBe(false);
    });

    it('should handle onresult event with final transcript', () => {
      const mockListener = jest.fn();
      voiceService.subscribe(mockListener);
      
      const mockEvent = {
        resultIndex: 0,
        results: [
          [{ transcript: 'Hello world', confidence: 0.9 }]
        ]
      };
      
      // Mock the results array to have isFinal property
      Object.defineProperty(mockEvent.results[0], 'isFinal', {
        value: true,
        writable: false
      });
      
      if (mockSpeechRecognition.onresult) {
        mockSpeechRecognition.onresult(mockEvent);
      }
      
      const state = voiceService.getState();
      expect(state.transcript).toBe('Hello world');
      expect(state.isProcessing).toBe(false);
    });

    it('should handle onresult event with interim transcript', () => {
      const mockListener = jest.fn();
      voiceService.subscribe(mockListener);
      
      const mockEvent = {
        resultIndex: 0,
        results: [
          [{ transcript: 'Hello', confidence: 0.8 }]
        ]
      };
      
      // Mock the results array to have isFinal property
      Object.defineProperty(mockEvent.results[0], 'isFinal', {
        value: false,
        writable: false
      });
      
      if (mockSpeechRecognition.onresult) {
        mockSpeechRecognition.onresult(mockEvent);
      }
      
      const state = voiceService.getState();
      expect(state.transcript).toBe('Hello');
      expect(state.isProcessing).toBe(true);
    });

    it('should handle onerror event with no-speech error', () => {
      const mockListener = jest.fn();
      voiceService.subscribe(mockListener);
      
      const mockEvent = { error: 'no-speech' };
      
      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockEvent);
      }
      
      const state = voiceService.getState();
      expect(state.isListening).toBe(false);
      expect(state.isProcessing).toBe(false);
      expect(state.error).toBe('No speech detected. Please try again.');
    });

    it('should handle onerror event with audio-capture error', () => {
      const mockEvent = { error: 'audio-capture' };
      
      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockEvent);
      }
      
      const state = voiceService.getState();
      expect(state.error).toBe('No microphone found. Please check your microphone.');
    });

    it('should handle onerror event with not-allowed error', () => {
      const mockEvent = { error: 'not-allowed' };
      
      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockEvent);
      }
      
      const state = voiceService.getState();
      expect(state.error).toBe('Microphone permission denied. Please allow microphone access.');
    });

    it('should handle onerror event with network error', () => {
      const mockEvent = { error: 'network' };
      
      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockEvent);
      }
      
      const state = voiceService.getState();
      expect(state.error).toBe('Network error occurred during speech recognition.');
    });

    it('should handle onerror event with unknown error', () => {
      const mockEvent = { error: 'unknown-error' };
      
      if (mockSpeechRecognition.onerror) {
        mockSpeechRecognition.onerror(mockEvent);
      }
      
      const state = voiceService.getState();
      expect(state.error).toBe('Speech recognition error: unknown-error');
    });

    it('should handle onend event', () => {
      const mockListener = jest.fn();
      voiceService.subscribe(mockListener);
      
      if (mockSpeechRecognition.onend) {
        mockSpeechRecognition.onend();
      }
      
      const state = voiceService.getState();
      expect(state.isListening).toBe(false);
      expect(state.isProcessing).toBe(false);
    });
  });

  describe('Utility Methods', () => {
    it('should return correct support status', () => {
      expect(voiceService.isSupported()).toBe(true);
    });

    it('should return correct listening status', () => {
      expect(voiceService.isListening()).toBe(false);
    });

    it('should return current transcript', () => {
      expect(voiceService.getTranscript()).toBeUndefined();
    });
  });
});