import React, { useState, useEffect } from 'react';
import { Project, GTDItem } from '../types';
import { BrowserDatabaseService } from '../services/browserDatabase';
import { Card, CardHeader, CardContent, Button, Text } from '@/design-system';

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
      case 'active': return 'bg-green-100 text-green-800 border-green-200';
      case 'on-hold': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'completed': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  if (viewMode === 'create' || viewMode === 'edit') {
    return (
      <div className="w-full max-w-4xl mx-auto">
        <Card variant="elevated">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => setViewMode('list')}
                variant="secondary"
                className="transition-all duration-200 hover:scale-105 active:scale-95"
              >
                ← Back
              </Button>
              <Text as="h1" size="lg" weight="semibold" className="text-2xl">
                {viewMode === 'create' ? 'Create New Project' : 'Edit Project'}
              </Text>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Project Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter project name"
                  className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground
                           focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                           transition-all duration-200"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter project description"
                  className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground
                           focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                           resize-none transition-all duration-200"
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'on-hold' | 'completed' })}
                  className="w-full px-4 py-3 border border-border rounded-lg bg-background text-foreground
                           focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                           transition-all duration-200"
                >
                  <option value="active">Active</option>
                  <option value="on-hold">On Hold</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  className="flex-1 sm:flex-none transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  Save Project
                </Button>
                <Button
                  type="button"
                  onClick={() => setViewMode('list')}
                  variant="secondary"
                  className="flex-1 sm:flex-none transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (viewMode === 'detail' && selectedProject) {
    return (
      <div className="w-full max-w-6xl mx-auto space-y-6">
        <Card variant="elevated">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => setViewMode('list')}
                variant="secondary"
                className="transition-all duration-200 hover:scale-105 active:scale-95"
              >
                ← Back
              </Button>
              <Text as="h1" size="lg" weight="semibold" className="text-2xl">
                Project Details
              </Text>
            </div>
          </CardHeader>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Project Info */}
          <Card variant="elevated">
            <CardHeader className="border-b border-border">
              <Text as="h2" size="lg" weight="semibold" className="text-xl">
                {selectedProject.name}
              </Text>
            </CardHeader>
            
            <CardContent className="pt-6 space-y-6">
              <div>
                <Text size="sm" color="secondary" className="text-muted-foreground mb-2">Status</Text>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedProject.status)}`}>
                  {selectedProject.status}
                </span>
              </div>

              {selectedProject.description && (
                <div>
                  <Text size="sm" color="secondary" className="text-muted-foreground mb-2">Description</Text>
                  <Text className="text-foreground leading-relaxed">{selectedProject.description}</Text>
                </div>
              )}

              <div>
                <Text size="sm" color="secondary" className="text-muted-foreground mb-2">Created</Text>
                <Text className="text-foreground">
                  {selectedProject.createdAt.toLocaleDateString()}
                </Text>
              </div>

              <div>
                <Text size="sm" color="secondary" className="text-muted-foreground mb-2">Last Modified</Text>
                <Text className="text-foreground">
                  {selectedProject.modifiedAt.toLocaleDateString()}
                </Text>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button
                  onClick={() => handleEditProject(selectedProject)}
                  variant="primary"
                  className="flex-1 transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  Edit
                </Button>
                <Button
                  onClick={() => handleDeleteProject(selectedProject)}
                  variant="tertiary"
                  className="flex-1 transition-all duration-200 hover:scale-105 active:scale-95"
                >
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Project Actions */}
          <div className="lg:col-span-2">
            <Card variant="elevated">
              <CardHeader className="border-b border-border">
                <Text as="h3" size="lg" weight="semibold">
                  Project Actions ({projectActions.length})
                </Text>
              </CardHeader>

              <CardContent className="p-0">
                {projectActions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                    <div className="w-16 h-16 mb-4 rounded-full bg-muted/50 flex items-center justify-center">
                      <span className="text-2xl">📋</span>
                    </div>
                    <Text color="secondary" className="text-lg mb-2">No actions yet</Text>
                    <Text size="sm" color="secondary" className="text-muted-foreground">
                      Actions associated with this project will appear here
                    </Text>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {projectActions.map((action) => (
                      <div key={action.id} className="p-4 hover:bg-muted/50 transition-colors duration-200">
                        <div className="space-y-3">
                          <Text className="text-foreground leading-relaxed">{action.content}</Text>
                          
                          <div className="flex flex-wrap gap-2">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(action.priority)}`}>
                              {action.priority}
                            </span>
                            
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
                              {action.category}
                            </span>

                            {action.context?.map((ctx, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200"
                              >
                                {ctx}
                              </span>
                            ))}

                            {action.tags?.map((tag, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <Card variant="elevated">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <Text as="h1" size="lg" weight="semibold" className="text-2xl mb-1">
                Project Management
              </Text>
              <Text size="sm" color="secondary" className="text-muted-foreground">
                Organize and track your projects
              </Text>
            </div>
            <Button
              onClick={handleCreateProject}
              variant="primary"
              className="transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <span className="mr-2">+</span>
              Create Project
            </Button>
          </div>
        </CardHeader>
      </Card>

      {loading ? (
        <Card variant="elevated">
          <CardContent className="text-center py-16">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <Text color="secondary">Loading projects...</Text>
          </CardContent>
        </Card>
      ) : projects.length === 0 ? (
        <Card variant="elevated">
          <CardContent className="text-center py-16">
            <div className="w-16 h-16 mb-4 mx-auto rounded-full bg-muted/50 flex items-center justify-center">
              <span className="text-2xl">📁</span>
            </div>
            <Text size="lg" weight="semibold" className="mb-2">No projects yet</Text>
            <Text size="sm" color="secondary" className="text-muted-foreground mb-4">
              Create your first project to get started
            </Text>
            <Button
              onClick={handleCreateProject}
              variant="primary"
              className="transition-all duration-200 hover:scale-105 active:scale-95"
            >
              Create Project
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <Card
              key={project.id}
              variant="elevated"
              className="cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-lg active:scale-95"
              onClick={() => loadProjectDetails(project.id)}
            >
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <Text as="h3" size="lg" weight="semibold" className="text-xl text-foreground">
                    {project.name}
                  </Text>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(project.status)}`}>
                    {project.status}
                  </span>
                </div>

                {project.description && (
                  <Text color="secondary" size="sm" className="text-muted-foreground mb-4 line-clamp-3 leading-relaxed">
                    {project.description}
                  </Text>
                )}

                <div className="flex justify-between items-center text-sm text-muted-foreground border-t border-border pt-4">
                  <span>Created {project.createdAt.toLocaleDateString()}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditProject(project);
                      }}
                      className="text-primary hover:text-primary/80 transition-colors duration-200"
                    >
                      Edit
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteProject(project);
                      }}
                      className="text-destructive hover:text-destructive/80 transition-colors duration-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};