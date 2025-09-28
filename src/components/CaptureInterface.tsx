import React, { useState, useEffect, useCallback, useRef } from 'react';
import { InboxItem, CaptureState } from '@/types';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { VoiceRecognitionService } from '@/services/voiceRecognition';
import './CaptureInterface.css';

interface CaptureInterfaceProps {
  databaseService: BrowserDatabaseService;
  onItemCaptured?: (item: InboxItem) => void;
}

export const CaptureInterface: React.FC<CaptureInterfaceProps> = ({
  databaseService,
  onItemCaptured,
}) => {
  const [state, setState] = useState<CaptureState>({
    isCapturing: false,
    currentContent: '',
    autoSaveEnabled: true,
    voiceEnabled: false,
  });

  const [voiceService] = useState(() => new VoiceRecognitionService());
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  // Auto-save functionality
  const autoSave = useCallback(async () => {
    if (!state.currentContent.trim() || !state.autoSaveEnabled) return;

    try {
      const item = await databaseService.createInboxItem({
        content: state.currentContent.trim(),
        source: 'text',
        status: 'unprocessed',
      });

      setState(prev => ({
        ...prev,
        lastSavedAt: new Date(),
      }));

      onItemCaptured?.(item);
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  }, [state.currentContent, state.autoSaveEnabled, databaseService, onItemCaptured]);

  // Debounced auto-save
  useEffect(() => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    if (state.currentContent.trim()) {
      autoSaveTimeoutRef.current = setTimeout(autoSave, 2000); // 2 second delay
    }

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [autoSave]);

  // Voice recognition setup
  useEffect(() => {
    const unsubscribe = voiceService.subscribe((voiceState) => {
      if (voiceState.transcript && voiceState.transcript !== state.currentContent) {
        setState(prev => ({
          ...prev,
          currentContent: voiceState.transcript || '',
        }));
      }
    });

    return unsubscribe;
  }, [voiceService, state.currentContent]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setState(prev => ({
      ...prev,
      currentContent: e.target.value,
    }));
  };

  const handleVoiceToggle = () => {
    if (state.voiceEnabled) {
      voiceService.stopListening();
      setState(prev => ({ ...prev, voiceEnabled: false }));
    } else {
      voiceService.startListening();
      setState(prev => ({ ...prev, voiceEnabled: true }));
    }
  };

  const handleClear = () => {
    setState(prev => ({
      ...prev,
      currentContent: '',
    }));
    voiceService.clearTranscript();
  };

  const handleSave = async () => {
    if (!state.currentContent.trim()) return;

    try {
      const item = await databaseService.createInboxItem({
        content: state.currentContent.trim(),
        source: state.voiceEnabled ? 'voice' : 'text',
        status: 'unprocessed',
      });

      setState(prev => ({
        ...prev,
        currentContent: '',
        lastSavedAt: new Date(),
      }));

      voiceService.clearTranscript();
      onItemCaptured?.(item);
    } catch (error) {
      console.error('Save failed:', error);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Cmd/Ctrl + Enter to save
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    }
    
    // Cmd/Ctrl + K to clear
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      handleClear();
    }
  };

  const isVoiceSupported = voiceService.isSupported();
  const isListening = voiceService.isListening();

  return (
    <div className="capture-interface">
      <div className="capture-header">
        <div className="capture-title-section">
          <h2 className="capture-title">Capture Your Thoughts</h2>
          <p className="capture-subtitle">Quick capture for ideas, tasks, and notes</p>
        </div>
        <div className="capture-controls">
          <button
            className={`control-button voice-button ${isListening ? 'listening' : ''}`}
            onClick={handleVoiceToggle}
            disabled={!isVoiceSupported}
            aria-label={isVoiceSupported ? 'Toggle voice input' : 'Voice not supported'}
          >
            <span className="control-icon">🎤</span>
            <span className="control-label">{isListening ? 'Listening...' : 'Voice'}</span>
          </button>
          <button
            className="control-button clear-button"
            onClick={handleClear}
            disabled={!state.currentContent}
            aria-label="Clear content (Cmd+K)"
          >
            <span className="control-icon">🗑️</span>
            <span className="control-label">Clear</span>
          </button>
          <button
            className="control-button save-button"
            onClick={handleSave}
            disabled={!state.currentContent.trim()}
            aria-label="Save item (Cmd+Enter)"
          >
            <span className="control-icon">💾</span>
            <span className="control-label">Save</span>
          </button>
        </div>
      </div>

      <div className="capture-content">
        <div className="textarea-container">
          <textarea
            ref={textareaRef}
            value={state.currentContent}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder="Type your thoughts here... or use voice input"
            className="capture-textarea"
            autoFocus
          />
          
          {isListening && (
            <div className="listening-indicator">
              <div className="listening-pulse"></div>
              <span className="listening-text">Listening...</span>
            </div>
          )}
        </div>
        
        {state.lastSavedAt && (
          <div className="save-indicator">
            Last saved: {state.lastSavedAt.toLocaleTimeString()}
          </div>
        )}
      </div>

      <div className="capture-footer">
        <div className="shortcuts-info">
          <div className="shortcut">
            <kbd className="kbd">Cmd+Enter</kbd>
            <span>Save</span>
          </div>
          <div className="shortcut">
            <kbd className="kbd">Cmd+K</kbd>
            <span>Clear</span>
          </div>
        </div>
        <div className="auto-save-status">
          <div className={`auto-save-indicator ${state.autoSaveEnabled ? 'enabled' : 'disabled'}`}></div>
          <span className="auto-save-text">Auto-save: {state.autoSaveEnabled ? 'On' : 'Off'}</span>
        </div>
      </div>
    </div>
  );
};
          </div>
        </div>
      </CardFooter>
    </Card>
  );
};
