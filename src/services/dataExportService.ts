import { BrowserDatabaseService } from './browserDatabase';
import { GTDItem, Project, GTDCategory } from '@/types';

export type ExportFormat = 'json' | 'csv' | 'notion';

export interface ExportOptions {
  format: ExportFormat;
  dateRange?: { start: Date; end: Date };
  categories?: GTDCategory[];
  includeArchived?: boolean;
  compression?: boolean;
}

export interface ExportResult {
  success: boolean;
  filePath?: string;
  dataSize: number;
  itemsExported: number;
  errors: string[];
}

export interface ImportResult {
  success: boolean;
  itemsImported: number;
  itemsSkipped: number;
  errors: string[];
  warnings: string[];
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface FieldMapping {
  [sourceField: string]: string;
}

export interface ExportSchedule {
  frequency: 'daily' | 'weekly' | 'monthly';
  time: string;
  format: ExportFormat;
  includeArchived: boolean;
}

export class DataExportService {
  constructor(private databaseService: BrowserDatabaseService) {}

  /**
   * Export data to JSON format
   */
  async exportToJSON(options: ExportOptions): Promise<ExportResult> {
    const result: ExportResult = {
      success: false,
      dataSize: 0,
      itemsExported: 0,
      errors: []
    };

    try {
      const data = await this.databaseService.getData();
      const filteredData = this.filterData(data, options);
      
      let exportData = filteredData;
      
      if (options.compression) {
        exportData = this.compressData(exportData);
      }

      const jsonString = JSON.stringify(exportData, null, 2);
      
      // Check if we're in a browser environment
      if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([jsonString], { type: 'application/json' });
        
        // Create download link
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `lucce-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      result.success = true;
      result.dataSize = jsonString.length;
      result.itemsExported = this.countItems(filteredData);
      result.filePath = `lucce-export-${new Date().toISOString().split('T')[0]}.json`;

    } catch (error) {
      result.errors.push(`JSON export failed: ${error}`);
    }

    return result;
  }

  /**
   * Export data to CSV format
   */
  async exportToCSV(options: ExportOptions): Promise<ExportResult> {
    const result: ExportResult = {
      success: false,
      dataSize: 0,
      itemsExported: 0,
      errors: []
    };

    try {
      const data = await this.databaseService.getData();
      const filteredData = this.filterData(data, options);
      
      const csvContent = this.convertToCSV(filteredData);
      
      // Check if we're in a browser environment
      if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([csvContent], { type: 'text/csv' });
        
        // Create download link
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `lucce-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      result.success = true;
      result.dataSize = csvContent.length;
      result.itemsExported = this.countItems(filteredData);
      result.filePath = `lucce-export-${new Date().toISOString().split('T')[0]}.csv`;

    } catch (error) {
      result.errors.push(`CSV export failed: ${error}`);
    }

    return result;
  }

  /**
   * Export data to Notion format
   */
  async exportToNotion(options: ExportOptions): Promise<ExportResult> {
    const result: ExportResult = {
      success: false,
      dataSize: 0,
      itemsExported: 0,
      errors: []
    };

    try {
      const data = await this.databaseService.getData();
      const filteredData = this.filterData(data, options);
      
      const notionData = this.convertToNotionFormat(filteredData);
      const jsonString = JSON.stringify(notionData, null, 2);
      
      // Check if we're in a browser environment
      if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        const blob = new Blob([jsonString], { type: 'application/json' });
        
        // Create download link
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `lucce-notion-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      result.success = true;
      result.dataSize = jsonString.length;
      result.itemsExported = this.countItems(filteredData);
      result.filePath = `lucce-notion-export-${new Date().toISOString().split('T')[0]}.json`;

    } catch (error) {
      result.errors.push(`Notion export failed: ${error}`);
    }

    return result;
  }

  /**
   * Schedule automatic exports
   */
  async scheduleExport(schedule: ExportSchedule): Promise<void> {
    // Store schedule configuration in localStorage
    const scheduleKey = 'lucce-export-schedule';
    localStorage.setItem(scheduleKey, JSON.stringify(schedule));
    
    // Set up interval based on frequency
    const intervalMs = this.getIntervalMs(schedule.frequency);
    
    setInterval(async () => {
      try {
        const options: ExportOptions = {
          format: schedule.format,
          includeArchived: schedule.includeArchived
        };
        
        switch (schedule.format) {
          case 'json':
            await this.exportToJSON(options);
            break;
          case 'csv':
            await this.exportToCSV(options);
            break;
          case 'notion':
            await this.exportToNotion(options);
            break;
        }
      } catch (error) {
        console.error('Scheduled export failed:', error);
      }
    }, intervalMs);
  }

  /**
   * Import data from JSON format
   */
  async importFromJSON(data: any): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      itemsImported: 0,
      itemsSkipped: 0,
      errors: [],
      warnings: []
    };

    try {
      const validation = await this.validateImportData(data);
      
      if (!validation.isValid) {
        result.errors = validation.errors;
        return result;
      }

      result.warnings = validation.warnings;

      // Import GTD items
      if (data.gtdItems && Array.isArray(data.gtdItems)) {
        for (const item of data.gtdItems) {
          try {
            await this.databaseService.createGTDItem(item);
            result.itemsImported++;
          } catch (error) {
            result.itemsSkipped++;
            result.warnings.push(`Skipped GTD item: ${error}`);
          }
        }
      }

      // Import projects
      if (data.projects && Array.isArray(data.projects)) {
        for (const project of data.projects) {
          try {
            await this.databaseService.createProject(project);
            result.itemsImported++;
          } catch (error) {
            result.itemsSkipped++;
            result.warnings.push(`Skipped project: ${error}`);
          }
        }
      }

      result.success = true;

    } catch (error) {
      result.errors.push(`JSON import failed: ${error}`);
    }

    return result;
  }

  /**
   * Import data from CSV format
   */
  async importFromCSV(csvData: string): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      itemsImported: 0,
      itemsSkipped: 0,
      errors: [],
      warnings: []
    };

    try {
      const lines = csvData.trim().split('\n');
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      
      if (headers.length === 0) {
        throw new Error('CSV file is empty');
      }

      for (let i = 1; i < lines.length; i++) {
        try {
          const values = this.parseCSVLine(lines[i]);
          const item = this.mapCSVToGTDItem(headers, values);
          
          await this.databaseService.createGTDItem(item);
          result.itemsImported++;
        } catch (error) {
          result.itemsSkipped++;
          result.warnings.push(`Skipped line ${i + 1}: ${error}`);
        }
      }

      result.success = true;

    } catch (error) {
      result.errors.push(`CSV import failed: ${error}`);
    }

    return result;
  }

  /**
   * Import data from Notion format
   */
  async importFromNotion(data: any): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      itemsImported: 0,
      itemsSkipped: 0,
      errors: [],
      warnings: []
    };

    try {
      if (data.results && Array.isArray(data.results)) {
        for (const notionItem of data.results) {
          try {
            const gtdItem = this.mapNotionToGTDItem(notionItem);
            await this.databaseService.createGTDItem(gtdItem);
            result.itemsImported++;
          } catch (error) {
            result.itemsSkipped++;
            result.warnings.push(`Skipped Notion item: ${error}`);
          }
        }
      }

      result.success = true;

    } catch (error) {
      result.errors.push(`Notion import failed: ${error}`);
    }

    return result;
  }

  /**
   * Validate import data before processing
   */
  async validateImportData(data: any): Promise<ValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Validate GTD items
      if (data.gtdItems && Array.isArray(data.gtdItems)) {
        for (let i = 0; i < data.gtdItems.length; i++) {
          const item = data.gtdItems[i];
          
          if (!item.id || !item.content || !item.category) {
            errors.push(`GTD item ${i + 1}: missing required fields`);
          }
          
          if (item.category && !['next-actions', 'waiting-for', 'someday-maybe', 'reference'].includes(item.category)) {
            errors.push(`GTD item ${i + 1}: invalid category '${item.category}'`);
          }
        }
      }

      // Validate projects
      if (data.projects && Array.isArray(data.projects)) {
        for (let i = 0; i < data.projects.length; i++) {
          const project = data.projects[i];
          
          if (!project.id || !project.name) {
            errors.push(`Project ${i + 1}: missing required fields`);
          }
        }
      }

    } catch (error) {
      errors.push(`Validation failed: ${error}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Transform data to specified format
   */
  async transformData(data: any, format: ExportFormat): Promise<any> {
    switch (format) {
      case 'json':
        return data;
      case 'csv':
        return this.convertToCSV(data);
      case 'notion':
        return this.convertToNotionFormat(data);
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  /**
   * Map fields according to mapping configuration
   */
  async mapFields(data: any, mapping: FieldMapping): Promise<any> {
    const mapped: any = {};
    
    for (const [sourceField, targetField] of Object.entries(mapping)) {
      if (data[sourceField] !== undefined) {
        mapped[targetField] = data[sourceField];
      }
    }
    
    return mapped;
  }

  /**
   * Validate data integrity
   */
  async validateDataIntegrity(data: any): Promise<ValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Check for duplicate IDs
      const allIds: string[] = [];
      
      if (data.gtdItems) {
        data.gtdItems.forEach((item: any) => {
          if (allIds.includes(item.id)) {
            errors.push(`Duplicate GTD item ID: ${item.id}`);
          }
          allIds.push(item.id);
        });
      }
      
      if (data.projects) {
        data.projects.forEach((project: any) => {
          if (allIds.includes(project.id)) {
            errors.push(`Duplicate project ID: ${project.id}`);
          }
          allIds.push(project.id);
        });
      }

      // Check for orphaned references
      if (data.gtdItems && data.projects) {
        const projectIds = new Set(data.projects.map((p: any) => p.id));
        data.gtdItems.forEach((item: any) => {
          if (item.projectId && !projectIds.has(item.projectId)) {
            warnings.push(`GTD item '${item.id}' references non-existent project '${item.projectId}'`);
          }
        });
      }

    } catch (error) {
      errors.push(`Integrity check failed: ${error}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Filter data based on export options
   */
  private filterData(data: any, options: ExportOptions): any {
    let filtered = { ...data };

    // Filter by date range
    if (options.dateRange) {
      const { start, end } = options.dateRange;
      
      if (filtered.gtdItems) {
        filtered.gtdItems = filtered.gtdItems.filter((item: any) => {
          const itemDate = new Date(item.createdAt);
          return itemDate >= start && itemDate <= end;
        });
      }
    }

    // Filter by categories
    if (options.categories && options.categories.length > 0) {
      if (filtered.gtdItems) {
        filtered.gtdItems = filtered.gtdItems.filter((item: any) => 
          options.categories!.includes(item.category)
        );
      }
    }

    // Filter archived items
    if (!options.includeArchived) {
      if (filtered.gtdItems) {
        filtered.gtdItems = filtered.gtdItems.filter((item: any) => 
          !item.tags?.includes('archived')
        );
      }
    }

    return filtered;
  }

  /**
   * Convert data to CSV format
   */
  private convertToCSV(data: any): string {
    const headers = ['id', 'content', 'category', 'priority', 'createdAt', 'modifiedAt'];
    const rows = [headers.join(',')];

    if (data.gtdItems) {
      data.gtdItems.forEach((item: any) => {
        const row = headers.map(header => {
          const value = item[header] || '';
          return `"${String(value).replace(/"/g, '""')}"`;
        });
        rows.push(row.join(','));
      });
    }

    return rows.join('\n');
  }

  /**
   * Convert data to Notion format
   */
  private convertToNotionFormat(data: any): any {
    return {
      results: data.gtdItems?.map((item: any) => ({
        id: item.id,
        properties: {
          content: { title: [{ text: { content: item.content } }] },
          category: { select: { name: item.category } },
          priority: { select: { name: item.priority } }
        },
        created_time: item.createdAt,
        last_edited_time: item.modifiedAt
      })) || []
    };
  }

  /**
   * Compress data by removing unnecessary fields
   */
  private compressData(data: any): any {
    const compressed = { ...data };
    
    if (compressed.gtdItems) {
      compressed.gtdItems = compressed.gtdItems.map((item: any) => ({
        id: item.id,
        content: item.content,
        category: item.category,
        priority: item.priority,
        createdAt: item.createdAt,
        modifiedAt: item.modifiedAt
      }));
    }
    
    return compressed;
  }

  /**
   * Count total items in data
   */
  private countItems(data: any): number {
    let count = 0;
    if (data.inboxItems) count += data.inboxItems.length;
    if (data.gtdItems) count += data.gtdItems.length;
    if (data.projects) count += data.projects.length;
    return count;
  }

  /**
   * Get interval milliseconds based on frequency
   */
  private getIntervalMs(frequency: string): number {
    switch (frequency) {
      case 'daily':
        return 24 * 60 * 60 * 1000;
      case 'weekly':
        return 7 * 24 * 60 * 60 * 1000;
      case 'monthly':
        return 30 * 24 * 60 * 60 * 1000;
      default:
        return 24 * 60 * 60 * 1000;
    }
  }

  /**
   * Parse CSV line handling quoted values
   */
  private parseCSVLine(line: string): string[] {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++; // Skip next quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    values.push(current.trim());
    return values;
  }

  /**
   * Map CSV values to GTD item
   */
  private mapCSVToGTDItem(headers: string[], values: string[]): GTDItem {
    const item: any = {};
    
    headers.forEach((header, index) => {
      const value = values[index] || '';
      
      switch (header.toLowerCase()) {
        case 'id':
          item.id = value;
          break;
        case 'content':
          item.content = value;
          break;
        case 'category':
          item.category = value;
          break;
        case 'priority':
          item.priority = value;
          break;
        case 'createdat':
          item.createdAt = new Date(value);
          break;
        case 'modifiedat':
          item.modifiedAt = new Date(value);
          break;
      }
    });
    
    // Set defaults for required fields
    if (!item.id) item.id = `imported-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    if (!item.category) item.category = 'next-actions';
    if (!item.priority) item.priority = 'medium';
    if (!item.createdAt) item.createdAt = new Date();
    if (!item.modifiedAt) item.modifiedAt = new Date();
    
    return item as GTDItem;
  }

  /**
   * Map Notion item to GTD item
   */
  private mapNotionToGTDItem(notionItem: any): GTDItem {
    return {
      id: notionItem.id,
      content: this.extractNotionTitle(notionItem.properties.content),
      category: notionItem.properties.category?.select?.name || 'next-actions',
      priority: notionItem.properties.priority?.select?.name || 'medium',
      createdAt: new Date(notionItem.created_time),
      modifiedAt: new Date(notionItem.last_edited_time)
    };
  }

  /**
   * Extract text content from Notion title property
   */
  private extractNotionTitle(titleProperty: any): string {
    if (!titleProperty || !titleProperty.title || !Array.isArray(titleProperty.title)) {
      return '';
    }
    
    return titleProperty.title
      .map((text: any) => text.text?.content || '')
      .join('');
  }
}
