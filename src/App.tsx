import { useState, useEffect, act } from 'react';
import { BrowserDatabaseService } from '@/services/browserDatabase';
import { CaptureInterface } from '@/components/CaptureInterface';
import { InboxItem } from '@/types';
import './App.css';

function App() {
  const [databaseService] = useState(() => 
    new BrowserDatabaseService({
      path: './database/lucce.db',
      autoBackup: true,
      backupInterval: 24,
    })
  );

  const [inboxItems, setInboxItems] = useState<InboxItem[]>([]);
  const [currentView, setCurrentView] = useState<'capture' | 'inbox'>('capture');

  useEffect(() => {
    loadInboxItems();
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

  const handleItemCaptured = (item: InboxItem) => {
    setInboxItems(prev => [item, ...prev]);
  };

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
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
