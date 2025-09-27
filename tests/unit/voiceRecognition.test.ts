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