import { VoiceRecognitionState } from '@/types';

export class VoiceRecognitionService {
  private recognition: any | null = null;
  private state: VoiceRecognitionState = {
    isSupported: false,
    isListening: false,
    isProcessing: false,
  };
  private listeners: ((state: VoiceRecognitionState) => void)[] = [];

  constructor() {
    this.initializeRecognition();
  }

  private initializeRecognition(): void {
    if (typeof window === 'undefined') {
      this.updateState({ isSupported: false, error: 'Not in browser environment' });
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      this.updateState({ isSupported: false, error: 'Speech recognition not supported' });
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      this.setupRecognition();
      this.updateState({ isSupported: true });
    } catch (error) {
      this.updateState({ 
        isSupported: false, 
        error: `Failed to initialize speech recognition: ${error}` 
      });
    }
  }

  private setupRecognition(): void {
    if (!this.recognition) return;

    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';

    this.recognition.onstart = () => {
      this.updateState({ isListening: true, isProcessing: false });
    };

    this.recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      this.updateState({ 
        transcript: finalTranscript || interimTranscript,
        isProcessing: !finalTranscript
      });
    };

    this.recognition.onerror = (event: any) => {
      let errorMessage = 'Speech recognition error';
      
      switch (event.error) {
        case 'no-speech':
          errorMessage = 'No speech detected. Please try again.';
          break;
        case 'audio-capture':
          errorMessage = 'No microphone found. Please check your microphone.';
          break;
        case 'not-allowed':
          errorMessage = 'Microphone permission denied. Please allow microphone access.';
          break;
        case 'network':
          errorMessage = 'Network error occurred during speech recognition.';
          break;
        default:
          errorMessage = `Speech recognition error: ${event.error}`;
      }

      this.updateState({ 
        isListening: false, 
        isProcessing: false, 
        error: errorMessage 
      });
    };

    this.recognition.onend = () => {
      this.updateState({ isListening: false, isProcessing: false });
    };
  }

  startListening(): void {
    if (!this.recognition || !this.state.isSupported) {
      this.updateState({ error: 'Speech recognition not available' });
      return;
    }

    if (this.state.isListening) {
      this.stopListening();
      return;
    }

    try {
      this.recognition.start();
    } catch (error) {
      this.updateState({ 
        error: `Failed to start listening: ${error}` 
      });
    }
  }

  stopListening(): void {
    if (this.recognition && this.state.isListening) {
      this.recognition.stop();
    }
  }

  clearTranscript(): void {
    this.updateState({ transcript: undefined, error: undefined });
  }

  subscribe(listener: (state: VoiceRecognitionState) => void): () => void {
    this.listeners.push(listener);
    // Immediately call with current state
    listener(this.state);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  private updateState(updates: Partial<VoiceRecognitionState>): void {
    this.state = { ...this.state, ...updates };
    this.listeners.forEach(listener => listener(this.state));
  }

  getState(): VoiceRecognitionState {
    return { ...this.state };
  }

  isSupported(): boolean {
    return this.state.isSupported;
  }

  isListening(): boolean {
    return this.state.isListening;
  }

  getTranscript(): string | undefined {
    return this.state.transcript;
  }
}

// Global type declarations for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}
