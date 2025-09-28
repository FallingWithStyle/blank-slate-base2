import React, { useState, useEffect } from 'react';
import { Project, GTDItem } from '../types';
import { BrowserDatabaseService } from '../services/browserDatabase';
import './ProjectManager.css';

interface ProjectManagerProps {
  databaseService?: BrowserDatabaseService;
}

type ViewMode = 'list' | 'detail' | 'create' | 'edit';

export const ProjectManager: React.FC<ProjectManagerProps> = ({ 
  databaseService 
}) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectActions, setProjectActions] = useState<GTDItem[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'active' as 'active' | 'on-hold' | 'completed',
  });

  // Initialize database service
  const db = databaseService || new BrowserDatabaseService({
    path: 'lucce-db',
    autoBackup: true,
    backupInterval: 24,
  });

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const projectsData = await db.getProjects();
      setProjects(projectsData);
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProjectDetails = async (projectId: string) => {
    try {
      const project = await db.getProject(projectId);
      const actions = await db.getProjectActions(projectId);
      
      if (project) {
        setSelectedProject(project);
        setProjectActions(actions);
        setViewMode('detail');
      }
    } catch (error) {
      console.error('Error loading project details:', error);
    }
  };

  const handleCreateProject = () => {
    setFormData({
      name: '',
      description: '',
      status: 'active',
    });
    setViewMode('create');
  };

  const handleEditProject = (project: Project) => {
    setFormData({
      name: project.name,
      description: project.description || '',
      status: project.status,
    });
    setSelectedProject(project);
    setViewMode('edit');
  };

  const handleDeleteProject = async (project: Project) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        await db.deleteProject(project.id);
        await loadProjects();
        if (selectedProject?.id === project.id) {
          setSelectedProject(null);
          setViewMode('list');
        }
      } catch (error) {
        console.error('Error deleting project:', error);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (viewMode === 'create') {
        await db.createProject(formData);
      } else if (viewMode === 'edit' && selectedProject) {
        await db.updateProject(selectedProject.id, formData);
      }
      
      await loadProjects();
      setViewMode('list');
      setSelectedProject(null);
    } catch (error) {
      console.error('Error saving project:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'on-hold': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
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

  if (viewMode === 'create' || viewMode === 'edit') {
    return (
      <div className="project-form-container">
        <div className="form-header">
          <button
            onClick={() => setViewMode('list')}
            className="back-button"
          >
            <span className="back-icon">←</span>
            <span className="back-label">Back to Projects</span>
          </button>
          <h1 className="form-title">
            {viewMode === 'create' ? 'Create New Project' : 'Edit Project'}
          </h1>
        </div>

        <div className="form-content">
          <form onSubmit={handleSubmit} className="project-form">
            <div className="form-field">
              <label className="field-label">
                Project Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Project name"
                className="field-input"
                required
              />
            </div>

            <div className="form-field">
              <label className="field-label">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Project description"
                className="field-textarea"
                rows={4}
              />
            </div>

            <div className="form-field">
              <label className="field-label">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'on-hold' | 'completed' })}
                className="field-select"
              >
                <option value="active">Active</option>
                <option value="on-hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="form-actions">
              <button type="submit" className="form-button primary">
                Save Project
              </button>
              <button type="button" onClick={() => setViewMode('list')} className="form-button secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (viewMode === 'detail' && selectedProject) {
    return (
      <div className="project-detail-container">
        <div className="detail-header">
          <button
            onClick={() => setViewMode('list')}
            className="back-button"
          >
            <span className="back-icon">←</span>
            <span className="back-label">Back to Projects</span>
          </button>
          <h1 className="detail-title">Project Details</h1>
        </div>

        <div className="detail-content">
          <div className="project-info-card">
            <div className="project-header">
              <h2 className="project-name">{selectedProject.name}</h2>
              <span className={`status-badge status-${selectedProject.status}`}>
                {selectedProject.status}
              </span>
            </div>
            
            <div className="project-details">
              {selectedProject.description && (
                <div className="detail-item">
                  <span className="detail-label">Description</span>
                  <p className="detail-value">{selectedProject.description}</p>
                </div>
              )}

              <div className="detail-item">
                <span className="detail-label">Created</span>
                <span className="detail-value">
                  {selectedProject.createdAt.toLocaleDateString()}
                </span>
              </div>

              <div className="detail-item">
                <span className="detail-label">Last Modified</span>
                <span className="detail-value">
                  {selectedProject.modifiedAt.toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="project-actions">
              <button
                onClick={() => handleEditProject(selectedProject)}
                className="project-action-button edit"
              >
                Edit Project
              </button>
              <button
                onClick={() => handleDeleteProject(selectedProject)}
                className="project-action-button delete"
              >
                Delete Project
              </button>

          <div className="project-actions-card">
            <div className="actions-header">
              <h3 className="actions-title">
                Project Actions ({projectActions.length})
              </h3>
            </div>

            <div className="actions-content">
              {projectActions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📋</div>
                  <h4 className="empty-title">No actions yet</h4>
                  <p className="empty-description">Actions associated with this project will appear here</p>
                </div>
              ) : (
                <div className="action-list">
                  {projectActions.map((action) => (
                    <div key={action.id} className="action-item">
                      <div className="action-content">
                        <p className="action-text">{action.content}</p>
                        
                        <div className="action-tags">
                          <span className={`priority-tag priority-${action.priority}`}>
                            {action.priority}
                          </span>
                          
                          <span className="category-tag">
                            {action.category}
                          </span>

                          {action.context?.map((ctx, index) => (
                            <span key={index} className="context-tag">
                              {ctx}
                            </span>
                          ))}

                          {action.tags?.map((tag, index) => (
                            <span key={index} className="item-tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="project-manager">
      <div className="project-header">
        <div className="header-content">
          <h1 className="project-title">Projects</h1>
          <p className="project-subtitle">Manage your projects and track progress</p>
        </div>
        <button
          onClick={handleCreateProject}
          className="create-button"
        >
          <span className="create-icon">+</span>
          <span className="create-label">Create Project</span>
        </button>
      </div>

      <div className="project-content">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p className="loading-text">Loading projects...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <h3 className="empty-title">No projects yet</h3>
            <p className="empty-description">Create your first project to get started</p>
            <button
              onClick={handleCreateProject}
              className="empty-action-button"
            >
              Create Project
            </button>
          </div>
        ) : (
          <div className="project-grid">
            {projects.map((project) => (
              <div
                key={project.id}
                className="project-card"
                onClick={() => loadProjectDetails(project.id)}
              >
                <div className="project-card-header">
                  <h3 className="project-card-title">{project.name}</h3>
                  <span className={`status-badge status-${project.status}`}>
                    {project.status}
                  </span>
                </div>

                {project.description && (
                  <p className="project-card-description">{project.description}</p>
                )}

                <div className="project-card-footer">
                  <span className="project-date">
                    Created {project.createdAt.toLocaleDateString()}
                  </span>
                  <div className="project-card-actions">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditProject(project);
                      }}
                      className="card-action-button edit"
                    >
                      Edit
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteProject(project);
                      }}
                      className="card-action-button delete"
                    >
                      Delete
                    </button>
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
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Project Management</h1>
        
        <button
          onClick={handleCreateProject}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Create Project
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading projects...</p>
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>No projects yet.</p>
          <p className="text-sm">Click "Create Project" to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div
              key={project.id}
              className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => loadProjectDetails(project.id)}
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{project.name}</h3>
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(project.status)}`}>
                  {project.status}
                </span>
              </div>

              {project.description && (
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                  {project.description}
                </p>
              )}

              <div className="flex justify-between items-center text-sm text-gray-500">
                <span>Created {project.createdAt.toLocaleDateString()}</span>
                <div className="flex space-x-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditProject(project);
                    }}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    Edit
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteProject(project);
                    }}
                    className="text-red-600 hover:text-red-800"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
