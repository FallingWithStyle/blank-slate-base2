import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { SearchAndFilter } from '../../../src/components/SearchAndFilter';
import { BrowserDatabaseService } from '../../../src/services/browserDatabase';
import { GTDItem } from '../../../src/types';

// Mock the database service
jest.mock('../../../src/services/browserDatabase');

describe('SearchAndFilter', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;

  beforeEach(() => {
    const mockItems: GTDItem[] = [
      {
        id: '1',
        content: 'Call John about project',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date(),
        context: ['@phone'],
        tags: ['work']
      },
      {
        id: '2',
        content: 'Review project proposal',
        category: 'next-actions',
        priority: 'medium',
        createdAt: new Date(),
        modifiedAt: new Date(),
        context: ['@office'],
        tags: ['work', 'urgent']
      }
    ];

    mockDatabaseService = {
      searchItems: jest.fn().mockResolvedValue(mockItems),
      getItemsByPriority: jest.fn().mockResolvedValue(mockItems),
      getItemsByContext: jest.fn().mockResolvedValue(mockItems),
      getItemsByTags: jest.fn().mockResolvedValue(mockItems),
      getGTDItemsByCategory: jest.fn().mockResolvedValue(mockItems),
      getNextActions: jest.fn().mockResolvedValue(mockItems),
      getWaitingFor: jest.fn().mockResolvedValue([]),
      getSomedayMaybe: jest.fn().mockResolvedValue([]),
      getReference: jest.fn().mockResolvedValue([]),
      getProjects: jest.fn().mockResolvedValue([]),
      createGTDItem: jest.fn(),
      updateGTDItem: jest.fn(),
      deleteGTDItem: jest.fn(),
    } as any;

    (BrowserDatabaseService as jest.Mock).mockImplementation(() => mockDatabaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render search input and filter controls', () => {
      render(<SearchAndFilter />);
      
      expect(screen.getByPlaceholderText('Search items...')).toBeInTheDocument();
      expect(screen.getByText('Priority')).toBeInTheDocument();
      expect(screen.getByText('Category')).toBeInTheDocument();
      expect(screen.getByText('Context')).toBeInTheDocument();
      expect(screen.getByText('Tags')).toBeInTheDocument();
    });

    it('should show clear filters button', () => {
      render(<SearchAndFilter />);
      expect(screen.getByText('Clear Filters')).toBeInTheDocument();
    });
  });

  describe('Search Functionality', () => {
    it('should search items when search input changes', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Call John about project',
          category: 'next-actions',
          priority: 'high',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.searchItems.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      const searchInput = screen.getByPlaceholderText('Search items...');
      fireEvent.change(searchInput, { target: { value: 'John' } });

      await waitFor(() => {
        expect(mockDatabaseService.searchItems).toHaveBeenCalledWith('John');
      });
    });

    it('should display search results', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Call John about project',
          category: 'next-actions',
          priority: 'high',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.searchItems.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      const searchInput = screen.getByPlaceholderText('Search items...');
      fireEvent.change(searchInput, { target: { value: 'John' } });

      await waitFor(() => {
        expect(screen.getByText('Call John about project')).toBeInTheDocument();
      });
    });

    it('should show no results message when search returns empty', async () => {
      mockDatabaseService.searchItems.mockResolvedValue([]);
      mockDatabaseService.getNextActions.mockResolvedValue([]);
      mockDatabaseService.getWaitingFor.mockResolvedValue([]);
      mockDatabaseService.getSomedayMaybe.mockResolvedValue([]);
      mockDatabaseService.getReference.mockResolvedValue([]);

      render(<SearchAndFilter />);

      const searchInput = screen.getByPlaceholderText('Search items...');
      fireEvent.change(searchInput, { target: { value: 'nonexistent' } });

      await waitFor(() => {
        expect(screen.getByText('No items found matching your search.')).toBeInTheDocument();
      });
    });
  });

  describe('Filter Functionality', () => {
    it('should filter by priority when selected', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'High priority item',
          category: 'next-actions',
          priority: 'high',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.getItemsByPriority.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      const prioritySelect = screen.getByDisplayValue('All Priorities');
      fireEvent.change(prioritySelect, { target: { value: 'high' } });

      await waitFor(() => {
        expect(mockDatabaseService.getItemsByPriority).toHaveBeenCalledWith('high');
      });
    });

    it('should filter by category when selected', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Next action item',
          category: 'next-actions',
          priority: 'high',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.getGTDItemsByCategory.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      const categorySelect = screen.getByDisplayValue('All Categories');
      fireEvent.change(categorySelect, { target: { value: 'next-actions' } });

      await waitFor(() => {
        expect(mockDatabaseService.getGTDItemsByCategory).toHaveBeenCalledWith('next-actions');
      });
    });

    it('should filter by context when entered', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Phone call item',
          category: 'next-actions',
          priority: 'high',
          context: ['@phone'],
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.getItemsByContext.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      const contextInput = screen.getByPlaceholderText('e.g., @phone, @office');
      fireEvent.change(contextInput, { target: { value: '@phone' } });

      await waitFor(() => {
        expect(mockDatabaseService.getItemsByContext).toHaveBeenCalledWith('@phone');
      });
    });

    it('should filter by tags when entered', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Work item',
          category: 'next-actions',
          priority: 'high',
          tags: ['work', 'urgent'],
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.getItemsByTags.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      const tagsInput = screen.getByPlaceholderText('e.g., work, urgent');
      fireEvent.change(tagsInput, { target: { value: 'work' } });

      await waitFor(() => {
        expect(mockDatabaseService.getItemsByTags).toHaveBeenCalledWith(['work']);
      });
    });
  });

  describe('Combined Search and Filter', () => {
    it('should combine search and filter criteria', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'High priority work item',
          category: 'next-actions',
          priority: 'high',
          tags: ['work'],
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.searchItems.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      // Set search term
      const searchInput = screen.getByPlaceholderText('Search items...');
      fireEvent.change(searchInput, { target: { value: 'work' } });

      // Set priority filter
      const prioritySelect = screen.getByDisplayValue('All Priorities');
      fireEvent.change(prioritySelect, { target: { value: 'high' } });

      await waitFor(() => {
        expect(mockDatabaseService.searchItems).toHaveBeenCalledWith('work');
      });
    });
  });

  describe('Clear Filters', () => {
    it('should clear all filters when clear button is clicked', async () => {
      render(<SearchAndFilter />);

      // Set some filters
      const searchInput = screen.getByPlaceholderText('Search items...');
      fireEvent.change(searchInput, { target: { value: 'test' } });

      const prioritySelect = screen.getByDisplayValue('All Priorities');
      fireEvent.change(prioritySelect, { target: { value: 'high' } });

      // Clear filters
      fireEvent.click(screen.getByText('Clear Filters'));

      expect(searchInput).toHaveValue('');
      expect(prioritySelect).toHaveValue('all');
    });
  });

  describe('Result Display', () => {
    it('should display item details correctly', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Call John about project',
          category: 'next-actions',
          priority: 'high',
          context: ['@phone'],
          tags: ['work', 'urgent'],
          createdAt: new Date('2024-01-01'),
          modifiedAt: new Date('2024-01-01'),
        },
      ];

      mockDatabaseService.searchItems.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      const searchInput = screen.getByPlaceholderText('Search items...');
      fireEvent.change(searchInput, { target: { value: 'John' } });

      await waitFor(() => {
        expect(screen.getByText('Call John about project')).toBeInTheDocument();
        expect(screen.getByText('high')).toBeInTheDocument();
        expect(screen.getAllByText('Next Actions')).toHaveLength(3); // One in dropdown, two in results
        expect(screen.getByText('@phone')).toBeInTheDocument();
        expect(screen.getAllByText('work')).toHaveLength(2); // One for each item
        expect(screen.getByText('urgent')).toBeInTheDocument();
      });
    });

    it('should show result count', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Item 1',
          category: 'next-actions',
          priority: 'high',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
        {
          id: '2',
          content: 'Item 2',
          category: 'next-actions',
          priority: 'medium',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.searchItems.mockResolvedValue(mockItems);

      render(<SearchAndFilter />);

      const searchInput = screen.getByPlaceholderText('Search items...');
      fireEvent.change(searchInput, { target: { value: 'item' } });

      await waitFor(() => {
        expect(screen.getByText('2 items found')).toBeInTheDocument();
      });
    });
  });
});
