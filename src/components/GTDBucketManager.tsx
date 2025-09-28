import React, { useState, useEffect } from 'react';
import { GTDItem, Project } from '../types';
import { BrowserDatabaseService } from '../services/browserDatabase';
import './GTDBucketManager.css';

interface GTDBucketManagerProps {
  databaseService?: BrowserDatabaseService;
}

type ActiveTab = 'next-actions' | 'waiting-for' | 'someday-maybe' | 'reference';

export const GTDBucketManager: React.FC<GTDBucketManagerProps> = ({ 
  databaseService 
}) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('next-actions');
  const [items, setItems] = useState<GTDItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState<GTDItem | null>(null);
  const [formData, setFormData] = useState({
    content: '',
    priority: 'medium' as 'high' | 'medium' | 'low',
    context: '',
    tags: '',
    projectId: '',
  });

  // Initialize database service
  const db = databaseService || new BrowserDatabaseService({
    path: 'lucce-db',
    autoBackup: true,
    backupInterval: 24,
  });

  useEffect(() => {
    const loadDataAsync = async () => {
      try {
        await loadData();
      } catch (error) {
        console.error('Failed to load GTD data:', error);
      }
    };
    loadDataAsync();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      let itemsData: GTDItem[];
      switch (activeTab) {
        case 'next-actions':
          itemsData = await db.getNextActions();
          break;
        case 'waiting-for':
          itemsData = await db.getWaitingFor();
          break;
        case 'someday-maybe':
          itemsData = await db.getSomedayMaybe();
          break;
        case 'reference':
          itemsData = await db.getReference();
          break;
        default:
          itemsData = [];
      }
      setItems(itemsData);
      
      // Load projects for dropdown
      const projectsData = await db.getProjects();
      setProjects(projectsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setShowAddForm(false);
    setEditingItem(null);
  };

  const handleAddItem = () => {
    setShowAddForm(true);
    setEditingItem(null);
    setFormData({
      content: '',
      priority: 'medium',
      context: '',
      tags: '',
      projectId: '',
    });
  };

  const handleEditItem = (item: GTDItem) => {
    setEditingItem(item);
    setShowAddForm(true);
    setFormData({
      content: item.content,
      priority: item.priority,
      context: item.context?.join(', ') || '',
      tags: item.tags?.join(', ') || '',
      projectId: item.projectId || '',
    });
  };

  const handleDeleteItem = async (item: GTDItem) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await db.deleteGTDItem(item.id);
        await loadData();
      } catch (error) {
        console.error('Error deleting item:', error);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const itemData = {
        content: formData.content,
        category: activeTab,
        priority: formData.priority,
        context: formData.context ? formData.context.split(',').map(c => c.trim()) : undefined,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : undefined,
        projectId: formData.projectId || undefined,
      };

      if (editingItem) {
        await db.updateGTDItem(editingItem.id, itemData);
      } else {
        await db.createGTDItem(itemData);
      }

      setShowAddForm(false);
      setEditingItem(null);
      await loadData();
    } catch (error) {
      console.error('Error saving item:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const tabs = [
    { key: 'next-actions' as ActiveTab, label: 'Next Actions' },
    { key: 'waiting-for' as ActiveTab, label: 'Waiting For' },
    { key: 'someday-maybe' as ActiveTab, label: 'Someday/Maybe' },
    { key: 'reference' as ActiveTab, label: 'Reference' },
  ];

  return (
    <div className="gtd-bucket-manager">
      <div className="gtd-header">
        <h1 className="gtd-title">GTD Organization</h1>
        <p className="gtd-subtitle">Organize your tasks into GTD buckets</p>
      </div>
        
      {/* Tab Navigation */}
      <div className="gtd-tabs">
        <nav className="tab-nav">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => handleTabChange(tab.key)}
              className={`tab-button ${activeTab === tab.key ? 'active' : ''}`}
            >
              <span className="tab-label">{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Add Item Button */}
      <div className="gtd-actions">
        <button
          onClick={handleAddItem}
          className="add-button"
        >
          <span className="add-icon">+</span>
          <span className="add-label">Add Item</span>
        </button>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="form-container">
          <div className="form-header">
            <h3 className="form-title">
              {editingItem ? 'Edit Item' : 'Add New Item'}
            </h3>
          </div>
          <form onSubmit={handleSubmit} className="gtd-form">
            <div className="form-field">
              <label className="field-label">Content</label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Enter item content..."
                className="field-textarea"
                rows={3}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-field">
                <label className="field-label">Priority</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'high' | 'medium' | 'low' })}
                  className="field-select"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="form-field">
                <label className="field-label">Project</label>
                <select
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  className="field-select"
                >
                  <option value="">No Project</option>
                  {projects?.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label className="field-label">Context</label>
                <input
                  type="text"
                  value={formData.context}
                  onChange={(e) => setFormData({ ...formData, context: e.target.value })}
                  placeholder="@phone, @office"
                  className="field-input"
                />
              </div>

              <div className="form-field">
                <label className="field-label">Tags</label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  placeholder="work, urgent"
                  className="field-input"
                />
              </div>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="form-button primary"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingItem(null);
                }}
                className="form-button secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Items List */}
      <div className="gtd-content">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p className="loading-text">Loading...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3 className="empty-title">No items in this category yet</h3>
            <p className="empty-description">Click "Add Item" to get started</p>
          </div>
        ) : (
          <div className="item-list">
            {tabs.map((tab) => (
              items.map((item) => (
                <div
                  key={item.id}
                  className="gtd-item-card"
                >
                  <div className="item-content">
                    <p className="item-text">{item.content}</p>
                    
                    <div className="item-tags">
                      <span className={`priority-tag priority-${item.priority}`}>
                        {item.priority}
                      </span>
                      
                      {item.context?.map((ctx, index) => (
                        <span
                          key={index}
                          className="context-tag"
                        >
                          {ctx}
                        </span>
                      ))}
                      
                      {item.tags?.map((tag, index) => (
                        <span
                          key={index}
                          className="item-tag"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {item.projectId && (
                      <p className="project-link">
                        Project: {projects.find(p => p.id === item.projectId)?.name || 'Unknown'}
                      </p>
                    )}
                  </div>

                  <div className="item-actions">
                    <button
                      onClick={() => handleEditItem(item)}
                      className="action-button edit"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item)}
                      className="action-button delete"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
