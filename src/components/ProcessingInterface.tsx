import React, { useState, useEffect } from 'react';
import { InboxItem, AISuggestions } from '@/types';
import { AIService } from '@/services/aiService';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AISuggestion } from './AISuggestion';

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
      
      // Update items with AI suggestions
      const updates = unprocessedItems.map((item, index) => ({
        id: item.id,
        suggestions: suggestions[index]
      }));

      await databaseService.batchUpdateWithAI(updates);
      
      // Reload items to show updated state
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

  return (
    <div className="processing-interface">
      <div className="processing-header">
        <h2>AI Processing</h2>
        <div className="processing-stats">
          <span>Unprocessed: {unprocessedItems.length}</span>
          <span>Current: {currentItemIndex + 1}/{unprocessedItems.length}</span>
        </div>
      </div>

      <div className="processing-controls">
        <button
          onClick={handleBatchProcess}
          disabled={isProcessing || unprocessedItems.length === 0}
          className="batch-process-button"
        >
          {isProcessing ? 'Processing...' : `Process All (${unprocessedItems.length})`}
        </button>
        
        {isProcessing && (
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${processingProgress}%` }}
            />
          </div>
        )}
      </div>

      {currentItem && (
        <div className="current-item">
          <div className="item-content">
            <h3>Item Content</h3>
            <p>{currentItem.content}</p>
            <div className="item-meta">
              <span>Source: {currentItem.source}</span>
              <span>Created: {currentItem.createdAt.toLocaleString()}</span>
            </div>
          </div>

          {currentItem.aiSuggestions && (
            <AISuggestion
              suggestions={currentItem.aiSuggestions}
              onAccept={(suggestions) => handleAcceptSuggestion(currentItem.id, suggestions)}
              onReject={() => handleRejectSuggestion(currentItem.id)}
              onEdit={(updates) => {
                // Handle editing suggestions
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

          <div className="item-navigation">
            <button
              onClick={() => setCurrentItemIndex(Math.max(0, currentItemIndex - 1))}
              disabled={currentItemIndex === 0}
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentItemIndex(Math.min(unprocessedItems.length - 1, currentItemIndex + 1))}
              disabled={currentItemIndex === unprocessedItems.length - 1}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {unprocessedItems.length === 0 && (
        <div className="empty-state">
          <p>No unprocessed items found. Great job!</p>
        </div>
      )}
    </div>
  );
};
