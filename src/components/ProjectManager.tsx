import React, { useState, useEffect } from 'react';
import { Project, GTDItem } from '../types';
import { BrowserDatabaseService } from '../services/browserDatabase';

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
      <div className="w-full max-w-4xl mx-auto p-6">
        <div className="mb-6">
          <button
            onClick={() => setViewMode('list')}
            className="text-blue-600 hover:text-blue-800 mb-4"
          >
            ← Back to Projects
          </button>
          <h1 className="text-3xl font-bold text-gray-900">
            {viewMode === 'create' ? 'Create New Project' : 'Edit Project'}
          </h1>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Project Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Project name"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Project description"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'on-hold' | 'completed' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Active</option>
                <option value="on-hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="flex space-x-4">
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Save Project
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="bg-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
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
      <div className="w-full max-w-6xl mx-auto p-6">
        <div className="mb-6">
          <button
            onClick={() => setViewMode('list')}
            className="text-blue-600 hover:text-blue-800 mb-4"
          >
            ← Back to Projects
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Project Details</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Project Info */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                {selectedProject.name}
              </h2>
              
              <div className="space-y-4">
                <div>
                  <span className="text-sm font-medium text-gray-500">Status</span>
                  <div className="mt-1">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedProject.status)}`}>
                      {selectedProject.status}
                    </span>
                  </div>
                </div>

                {selectedProject.description && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Description</span>
                    <p className="mt-1 text-sm text-gray-900">{selectedProject.description}</p>
                  </div>
                )}

                <div>
                  <span className="text-sm font-medium text-gray-500">Created</span>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedProject.createdAt.toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-500">Last Modified</span>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedProject.modifiedAt.toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex space-x-3">
                <button
                  onClick={() => handleEditProject(selectedProject)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteProject(selectedProject)}
                  className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>

          {/* Project Actions */}
          <div className="lg:col-span-2">
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Project Actions ({projectActions.length})
              </h3>

              {projectActions.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No actions associated with this project yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {projectActions.map((action) => (
                    <div
                      key={action.id}
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="text-gray-900 mb-2">{action.content}</p>
                          
                          <div className="flex flex-wrap gap-2">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(action.priority)}`}>
                              {action.priority}
                            </span>
                            
                            <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                              {action.category}
                            </span>

                            {action.context?.map((ctx, index) => (
                              <span
                                key={index}
                                className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full"
                              >
                                {ctx}
                              </span>
                            ))}

                            {action.tags?.map((tag, index) => (
                              <span
                                key={index}
                                className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full"
                              >
                                {tag}
                              </span>
                            ))}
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
