import { GTDItem, Project, GTDCategory } from '@/types';

export interface NotionDatabaseSchema {
  name: string;
  properties: {
    [key: string]: {
      type: 'title' | 'rich_text' | 'select' | 'date' | 'checkbox';
      title?: string;
      select?: { options: { name: string; color: string }[] };
    };
  };
}

export interface NotionItem {
  id: string;
  properties: {
    [key: string]: any;
  };
  last_edited_time: string;
  created_time: string;
}

export interface NotionConflict {
  id: string;
  type: 'inbox' | 'gtd' | 'project';
  localVersion: any;
  remoteVersion: any;
  lastModified: Date;
  conflictType: 'content' | 'metadata' | 'deletion';
}

export interface NotionConfig {
  apiKey: string;
  databaseId: string;
  workspaceId: string;
  gtdDatabaseId?: string;
  projectsDatabaseId?: string;
}

export class NotionService {
  private baseUrl = 'https://api.notion.com/v1';
  private retryAttempts = 3;
  private retryDelay = 1000;
  private config: NotionConfig;

  constructor(config: NotionConfig) {
    this.config = config;
    this.validateConfiguration();
  }

  private validateConfiguration(): void {
    if (!this.config.apiKey) {
      throw new Error('Notion API key is required');
    }
    if (!this.config.databaseId) {
      throw new Error('Notion database ID is required');
    }
    if (!this.config.workspaceId) {
      throw new Error('Notion workspace ID is required');
    }
  }

  /**
   * Create a new Notion database with GTD schema
   */
  async createDatabase(schema: NotionDatabaseSchema): Promise<string> {
    this.validateDatabaseSchema(schema);

    const requestBody = {
      parent: { type: 'page_id', page_id: this.config.workspaceId },
      title: [{ type: 'text', text: { content: schema.name } }],
      properties: this.buildNotionProperties(schema.properties)
    };

    const response = await this.makeRequest('/databases', {
      method: 'POST',
      body: JSON.stringify(requestBody)
    });

    return response.id;
  }

  /**
   * Sync a GTD item to Notion
   */
  async syncItem(item: GTDItem, notionId?: string): Promise<string> {
    this.validateGTDItem(item);

    const notionItem = await this.mapToNotion(item);
    
    if (notionId) {
      // Update existing item
      return this.updateNotionItem(notionId, notionItem);
    } else {
      // Create new item
      return this.createNotionItem(notionItem);
    }
  }

  /**
   * Sync a project to Notion
   */
  async syncProject(project: Project, notionId?: string): Promise<string> {
    this.validateProject(project);

    const notionProject = await this.mapProjectToNotion(project);
    
    if (notionId) {
      return this.updateNotionItem(notionId, notionProject);
    } else {
      return this.createNotionItem(notionProject);
    }
  }

  /**
   * Get items from Notion database
   */
  async getNotionItems(databaseId: string): Promise<NotionItem[]> {
    const response = await this.makeRequest(`/databases/${databaseId}/query`, {
      method: 'POST',
      body: JSON.stringify({
        page_size: 100
      })
    });

    return response.results || [];
  }

  /**
   * Map GTD item to Notion format
   */
  async mapToNotion(item: GTDItem): Promise<any> {
    return {
      parent: { database_id: this.config.gtdDatabaseId || this.config.databaseId },
      properties: {
        content: {
          title: [{ text: { content: item.content } }]
        },
        category: {
          select: { name: item.category }
        },
        priority: {
          select: { name: item.priority }
        },
        created_at: {
          date: { start: item.createdAt.toISOString().split('T')[0] }
        },
        modified_at: {
          date: { start: item.modifiedAt.toISOString().split('T')[0] }
        },
        ...(item.tags && {
          tags: {
            multi_select: item.tags.map(tag => ({ name: tag }))
          }
        }),
        ...(item.dueDate && {
          due_date: {
            date: { start: item.dueDate.toISOString().split('T')[0] }
          }
        }),
        ...(item.context && {
          context: {
            multi_select: item.context.map(ctx => ({ name: ctx }))
          }
        })
      }
    };
  }

  /**
   * Map Notion item to GTD format
   */
  async mapFromNotion(notionItem: NotionItem): Promise<GTDItem> {
    const properties = notionItem.properties;
    
    return {
      id: notionItem.id,
      content: this.extractTextFromNotionTitle(properties.content),
      category: properties.category?.select?.name || 'next-actions',
      priority: properties.priority?.select?.name || 'medium',
      createdAt: new Date(notionItem.created_time),
      modifiedAt: new Date(notionItem.last_edited_time),
      dueDate: properties.due_date?.date?.start ? new Date(properties.due_date.date.start) : undefined,
      context: properties.context?.multi_select?.map((item: any) => item.name) || [],
      tags: properties.tags?.multi_select?.map((item: any) => item.name) || []
    };
  }

  /**
   * Sync metadata between local and Notion items
   */
  async syncMetadata(item: GTDItem, notionItem: NotionItem): Promise<void> {
    const localModified = item.modifiedAt.getTime();
    const remoteModified = new Date(notionItem.last_edited_time).getTime();

    if (remoteModified > localModified) {
      // Remote is newer, update local
      const remoteItem = await this.mapFromNotion(notionItem);
      Object.assign(item, remoteItem);
    } else if (localModified > remoteModified) {
      // Local is newer, update remote
      await this.syncItem(item, notionItem.id);
    }
  }

  /**
   * Detect conflicts between local and Notion data
   */
  async detectNotionConflicts(): Promise<NotionConflict[]> {
    // This would implement actual conflict detection logic
    // For now, return empty array as conflicts are detected during sync
    return [];
  }

  /**
   * Resolve a Notion conflict
   */
  async resolveNotionConflict(conflict: NotionConflict): Promise<void> {
    const resolution = {
      properties: {
        content: {
          title: [{ text: { content: conflict.localVersion.content } }]
        },
        conflict_resolved: {
          checkbox: true
        },
        resolution_timestamp: {
          date: { start: new Date().toISOString().split('T')[0] }
        }
      }
    };

    await this.makeRequest(`/pages/${conflict.id}`, {
      method: 'PATCH',
      body: JSON.stringify(resolution)
    });
  }

  /**
   * Merge changes from local and remote versions
   */
  async mergeChanges(local: any, remote: any): Promise<any> {
    // Simple merge strategy - prefer local for content, remote for metadata
    return {
      ...remote,
      content: local.content,
      modifiedAt: new Date()
    };
  }

  /**
   * Create a new Notion item
   */
  private async createNotionItem(item: any): Promise<string> {
    const response = await this.makeRequest('/pages', {
      method: 'POST',
      body: JSON.stringify(item)
    });

    return response.id;
  }

  /**
   * Update an existing Notion item
   */
  private async updateNotionItem(notionId: string, item: any): Promise<string> {
    await this.makeRequest(`/pages/${notionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ properties: item.properties })
    });

    return notionId;
  }

  /**
   * Make authenticated request to Notion API
   */
  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const defaultHeaders = {
      'Authorization': `Bearer ${this.config.apiKey}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28'
    };

    const requestOptions: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers
      }
    };

    let lastError: Error;

    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        const response = await fetch(url, requestOptions);
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt === this.retryAttempts) {
          throw lastError;
        }

        // Wait before retry with exponential backoff
        await new Promise(resolve => 
          setTimeout(resolve, this.retryDelay * Math.pow(2, attempt - 1))
        );
      }
    }

    throw lastError!;
  }

  /**
   * Build Notion properties from schema
   */
  private buildNotionProperties(properties: NotionDatabaseSchema['properties']): any {
    const notionProperties: any = {};

    for (const [key, property] of Object.entries(properties)) {
      switch (property.type) {
        case 'title':
          notionProperties[key] = {
            title: {}
          };
          break;
        case 'rich_text':
          notionProperties[key] = {
            rich_text: {}
          };
          break;
        case 'select':
          notionProperties[key] = {
            select: property.select || { options: [] }
          };
          break;
        case 'date':
          notionProperties[key] = {
            date: {}
          };
          break;
        case 'checkbox':
          notionProperties[key] = {
            checkbox: {}
          };
          break;
      }
    }

    return notionProperties;
  }

  /**
   * Extract text content from Notion title property
   */
  private extractTextFromNotionTitle(titleProperty: any): string {
    if (!titleProperty || !titleProperty.title || !Array.isArray(titleProperty.title)) {
      return '';
    }

    return titleProperty.title
      .map((text: any) => text.text?.content || '')
      .join('');
  }

  /**
   * Map project to Notion format
   */
  private async mapProjectToNotion(project: Project): Promise<any> {
    return {
      parent: { database_id: this.config.projectsDatabaseId || this.config.databaseId },
      properties: {
        name: {
          title: [{ text: { content: project.name } }]
        },
        description: {
          rich_text: project.description ? [{ text: { content: project.description } }] : []
        },
        status: {
          select: { name: project.status }
        },
        created_at: {
          date: { start: project.createdAt.toISOString().split('T')[0] }
        },
        modified_at: {
          date: { start: project.modifiedAt.toISOString().split('T')[0] }
        }
      }
    };
  }

  /**
   * Validate database schema
   */
  private validateDatabaseSchema(schema: NotionDatabaseSchema): void {
    if (!schema.name || schema.name.trim().length === 0) {
      throw new Error('Database name is required');
    }

    if (!schema.properties || Object.keys(schema.properties).length === 0) {
      throw new Error('Database must have at least one property');
    }
  }

  /**
   * Validate GTD item
   */
  private validateGTDItem(item: GTDItem): void {
    if (!item.id || item.id.trim().length === 0) {
      throw new Error('Item ID is required');
    }

    if (!item.content || item.content.trim().length === 0) {
      throw new Error('Item content is required');
    }

    const validCategories: GTDCategory[] = ['next-actions', 'waiting-for', 'someday-maybe', 'reference'];
    if (!validCategories.includes(item.category)) {
      throw new Error(`Invalid category: ${item.category}`);
    }
  }

  /**
   * Validate project
   */
  private validateProject(project: Project): void {
    if (!project.id || project.id.trim().length === 0) {
      throw new Error('Project ID is required');
    }

    if (!project.name || project.name.trim().length === 0) {
      throw new Error('Project name is required');
    }

    const validStatuses = ['active', 'on-hold', 'completed'];
    if (!validStatuses.includes(project.status)) {
      throw new Error(`Invalid project status: ${project.status}`);
    }
  }
}
