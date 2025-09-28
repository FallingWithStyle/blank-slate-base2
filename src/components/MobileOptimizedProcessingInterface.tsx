import React, { useState, useEffect } from 'react';
import { InboxItem, AISuggestions } from '@/types';
import { AIService } from '@/services/aiService';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AISuggestion } from './AISuggestion';
import { Card, CardHeader, CardContent, Button, Text } from '@/design-system';

interface ProcessingInterfaceProps {
  databaseService: BrowserDatabaseService;
  aiService: AIService;
}

export const ProcessingInterface: React.FC<ProcessingInterfaceProps> = ({
  databaseService,
  aiService
}) => {
  const [unprocessedItems, setUnprocessedItems] = useState<InboxItem[]>([]);
  const [currentItemIndex, setCurrentItemIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);

  useEffect(() => {
    const loadData = async () => {
      try {
        await loadUnprocessedItems();
      } catch (error) {
        console.error('Failed to load unprocessed items:', error);
      }
    };
    loadData();
  }, []);

  const loadUnprocessedItems = async () => {
    try {
      const items = await databaseService.getUnprocessedInboxItems();
      setUnprocessedItems(items);
    } catch (error) {
      console.error('Failed to load unprocessed items:', error);
    }
  };

  const handleBatchProcess = async () => {
    if (unprocessedItems.length === 0) return;

    setIsProcessing(true);
    setProcessingProgress(0);

    try {
      const suggestions = await aiService.batchProcess(unprocessedItems);
      
      const updates = unprocessedItems.map((item, index) => ({
        id: item.id,
        suggestions: suggestions[index]
      }));

      await databaseService.batchUpdateWithAI(updates);
      await loadUnprocessedItems();
      setCurrentItemIndex(0);
    } catch (error) {
      console.error('Batch processing failed:', error);
    } finally {
      setIsProcessing(false);
      setProcessingProgress(0);
    }
  };

  const handleAcceptSuggestion = async (itemId: string, suggestions: AISuggestions) => {
    try {
      await databaseService.updateInboxItemWithAI(itemId, suggestions);
      await loadUnprocessedItems();
    } catch (error) {
      console.error('Failed to accept suggestion:', error);
    }
  };

  const handleRejectSuggestion = async (itemId: string) => {
    try {
      await databaseService.updateInboxItem(itemId, { 
        aiSuggestions: undefined,
        status: 'unprocessed' 
      });
      await loadUnprocessedItems();
    } catch (error) {
      console.error('Failed to reject suggestion:', error);
    }
  };

  const currentItem = unprocessedItems[currentItemIndex];

  if (unprocessedItems.length === 0) {
    return (
      <Card variant="elevated" className="w-full max-w-4xl mx-auto">
        <CardContent className="text-center py-16">
          <div className="w-16 h-16 mb-4 mx-auto rounded-full bg-green-100 flex items-center justify-center">
            <span className="text-2xl">✅</span>
          </div>
          <Text size="lg" weight="semibold" className="mb-2">All caught up!</Text>
          <Text color="secondary" className="text-muted-foreground">
            No unprocessed items found. Great job!
          </Text>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card variant="elevated">
        <CardHeader className="border-b border-border">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <Text as="h2" size="lg" weight="semibold" color="primary" className="text-2xl mb-1">
                AI Processing
              </Text>
              <Text size="sm" color="secondary" className="text-muted-foreground">
                Review and process your captured items
              </Text>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                Unprocessed: {unprocessedItems.length}
              </span>
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                Current: {currentItemIndex + 1}/{unprocessedItems.length}
              </span>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={handleBatchProcess}
              disabled={isProcessing || unprocessedItems.length === 0}
              variant="primary"
              className="flex-1 sm:flex-none transition-all duration-200 hover:scale-105 active:scale-95"
            >
              {isProcessing ? 'Processing...' : `Process All (${unprocessedItems.length})`}
            </Button>
            
            {isProcessing && (
              <div className="flex-1 bg-muted rounded-full h-2 mt-2 sm:mt-0 overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-300 ease-out rounded-full" 
                  style={{ width: `${processingProgress}%` }}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Current Item */}
      {currentItem && (
        <Card variant="elevated">
          <CardHeader className="border-b border-border">
            <Text as="h3" size="lg" weight="semibold">
              Item Content
            </Text>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="prose prose-sm max-w-none mb-6">
              <Text className="text-foreground leading-relaxed whitespace-pre-wrap">
                {currentItem.content}
              </Text>
            </div>
            
            <div className="flex flex-wrap gap-3 mb-6">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary/10 text-primary border border-primary/20">
                <span className="mr-2">📍</span>
                Source: {currentItem.source}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-muted text-muted-foreground">
                <span className="mr-2">📅</span>
                {currentItem.createdAt.toLocaleString()}
              </span>
            </div>

            {currentItem.aiSuggestions && (
              <AISuggestion
                suggestions={currentItem.aiSuggestions}
                onAccept={(suggestions) => handleAcceptSuggestion(currentItem.id, suggestions)}
                onReject={() => handleRejectSuggestion(currentItem.id)}
                onEdit={(updates) => {
                  const updatedSuggestions = { 
                    ...currentItem.aiSuggestions!, 
                    ...updates,
                    isActionable: updates.isActionable ?? currentItem.aiSuggestions!.isActionable,
                    confidence: updates.confidence ?? currentItem.aiSuggestions!.confidence
                  };
                  handleAcceptSuggestion(currentItem.id, updatedSuggestions);
                }}
              />
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-6 border-t border-border">
              <Button
                onClick={() => setCurrentItemIndex(Math.max(0, currentItemIndex - 1))}
                disabled={currentItemIndex === 0}
                variant="secondary"
                className="transition-all duration-200 hover:scale-105 active:scale-95"
              >
                ← Previous
              </Button>
              
              <div className="flex gap-1">
                {unprocessedItems.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentItemIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all duration-200 ${
                      index === currentItemIndex 
                        ? 'bg-primary scale-125' 
                        : 'bg-muted-foreground hover:bg-primary/50'
                    }`}
                    aria-label={`Go to item ${index + 1}`}
                  />
                ))}
              </div>
              
              <Button
                onClick={() => setCurrentItemIndex(Math.min(unprocessedItems.length - 1, currentItemIndex + 1))}
                disabled={currentItemIndex === unprocessedItems.length - 1}
                variant="secondary"
                className="transition-all duration-200 hover:scale-105 active:scale-95"
              >
                Next →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};