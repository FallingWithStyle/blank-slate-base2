import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { GTDBucketManager } from '../../../src/components/GTDBucketManager';
import { BrowserDatabaseService } from '../../../src/services/browserDatabase';
import { GTDItem, Project } from '../../../src/types';

// Mock the database service
jest.mock('../../../src/services/browserDatabase');

describe('GTDBucketManager', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;

  beforeEach(() => {
    mockDatabaseService = {
      getNextActions: jest.fn(),
      getWaitingFor: jest.fn(),
      getSomedayMaybe: jest.fn(),
      getReference: jest.fn(),
      getGTDItemsByCategory: jest.fn(),
      getProjects: jest.fn(),
      createGTDItem: jest.fn(),
      updateGTDItem: jest.fn(),
      deleteGTDItem: jest.fn(),
      searchItems: jest.fn(),
      getItemsByPriority: jest.fn(),
      getItemsByContext: jest.fn(),
      getItemsByTags: jest.fn(),
    } as any;

    (BrowserDatabaseService as jest.Mock).mockImplementation(() => mockDatabaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render all GTD bucket tabs', () => {
      render(<GTDBucketManager />);
      
      expect(screen.getByText('Next Actions')).toBeInTheDocument();
      expect(screen.getByText('Waiting For')).toBeInTheDocument();
      expect(screen.getByText('Someday/Maybe')).toBeInTheDocument();
      expect(screen.getByText('Reference')).toBeInTheDocument();
    });

    it('should show Next Actions by default', async () => {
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

      mockDatabaseService.getNextActions.mockResolvedValue(mockItems);

      await act(async () => {
        render(<GTDBucketManager />);
      });

      await waitFor(() => {
        expect(screen.getByText('Call John about project')).toBeInTheDocument();
      });
    });
  });

  describe('Tab Navigation', () => {
    it('should switch to Waiting For tab when clicked', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Email response from Sarah',
          category: 'waiting-for',
          priority: 'medium',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      // Mock both getNextActions (initial load) and getWaitingFor (tab switch)
      mockDatabaseService.getNextActions.mockResolvedValue([]);
      mockDatabaseService.getWaitingFor.mockResolvedValue(mockItems);
      mockDatabaseService.getProjects.mockResolvedValue([]);

      await act(async () => {
        render(<GTDBucketManager />);
      });

      await act(async () => {
        fireEvent.click(screen.getByText('Waiting For'));
      });

      await waitFor(() => {
        expect(screen.getByText('Email response from Sarah')).toBeInTheDocument();
      });
    });

    it('should switch to Someday/Maybe tab when clicked', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Learn Spanish',
          category: 'someday-maybe',
          priority: 'low',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      // Mock both getNextActions (initial load) and getSomedayMaybe (tab switch)
      mockDatabaseService.getNextActions.mockResolvedValue([]);
      mockDatabaseService.getSomedayMaybe.mockResolvedValue(mockItems);
      mockDatabaseService.getProjects.mockResolvedValue([]);

      await act(async () => {
        render(<GTDBucketManager />);
      });

      await act(async () => {
        fireEvent.click(screen.getByText('Someday/Maybe'));
      });

      await waitFor(() => {
        expect(screen.getByText('Learn Spanish')).toBeInTheDocument();
      });
    });

    it('should switch to Reference tab when clicked', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Meeting notes from Q4',
          category: 'reference',
          priority: 'low',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      // Mock both getNextActions (initial load) and getReference (tab switch)
      mockDatabaseService.getNextActions.mockResolvedValue([]);
      mockDatabaseService.getReference.mockResolvedValue(mockItems);
      mockDatabaseService.getProjects.mockResolvedValue([]);

      await act(async () => {
        render(<GTDBucketManager />);
      });

      await act(async () => {
        fireEvent.click(screen.getByText('Reference'));
      });

      await waitFor(() => {
        expect(screen.getByText('Meeting notes from Q4')).toBeInTheDocument();
      });
    });
  });

  describe('Item Management', () => {
    it('should allow adding new items', async () => {
      const mockItem: GTDItem = {
        id: '1',
        content: 'New action item',
        category: 'next-actions',
        priority: 'medium',
        createdAt: new Date(),
        modifiedAt: new Date(),
      };

      mockDatabaseService.createGTDItem.mockResolvedValue(mockItem);
      mockDatabaseService.getNextActions.mockResolvedValue([mockItem]);

      render(<GTDBucketManager />);

      // Click add button
      fireEvent.click(screen.getByText('Add Item'));

      // Fill in the form
      fireEvent.change(screen.getByPlaceholderText('Enter item content...'), {
        target: { value: 'New action item' }
      });

      // Submit the form
      fireEvent.click(screen.getByText('Save'));

      await waitFor(() => {
        expect(mockDatabaseService.createGTDItem).toHaveBeenCalledWith(
          expect.objectContaining({
            content: 'New action item',
            category: 'next-actions',
          })
        );
      });
    });

    it('should allow editing existing items', async () => {
      const mockItem: GTDItem = {
        id: '1',
        content: 'Call John about project',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date(),
      };

      mockDatabaseService.getNextActions.mockResolvedValue([mockItem]);
      mockDatabaseService.updateGTDItem.mockResolvedValue();

      render(<GTDBucketManager />);

      await waitFor(() => {
        expect(screen.getByText('Call John about project')).toBeInTheDocument();
      });

      // Click edit button
      fireEvent.click(screen.getByText('Edit'));

      // Update the content
      fireEvent.change(screen.getByDisplayValue('Call John about project'), {
        target: { value: 'Call John about updated project' }
      });

      // Save changes
      fireEvent.click(screen.getByText('Save'));

      await waitFor(() => {
        expect(mockDatabaseService.updateGTDItem).toHaveBeenCalledWith(
          '1',
          expect.objectContaining({
            content: 'Call John about updated project',
          })
        );
      });
    });

    it('should allow deleting items', async () => {
      const mockItem: GTDItem = {
        id: '1',
        content: 'Call John about project',
        category: 'next-actions',
        priority: 'high',
        createdAt: new Date(),
        modifiedAt: new Date(),
      };

      mockDatabaseService.getNextActions.mockResolvedValue([mockItem]);
      mockDatabaseService.deleteGTDItem.mockResolvedValue();

      render(<GTDBucketManager />);

      await waitFor(() => {
        expect(screen.getByText('Call John about project')).toBeInTheDocument();
      });

      // Mock window.confirm
      window.confirm = jest.fn(() => true);

      // Click delete button
      fireEvent.click(screen.getByText('Delete'));

      expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to delete this item?');
      expect(mockDatabaseService.deleteGTDItem).toHaveBeenCalledWith('1');
    });
  });

  describe('Priority and Context Display', () => {
    it('should display priority badges correctly', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'High priority item',
          category: 'next-actions',
          priority: 'high',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
        {
          id: '2',
          content: 'Low priority item',
          category: 'next-actions',
          priority: 'low',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.getNextActions.mockResolvedValue(mockItems);

      render(<GTDBucketManager />);

      await waitFor(() => {
        expect(screen.getByText('high')).toBeInTheDocument();
        expect(screen.getByText('low')).toBeInTheDocument();
      });
    });

    it('should display context tags correctly', async () => {
      const mockItems: GTDItem[] = [
        {
          id: '1',
          content: 'Phone call item',
          category: 'next-actions',
          priority: 'high',
          context: ['@phone', '@office'],
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.getNextActions.mockResolvedValue(mockItems);

      render(<GTDBucketManager />);

      await waitFor(() => {
        expect(screen.getByText('@phone')).toBeInTheDocument();
        expect(screen.getByText('@office')).toBeInTheDocument();
      });
    });
  });
});
