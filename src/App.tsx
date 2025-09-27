import { useState, useEffect, act } from 'react';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { AIService } from '@/services/aiService';
import { ReviewService } from '@/services/reviewService';
import { CaptureInterface } from '@/components/CaptureInterface';
import { ProcessingInterface } from '@/components/ProcessingInterface';
import { DailyReviewInterface } from '@/components/DailyReviewInterface';
import { WeeklyReviewDashboard } from '@/components/WeeklyReviewDashboard';
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';
import { InboxItem } from '@/types';
import { AIModelConfig } from '@/types/ai';
import './App.css';

function App() {
  const [databaseService] = useState(() => 
    new BrowserDatabaseService({
      path: './database/lucce.db',
      autoBackup: true,
      backupInterval: 24,
    })
  );

  const [aiService] = useState(() => {
    const aiConfig: AIModelConfig = {
      modelPath: './models/llama-3-7B-Q4_K_M.gguf',
      modelType: 'llama-hub',
      maxTokens: 200,
      temperature: 0.7,
      enabled: true
    };
    return new AIService(aiConfig);
  });

  const [reviewService] = useState(() => 
    new ReviewService(databaseService, aiService)
  );

  const [inboxItems, setInboxItems] = useState<InboxItem[]>([]);
  const [unprocessedCount, setUnprocessedCount] = useState(0);
  const [currentView, setCurrentView] = useState<'capture' | 'inbox' | 'processing' | 'daily-review' | 'weekly-review' | 'analytics'>('capture');

  useEffect(() => {
    loadInboxItems();
    loadUnprocessedCount();
    initializeAI();
  }, []);

  const loadInboxItems = async () => {
    try {
      const items = await databaseService.getInboxItems();
      act(() => {
        setInboxItems(items);
      });
    } catch (error) {
      console.error('Failed to load inbox items:', error);
    }
  };

  const loadUnprocessedCount = async () => {
    try {
      const unprocessedItems = await databaseService.getUnprocessedInboxItems();
      act(() => {
        setUnprocessedCount(unprocessedItems.length);
      });
    } catch (error) {
      console.error('Failed to load unprocessed count:', error);
    }
  };

  const initializeAI = async () => {
    try {
      await aiService.initialize();
    } catch (error) {
      console.error('Failed to initialize AI service:', error);
    }
  };

  const handleItemCaptured = (item: InboxItem) => {
    setInboxItems(prev => [item, ...prev]);
    loadUnprocessedCount(); // Update unprocessed count
  };

  // Removed unused function

  return (
    <div className="app">
      <header className="app-header">
        <h1>Lucce</h1>
        <nav className="app-nav">
          <button
            className={currentView === 'capture' ? 'active' : ''}
            onClick={() => setCurrentView('capture')}
          >
            Capture
          </button>
          <button
            className={currentView === 'inbox' ? 'active' : ''}
            onClick={() => setCurrentView('inbox')}
          >
            Inbox ({inboxItems.length})
          </button>
          <button
            className={currentView === 'processing' ? 'active' : ''}
            onClick={() => setCurrentView('processing')}
          >
            Process ({unprocessedCount})
          </button>
          <button
            className={currentView === 'daily-review' ? 'active' : ''}
            onClick={() => setCurrentView('daily-review')}
          >
            Daily Review
          </button>
          <button
            className={currentView === 'weekly-review' ? 'active' : ''}
            onClick={() => setCurrentView('weekly-review')}
          >
            Weekly Review
          </button>
          <button
            className={currentView === 'analytics' ? 'active' : ''}
            onClick={() => setCurrentView('analytics')}
          >
            Analytics
          </button>
        </nav>
      </header>

      <main className="app-main">
        {currentView === 'capture' && (
          <CaptureInterface
            databaseService={databaseService}
            onItemCaptured={handleItemCaptured}
          />
        )}

        {currentView === 'inbox' && (
          <div className="inbox-view">
            <h2>Inbox Items</h2>
            {inboxItems.length === 0 ? (
              <p className="empty-state">No items in inbox</p>
            ) : (
              <div className="inbox-list">
                {inboxItems.map((item) => (
                  <div key={item.id} className="inbox-item">
                    <div className="item-content">{item.content}</div>
                    <div className="item-meta">
                      <span className="item-source">{item.source}</span>
                      <span className="item-date">
                        {item.createdAt.toLocaleString()}
                      </span>
                      {item.aiSuggestions && (
                        <span className="ai-processed">AI Processed</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {currentView === 'processing' && (
          <ProcessingInterface
            databaseService={databaseService}
            aiService={aiService}
          />
        )}

        {currentView === 'daily-review' && (
          <DailyReviewInterface
            databaseService={databaseService}
            reviewService={reviewService}
          />
        )}

        {currentView === 'weekly-review' && (
          <WeeklyReviewDashboard
            databaseService={databaseService}
            reviewService={reviewService}
          />
        )}

        {currentView === 'analytics' && (
          <AnalyticsDashboard
            databaseService={databaseService}
            reviewService={reviewService}
          />
        )}
      </main>
    </div>
  );
}

export default App;
