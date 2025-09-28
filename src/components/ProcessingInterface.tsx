import React, { useState, useEffect } from 'react';
import { InboxItem, AISuggestions } from '@/types';
import { AIService } from '@/services/aiService';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AISuggestion } from './AISuggestion';
import './ProcessingInterface.css';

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

  if (unprocessedItems.length === 0) {
    return (
      <div className="processing-interface">
        <div className="empty-state">
          <div className="empty-icon">✅</div>
          <h3 className="empty-title">All caught up!</h3>
          <p className="empty-description">No unprocessed items found. Great job!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="processing-interface">
      {/* Header */}
      <div className="processing-header">
        <div className="header-content">
          <h2 className="processing-title">AI Processing</h2>
          <p className="processing-subtitle">Review and process your captured items</p>
        </div>
        <div className="processing-stats">
          <div className="stat-item">
            <span className="stat-label">Unprocessed</span>
            <span className="stat-value">{unprocessedItems.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Current</span>
            <span className="stat-value">{currentItemIndex + 1}/{unprocessedItems.length}</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="processing-controls">
        <button
          onClick={handleBatchProcess}
          disabled={isProcessing || unprocessedItems.length === 0}
          className="batch-button"
        >
          <span className="batch-icon">⚡</span>
          <span className="batch-label">
          {isProcessing ? 'Processing...' : `Process All (${unprocessedItems.length})`}
          </span>
        </button>
        
        {isProcessing && (
          <div className="progress-container">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${processingProgress}%` }}
              />
            </div>
            <span className="progress-text">{Math.round(processingProgress)}%</span>
          </div>
        )}
      </div>

      {/* Current Item */}
      {currentItem && (
        <div className="current-item-container">
          <div className="item-header">
            <h3 className="item-title">Item Content</h3>
            <div className="item-navigation-dots">
              {unprocessedItems.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentItemIndex(index)}
                  className={`nav-dot ${index === currentItemIndex ? 'active' : ''}`}
                  aria-label={`Go to item ${index + 1}`}
                />
              ))}
            </div>
          </div>
          
          <div className="item-content">
            <div className="item-text-container">
              <p className="item-text">{currentItem.content}</p>
            </div>
            
            <div className="item-meta">
              <div className="meta-tags">
                <span className={`source-tag source-${currentItem.source}`}>
                  {currentItem.source}
                </span>
              </div>
              <span className="meta-date">
                {currentItem.createdAt.toLocaleString()}
              </span>
            </div>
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
          <div className="item-navigation">
            <button
              onClick={() => setCurrentItemIndex(Math.max(0, currentItemIndex - 1))}
              disabled={currentItemIndex === 0}
              className="nav-button prev"
            >
              <span className="nav-icon">←</span>
              <span className="nav-label">Previous</span>
            </button>
            
            <button
              onClick={() => setCurrentItemIndex(Math.min(unprocessedItems.length - 1, currentItemIndex + 1))}
              disabled={currentItemIndex === unprocessedItems.length - 1}
              className="nav-button next"
            >
              <span className="nav-label">Next</span>
              <span className="nav-icon">→</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
