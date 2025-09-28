import React, { useState, useEffect } from 'react';
import { GTDItem, Project } from '../types';
import { BrowserDatabaseService } from '../services/browserDatabase';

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
    <div className="w-full max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">GTD Organization</h1>
        
        {/* Tab Navigation */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => handleTabChange(tab.key)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Add Item Button */}
      <div className="mb-4">
        <button
          onClick={handleAddItem}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Add Item
        </button>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
          <h3 className="text-lg font-medium mb-4">
            {editingItem ? 'Edit Item' : 'Add New Item'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Content
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Enter item content..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'high' | 'medium' | 'low' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Project
                </label>
                <select
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Context (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.context}
                  onChange={(e) => setFormData({ ...formData, context: e.target.value })}
                  placeholder="@phone, @office"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  placeholder="work, urgent"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingItem(null);
                }}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Items List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No items in this category yet.</p>
            <p className="text-sm">Click "Add Item" to get started.</p>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-gray-900 mb-2">{item.content}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(item.priority)}`}>
                      {item.priority}
                    </span>
                    
                    {item.context?.map((ctx, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full"
                      >
                        {ctx}
                      </span>
                    ))}
                    
                    {item.tags?.map((tag, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {item.projectId && (
                    <p className="text-sm text-gray-600">
                      Project: {projects.find(p => p.id === item.projectId)?.name || 'Unknown'}
                    </p>
                  )}
                </div>

                <div className="flex space-x-2 ml-4">
                  <button
                    onClick={() => handleEditItem(item)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
