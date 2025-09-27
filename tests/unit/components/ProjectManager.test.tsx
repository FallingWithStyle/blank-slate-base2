import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ProjectManager } from '../../../src/components/ProjectManager';
import { BrowserDatabaseService } from '../../../src/services/browserDatabase';
import { Project, GTDItem } from '../../../src/types';

// Mock the database service
jest.mock('../../../src/services/browserDatabase');

describe('ProjectManager', () => {
  let mockDatabaseService: jest.Mocked<BrowserDatabaseService>;

  beforeEach(() => {
    mockDatabaseService = {
      getProjects: jest.fn(),
      getProject: jest.fn(),
      createProject: jest.fn(),
      updateProject: jest.fn(),
      deleteProject: jest.fn(),
      getProjectActions: jest.fn(),
      getNextActions: jest.fn(),
      getWaitingFor: jest.fn(),
      getSomedayMaybe: jest.fn(),
      getReference: jest.fn(),
      getGTDItemsByCategory: jest.fn(),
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
    it('should render project list by default', async () => {
      const mockProjects: Project[] = [
        {
          id: '1',
          name: 'Website Redesign',
          description: 'Complete redesign of company website',
          status: 'active',
          createdAt: new Date('2024-01-01'),
          modifiedAt: new Date('2024-01-01'),
        },
        {
          id: '2',
          name: 'Mobile App',
          description: 'Build new mobile application',
          status: 'on-hold',
          createdAt: new Date('2024-01-02'),
          modifiedAt: new Date('2024-01-02'),
        },
      ];

      mockDatabaseService.getProjects.mockResolvedValue(mockProjects);

      await act(async () => {
        render(<ProjectManager />);
      });

      await waitFor(() => {
        expect(screen.getByText('Website Redesign')).toBeInTheDocument();
        expect(screen.getByText('Mobile App')).toBeInTheDocument();
      });
    });

    it('should show create project button', () => {
      render(<ProjectManager />);
      expect(screen.getByText('Create Project')).toBeInTheDocument();
    });
  });

  describe('Project Creation', () => {
    it('should open create project form when button is clicked', () => {
      render(<ProjectManager />);
      
      fireEvent.click(screen.getByText('Create Project'));
      
      expect(screen.getByText('Create New Project')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Project name')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Project description')).toBeInTheDocument();
    });

    it('should create project when form is submitted', async () => {
      const mockProject: Project = {
        id: '1',
        name: 'New Project',
        description: 'New project description',
        status: 'active',
        createdAt: new Date(),
        modifiedAt: new Date(),
      };

      mockDatabaseService.createProject.mockResolvedValue(mockProject);
      mockDatabaseService.getProjects.mockResolvedValue([mockProject]);

      render(<ProjectManager />);

      fireEvent.click(screen.getByText('Create Project'));

      fireEvent.change(screen.getByPlaceholderText('Project name'), {
        target: { value: 'New Project' }
      });

      fireEvent.change(screen.getByPlaceholderText('Project description'), {
        target: { value: 'New project description' }
      });

      fireEvent.click(screen.getByText('Save Project'));

      await waitFor(() => {
        expect(mockDatabaseService.createProject).toHaveBeenCalledWith({
          name: 'New Project',
          description: 'New project description',
          status: 'active',
        });
      });
    });
  });

  describe('Project Editing', () => {
    it('should open edit form when edit button is clicked', async () => {
      const mockProject: Project = {
        id: '1',
        name: 'Website Redesign',
        description: 'Complete redesign of company website',
        status: 'active',
        createdAt: new Date('2024-01-01'),
        modifiedAt: new Date('2024-01-01'),
      };

      mockDatabaseService.getProjects.mockResolvedValue([mockProject]);

      render(<ProjectManager />);

      await waitFor(() => {
        expect(screen.getByText('Website Redesign')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Edit'));

      expect(screen.getByDisplayValue('Website Redesign')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Complete redesign of company website')).toBeInTheDocument();
    });

    it('should update project when edit form is submitted', async () => {
      const mockProject: Project = {
        id: '1',
        name: 'Website Redesign',
        description: 'Complete redesign of company website',
        status: 'active',
        createdAt: new Date('2024-01-01'),
        modifiedAt: new Date('2024-01-01'),
      };

      mockDatabaseService.getProjects.mockResolvedValue([mockProject]);
      mockDatabaseService.updateProject.mockResolvedValue();

      render(<ProjectManager />);

      await waitFor(() => {
        expect(screen.getByText('Website Redesign')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Edit'));

      fireEvent.change(screen.getByDisplayValue('Website Redesign'), {
        target: { value: 'Updated Website Redesign' }
      });

      fireEvent.click(screen.getByText('Save Project'));

      await waitFor(() => {
        expect(mockDatabaseService.updateProject).toHaveBeenCalledWith(
          '1',
          expect.objectContaining({
            name: 'Updated Website Redesign',
          })
        );
      });
    });
  });

  describe('Project Deletion', () => {
    it('should delete project when delete button is clicked and confirmed', async () => {
      const mockProject: Project = {
        id: '1',
        name: 'Website Redesign',
        description: 'Complete redesign of company website',
        status: 'active',
        createdAt: new Date('2024-01-01'),
        modifiedAt: new Date('2024-01-01'),
      };

      mockDatabaseService.getProjects.mockResolvedValue([mockProject]);
      mockDatabaseService.deleteProject.mockResolvedValue();

      // Mock window.confirm
      window.confirm = jest.fn(() => true);

      render(<ProjectManager />);

      await waitFor(() => {
        expect(screen.getByText('Website Redesign')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Delete'));

      expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to delete this project?');
      expect(mockDatabaseService.deleteProject).toHaveBeenCalledWith('1');
    });
  });

  describe('Project Details View', () => {
    it('should show project details when project is clicked', async () => {
      const mockProject: Project = {
        id: '1',
        name: 'Website Redesign',
        description: 'Complete redesign of company website',
        status: 'active',
        createdAt: new Date('2024-01-01'),
        modifiedAt: new Date('2024-01-01'),
      };

      const mockActions: GTDItem[] = [
        {
          id: '1',
          content: 'Create wireframes',
          category: 'next-actions',
          projectId: '1',
          priority: 'high',
          createdAt: new Date(),
          modifiedAt: new Date(),
        },
      ];

      mockDatabaseService.getProjects.mockResolvedValue([mockProject]);
      mockDatabaseService.getProject.mockResolvedValue(mockProject);
      mockDatabaseService.getProjectActions.mockResolvedValue(mockActions);

      render(<ProjectManager />);

      await waitFor(() => {
        expect(screen.getByText('Website Redesign')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Website Redesign'));

      await waitFor(() => {
        expect(screen.getByText('Project Details')).toBeInTheDocument();
        expect(screen.getByText('Create wireframes')).toBeInTheDocument();
      });
    });
  });

  describe('Project Status Management', () => {
    it('should allow changing project status', async () => {
      const mockProject: Project = {
        id: '1',
        name: 'Website Redesign',
        description: 'Complete redesign of company website',
        status: 'active',
        createdAt: new Date('2024-01-01'),
        modifiedAt: new Date('2024-01-01'),
      };

      mockDatabaseService.getProjects.mockResolvedValue([mockProject]);
      mockDatabaseService.updateProject.mockResolvedValue();

      render(<ProjectManager />);

      await waitFor(() => {
        expect(screen.getByText('Website Redesign')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Edit'));

      const statusSelect = screen.getByDisplayValue('Active');
      fireEvent.change(statusSelect, {
        target: { value: 'completed' }
      });

      fireEvent.click(screen.getByText('Save Project'));

      await waitFor(() => {
        expect(mockDatabaseService.updateProject).toHaveBeenCalledWith(
          '1',
          expect.objectContaining({
            status: 'completed',
          })
        );
      });
    });
  });
});
