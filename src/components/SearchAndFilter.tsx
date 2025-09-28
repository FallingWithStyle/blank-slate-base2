import React, { useState, useEffect, useCallback } from 'react';
import { GTDItem, GTDCategory } from '../types';
import { BrowserDatabaseService } from '../services/browserDatabase';
import './SearchAndFilter.css';

interface SearchAndFilterProps {
  databaseService?: BrowserDatabaseService;
  onResultsChange?: (results: GTDItem[]) => void;
}

interface FilterCriteria {
  searchQuery: string;
  priority: 'all' | 'high' | 'medium' | 'low';
  category: 'all' | GTDCategory;
  context: string;
  tags: string;
}

export const SearchAndFilter: React.FC<SearchAndFilterProps> = ({ 
  databaseService,
  onResultsChange 
}) => {
  const [results, setResults] = useState<GTDItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<FilterCriteria>({
    searchQuery: '',
    priority: 'all',
    category: 'all',
    context: '',
    tags: '',
  });

  // Initialize database service
  const db = databaseService || new BrowserDatabaseService({
    path: 'lucce-db',
    autoBackup: true,
    backupInterval: 24,
  });

  const searchItems = useCallback(async (criteria: FilterCriteria) => {
    setLoading(true);
    try {
      let items: GTDItem[] = [];

      // If we have a search query, use searchItems
      if (criteria.searchQuery.trim()) {
        items = await db.searchItems(criteria.searchQuery);
      } else {
        // If no search query, get all items by category
        if (criteria.category !== 'all') {
          items = await db.getGTDItemsByCategory(criteria.category);
        } else {
          // Get all items by combining all categories
          const [nextActions, waitingFor, somedayMaybe, reference] = await Promise.all([
            db.getNextActions(),
            db.getWaitingFor(),
            db.getSomedayMaybe(),
            db.getReference(),
          ]);
          items = [
            ...(nextActions || []),
            ...(waitingFor || []),
            ...(somedayMaybe || []),
            ...(reference || [])
          ];
        }
      }

      // Apply additional filters using database methods
      let filteredItems = items;

      if (criteria.priority !== 'all') {
        const priorityResults = await db.getItemsByPriority(criteria.priority as 'high' | 'medium' | 'low');
        filteredItems = filteredItems.filter(item => 
          priorityResults.some(result => result.id === item.id)
        );
      }

      if (criteria.context.trim()) {
        const contextResults = await db.getItemsByContext(criteria.context);
        filteredItems = filteredItems.filter(item => 
          contextResults.some(result => result.id === item.id)
        );
      }

      if (criteria.tags.trim()) {
        const tagFilters = criteria.tags.split(',').map(tag => tag.trim());
        const tagResults = await db.getItemsByTags(tagFilters);
        filteredItems = filteredItems.filter(item => 
          tagResults.some(result => result.id === item.id)
        );
      }

      setResults(filteredItems);
      onResultsChange?.(filteredItems);
    } catch (error) {
      console.error('Error searching items:', error);
      setResults([]);
      onResultsChange?.([]);
    } finally {
      setLoading(false);
    }
  }, [db, onResultsChange]);

  useEffect(() => {
    searchItems(filters);
  }, [filters, searchItems]);

  const handleFilterChange = (key: keyof FilterCriteria, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters({
      searchQuery: '',
      priority: 'all',
      category: 'all',
      context: '',
      tags: '',
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'next-actions': return 'bg-blue-100 text-blue-800';
      case 'waiting-for': return 'bg-yellow-100 text-yellow-800';
      case 'someday-maybe': return 'bg-purple-100 text-purple-800';
      case 'reference': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCategoryName = (category: string) => {
    switch (category) {
      case 'next-actions': return 'Next Actions';
      case 'waiting-for': return 'Waiting For';
      case 'someday-maybe': return 'Someday/Maybe';
      case 'reference': return 'Reference';
      default: return category;
    }
  };

  return (
    <div className="search-filter-container">
      <div className="search-header">
        <h1 className="search-title">Search & Filter</h1>
        <p className="search-subtitle">Find and filter your GTD items</p>
      </div>
        
      {/* Search and Filter Controls */}
      <div className="search-controls">
        <div className="controls-grid">
          {/* Search Input */}
          <div className="search-field">
            <label className="field-label">
              Search
            </label>
            <div className="search-input-container">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) => handleFilterChange('searchQuery', e.target.value)}
                placeholder="Search items..."
                className="search-input"
              />
              {filters.searchQuery && (
                <button
                  onClick={() => handleFilterChange('searchQuery', '')}
                  className="clear-search-button"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Priority Filter */}
          <div className="filter-field">
            <label className="field-label">
              Priority
            </label>
            <select
              value={filters.priority}
              onChange={(e) => handleFilterChange('priority', e.target.value)}
              className="filter-select"
            >
              <option value="all">All Priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="filter-field">
            <label className="field-label">
              Category
            </label>
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="filter-select"
            >
              <option value="all">All Categories</option>
              <option value="next-actions">Next Actions</option>
              <option value="waiting-for">Waiting For</option>
              <option value="someday-maybe">Someday/Maybe</option>
              <option value="reference">Reference</option>
            </select>
          </div>

          {/* Context Filter */}
          <div className="filter-field">
            <label className="field-label">
              Context
            </label>
            <input
              type="text"
              value={filters.context}
              onChange={(e) => handleFilterChange('context', e.target.value)}
              placeholder="e.g., @phone, @office"
              className="filter-input"
            />
          </div>

          {/* Tags Filter */}
          <div className="filter-field">
            <label className="field-label">
              Tags
            </label>
            <input
              type="text"
              value={filters.tags}
              onChange={(e) => handleFilterChange('tags', e.target.value)}
              placeholder="e.g., work, urgent"
              className="filter-input"
            />
          </div>
        </div>

        {/* Clear Filters Button */}
        <div className="controls-actions">
          <button
            onClick={handleClearFilters}
            className="clear-filters-button"
          >
            <span className="clear-icon">🗑️</span>
            <span className="clear-label">Clear Filters</span>
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="search-results">
        {/* Results Header */}
        <div className="results-header">
          <h2 className="results-title">
            {loading ? 'Searching...' : `${results.length} item${results.length !== 1 ? 's' : ''} found`}
          </h2>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p className="loading-text">Searching...</p>
          </div>
        )}

        {/* No Results */}
        {!loading && results.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <h3 className="empty-title">No items found</h3>
            <p className="empty-description">Try adjusting your search terms or filters</p>
          </div>
        )}

        {/* Results List */}
        {!loading && results.length > 0 && (
          <div className="results-list">
            {results.map((item) => (
              <div key={item.id} className="result-item">
                <div className="result-content">
                  <p className="result-text">{item.content}</p>
                  
                  <div className="result-tags">
                    <span className={`priority-tag priority-${item.priority}`}>
                      {item.priority}
                    </span>
                    
                    <span className={`category-tag category-${item.category}`}>
                      {formatCategoryName(item.category)}
                    </span>
                    
                    {item.context?.map((ctx, index) => (
                      <span key={index} className="context-tag">
                        {ctx}
                      </span>
                    ))}
                    
                    {item.tags?.map((tag, index) => (
                      <span key={index} className="item-tag">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="result-meta">
                    <span className="result-date">Created: {item.createdAt.toLocaleDateString()}</span>
                    {item.dueDate && (
                      <span className="result-date">Due: {item.dueDate.toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
                Search
              </label>
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) => handleFilterChange('searchQuery', e.target.value)}
                placeholder="Search items..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Priority Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </label>
              <select
                value={filters.priority}
                onChange={(e) => handleFilterChange('priority', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                <option value="next-actions">Next Actions</option>
                <option value="waiting-for">Waiting For</option>
                <option value="someday-maybe">Someday/Maybe</option>
                <option value="reference">Reference</option>
              </select>
            </div>

            {/* Clear Filters Button */}
            <div className="flex items-end">
              <button
                onClick={handleClearFilters}
                className="w-full bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {/* Advanced Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Context
              </label>
              <input
                type="text"
                value={filters.context}
                onChange={(e) => handleFilterChange('context', e.target.value)}
                placeholder="e.g., @phone, @office"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tags
              </label>
              <input
                type="text"
                value={filters.tags}
                onChange={(e) => handleFilterChange('tags', e.target.value)}
                placeholder="e.g., work, urgent"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="space-y-4">
        {/* Results Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-900">
            {loading ? 'Searching...' : `${results.length} item${results.length !== 1 ? 's' : ''} found`}
          </h2>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Searching...</p>
          </div>
        )}

        {/* No Results */}
        {!loading && results.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>No items found matching your search.</p>
            <p className="text-sm">Try adjusting your search terms or filters.</p>
          </div>
        )}

        {/* Results List */}
        {!loading && results.length > 0 && (
          <div className="space-y-3">
            {results.map((item) => (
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
                      
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(item.category)}`}>
                        {formatCategoryName(item.category)}
                      </span>
                      
                      {item.context?.map((ctx, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full"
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

                    <div className="text-sm text-gray-500">
                      <span>Created: {item.createdAt.toLocaleDateString()}</span>
                      {item.dueDate && (
                        <span className="ml-4">Due: {item.dueDate.toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
