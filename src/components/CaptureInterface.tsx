import React, { useState, useEffect, useCallback, useRef } from 'react';
import { InboxItem, CaptureState } from '@/types';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { VoiceRecognitionService } from '@/services/voiceRecognition';
import { 
  Card, 
  CardHeader, 
  CardContent, 
  CardFooter, 
  Button, 
  Text, 
  Stack 
} from '@/design-system';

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
    <Card variant="elevated" className="w-full max-w-4xl mx-auto">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <Text as="h2" size="lg" weight="semibold" color="primary" className="text-2xl">
            Capture Your Thoughts
          </Text>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={isListening ? 'primary' : 'secondary'}
              size="sm"
              onClick={handleVoiceToggle}
              disabled={!isVoiceSupported}
              aria-label={isVoiceSupported ? 'Toggle voice input' : 'Voice not supported'}
              className="flex items-center gap-2 transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <span className={isListening ? 'animate-pulse-soft' : ''}>🎤</span>
              {isListening ? 'Listening...' : 'Voice'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleClear}
              disabled={!state.currentContent}
              aria-label="Clear content (Cmd+K)"
              className="transition-all duration-200 hover:scale-105 active:scale-95"
            >
              Clear
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={!state.currentContent.trim()}
              aria-label="Save item (Cmd+Enter)"
              className="transition-all duration-200 hover:scale-105 active:scale-95"
            >
              Save
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 sm:px-6">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={state.currentContent}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder="Type your thoughts here... or use voice input"
            className="w-full min-h-[300px] sm:min-h-[400px] p-4 text-base border border-border rounded-lg 
                     bg-background text-foreground placeholder:text-muted-foreground
                     focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                     resize-none transition-all duration-200"
            autoFocus
          />
          
          {isListening && (
            <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1 
                          bg-primary/10 border border-primary/20 rounded-full text-sm text-primary">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse-soft"></div>
              Listening...
            </div>
          )}
        </div>
        
        {state.lastSavedAt && (
          <Text size="sm" color="secondary" align="right" className="mt-3 text-muted-foreground">
            Last saved: {state.lastSavedAt.toLocaleTimeString()}
          </Text>
        )}
      </CardContent>

      <CardFooter className="pt-4 bg-muted/30">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 w-full">
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-muted rounded text-xs">Cmd+Enter</kbd>
              Save
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-muted rounded text-xs">Cmd+K</kbd>
              Clear
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className={`w-2 h-2 rounded-full ${state.autoSaveEnabled ? 'bg-green-500' : 'bg-muted-foreground'}`}></div>
            Auto-save: {state.autoSaveEnabled ? 'On' : 'Off'}
          </div>
        </div>
      </CardFooter>
    </Card>
  );
};
