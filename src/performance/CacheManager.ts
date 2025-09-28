export interface CacheEntry<T = any> {
  data: T;
  timestamp: number;
  ttl?: number;
  lastAccessed: number;
}

export interface CacheStrategy {
  name: string;
  get: (key: string) => any;
  set: (key: string, value: any, ttl?: number) => void;
  delete: (key: string) => void;
  clear: () => void;
}

export interface CacheConfig {
  maxSize?: number;
  defaultTTL?: number;
  strategy?: 'memory' | 'localStorage' | 'sessionStorage' | 'lru';
  strategies?: Record<string, CacheStrategy>;
}

export interface CacheStats {
  memory: {
    size: number;
    hits: number;
    misses: number;
    evictions: number;
  };
  localStorage: {
    size: number;
    hits: number;
    misses: number;
  };
  sessionStorage: {
    size: number;
    hits: number;
    misses: number;
  };
}

export class CacheManager {
  private memoryCache = new Map<string, CacheEntry>();
  private stats: CacheStats = {
    memory: { size: 0, hits: 0, misses: 0, evictions: 0 },
    localStorage: { size: 0, hits: 0, misses: 0 },
    sessionStorage: { size: 0, hits: 0, misses: 0 },
  };
  private config: Required<CacheConfig>;
  private strategies: Map<string, CacheStrategy> = new Map();

  constructor(config: CacheConfig = {}) {
    this.config = {
      maxSize: config.maxSize || 100,
      defaultTTL: config.defaultTTL || 300000, // 5 minutes
      strategy: config.strategy || 'memory',
      strategies: config.strategies || {},
    };

    // Initialize built-in strategies
    this.initializeStrategies();
  }

  private initializeStrategies(): void {
    // Memory strategy
    this.strategies.set('memory', {
      name: 'memory',
      get: (key: string) => this.getFromMemory(key),
      set: (key: string, value: any, ttl?: number) => this.setInMemory(key, value, ttl),
      delete: (key: string) => this.deleteFromMemory(key),
      clear: () => this.clearMemory(),
    });

    // LocalStorage strategy
    this.strategies.set('localStorage', {
      name: 'localStorage',
      get: (key: string) => this.getFromLocalStorage(key),
      set: (key: string, value: any, ttl?: number) => this.setInLocalStorage(key, value, ttl),
      delete: (key: string) => this.deleteFromLocalStorage(key),
      clear: () => this.clearLocalStorage(),
    });

    // SessionStorage strategy
    this.strategies.set('sessionStorage', {
      name: 'sessionStorage',
      get: (key: string) => this.getFromSessionStorage(key),
      set: (key: string, value: any, ttl?: number) => this.setInSessionStorage(key, value, ttl),
      delete: (key: string) => this.deleteFromSessionStorage(key),
      clear: () => this.clearSessionStorage(),
    });

    // LRU strategy (uses memory with LRU eviction)
    this.strategies.set('lru', {
      name: 'lru',
      get: (key: string) => this.getFromMemory(key),
      set: (key: string, value: any, ttl?: number) => this.setInMemoryWithLRU(key, value, ttl),
      delete: (key: string) => this.deleteFromMemory(key),
      clear: () => this.clearMemory(),
    });

    // Add custom strategies
    Object.entries(this.config.strategies).forEach(([name, strategy]) => {
      this.strategies.set(name, strategy);
    });
  }

  private getFromMemory(key: string): any {
    const entry = this.memoryCache.get(key);
    if (!entry) {
      this.stats.memory.misses++;
      return null;
    }

    // Check if expired
    if (this.isExpired(entry)) {
      this.memoryCache.delete(key);
      this.stats.memory.misses++;
      this.stats.memory.size--;
      return null;
    }

    // Update access time
    entry.lastAccessed = Date.now();
    this.stats.memory.hits++;
    return entry.data;
  }

  private setInMemory(key: string, value: any, ttl?: number): void {
    // Check if we need to evict (only if adding a new key)
    if (!this.memoryCache.has(key) && this.memoryCache.size >= this.config.maxSize) {
      this.evictLRU();
    }

    const entry: CacheEntry = {
      data: value,
      timestamp: Date.now(),
      ttl: ttl || this.config.defaultTTL,
      lastAccessed: Date.now(),
    };

    this.memoryCache.set(key, entry);
    this.stats.memory.size = this.memoryCache.size;
  }

  private deleteFromMemory(key: string): void {
    if (this.memoryCache.delete(key)) {
      this.stats.memory.size = this.memoryCache.size;
    }
  }

  private clearMemory(): void {
    this.memoryCache.clear();
    this.stats.memory.size = 0;
  }

  private getFromLocalStorage(key: string): any {
    try {
      const stored = localStorage.getItem(`cache_${key}`);
      if (!stored) {
        this.stats.localStorage.misses++;
        return null;
      }

      const entry: CacheEntry = JSON.parse(stored);
      if (this.isExpired(entry)) {
        localStorage.removeItem(`cache_${key}`);
        this.stats.localStorage.misses++;
        return null;
      }

      this.stats.localStorage.hits++;
      return entry.data;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      this.stats.localStorage.misses++;
      return null;
    }
  }

  private setInLocalStorage(key: string, value: any, ttl?: number): void {
    try {
      const entry: CacheEntry = {
        data: value,
        timestamp: Date.now(),
        ttl: ttl || this.config.defaultTTL,
        lastAccessed: Date.now(),
      };

      localStorage.setItem(`cache_${key}`, JSON.stringify(entry));
      this.updateLocalStorageStats();
    } catch (error) {
      console.error('Error writing to localStorage:', error);
    }
  }

  private deleteFromLocalStorage(key: string): void {
    try {
      localStorage.removeItem(`cache_${key}`);
      this.updateLocalStorageStats();
    } catch (error) {
      console.error('Error deleting from localStorage:', error);
    }
  }

  private clearLocalStorage(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith('cache_')) {
          localStorage.removeItem(key);
        }
      });
      this.stats.localStorage.size = 0;
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  }

  private getFromSessionStorage(key: string): any {
    try {
      const stored = sessionStorage.getItem(`cache_${key}`);
      if (!stored) {
        this.stats.sessionStorage.misses++;
        return null;
      }

      const entry: CacheEntry = JSON.parse(stored);
      if (this.isExpired(entry)) {
        sessionStorage.removeItem(`cache_${key}`);
        this.stats.sessionStorage.misses++;
        return null;
      }

      this.stats.sessionStorage.hits++;
      return entry.data;
    } catch (error) {
      console.error('Error reading from sessionStorage:', error);
      this.stats.sessionStorage.misses++;
      return null;
    }
  }

  private setInSessionStorage(key: string, value: any, ttl?: number): void {
    try {
      const entry: CacheEntry = {
        data: value,
        timestamp: Date.now(),
        ttl: ttl || this.config.defaultTTL,
        lastAccessed: Date.now(),
      };

      sessionStorage.setItem(`cache_${key}`, JSON.stringify(entry));
      this.updateSessionStorageStats();
    } catch (error) {
      console.error('Error writing to sessionStorage:', error);
    }
  }

  private deleteFromSessionStorage(key: string): void {
    try {
      sessionStorage.removeItem(`cache_${key}`);
      this.updateSessionStorageStats();
    } catch (error) {
      console.error('Error deleting from sessionStorage:', error);
    }
  }

  private clearSessionStorage(): void {
    try {
      const keys = Object.keys(sessionStorage);
      keys.forEach(key => {
        if (key.startsWith('cache_')) {
          sessionStorage.removeItem(key);
        }
      });
      this.stats.sessionStorage.size = 0;
    } catch (error) {
      console.error('Error clearing sessionStorage:', error);
    }
  }

  private isExpired(entry: CacheEntry): boolean {
    if (!entry.ttl) return false;
    return Date.now() - entry.timestamp > entry.ttl;
  }

  private updateLocalStorageStats(): void {
    try {
      const keys = Object.keys(localStorage);
      this.stats.localStorage.size = keys.filter(key => key.startsWith('cache_')).length;
    } catch (error) {
      // Ignore errors when updating stats
    }
  }

  private updateSessionStorageStats(): void {
    try {
      const keys = Object.keys(sessionStorage);
      this.stats.sessionStorage.size = keys.filter(key => key.startsWith('cache_')).length;
    } catch (error) {
      // Ignore errors when updating stats
    }
  }

  private evictLRU(): void {
    let oldestKey = '';
    let oldestTime = Infinity;

    for (const [key, entry] of this.memoryCache.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.memoryCache.delete(oldestKey);
      this.stats.memory.evictions++;
      this.stats.memory.size = this.memoryCache.size;
    }
  }

  public get(key: string, options: { strategy?: string } = {}): any {
    const strategyName = options.strategy || this.config.strategy;
    const strategy = this.strategies.get(strategyName);

    if (!strategy) {
      console.warn(`Cache strategy '${strategyName}' not found`);
      return null;
    }

    try {
      return strategy.get(key);
    } catch (error) {
      console.error(`Error getting cache key '${key}':`, error);
      return null;
    }
  }

  public set(key: string, value: any, options: { ttl?: number; strategy?: string } = {}): void {
    const strategyName = options.strategy || this.config.strategy;
    const strategy = this.strategies.get(strategyName);

    if (!strategy) {
      console.warn(`Cache strategy '${strategyName}' not found`);
      return;
    }

    try {
      strategy.set(key, value, options.ttl);
    } catch (error) {
      console.error(`Error setting cache key '${key}':`, error);
    }
  }

  public delete(key: string, options: { strategy?: string } = {}): void {
    const strategyName = options.strategy || this.config.strategy;
    const strategy = this.strategies.get(strategyName);

    if (!strategy) {
      console.warn(`Cache strategy '${strategyName}' not found`);
      return;
    }

    try {
      strategy.delete(key);
    } catch (error) {
      console.error(`Error deleting cache key '${key}':`, error);
    }
  }

  public has(key: string, options: { strategy?: string } = {}): boolean {
    return this.get(key, options) !== null;
  }

  public clear(options: { strategy?: string } = {}): void {
    if (options.strategy) {
      const strategy = this.strategies.get(options.strategy);
      if (strategy) {
        strategy.clear();
      }
    } else {
      // Clear all strategies
      this.strategies.forEach(strategy => strategy.clear());
    }
  }

  public getStats(): CacheStats {
    return { ...this.stats };
  }

  public resetStats(): void {
    this.stats = {
      memory: { size: 0, hits: 0, misses: 0, evictions: 0 },
      localStorage: { size: 0, hits: 0, misses: 0 },
      sessionStorage: { size: 0, hits: 0, misses: 0 },
    };
  }

  public addStrategy(strategy: CacheStrategy): void {
    this.strategies.set(strategy.name, strategy);
  }

  public removeStrategy(name: string): boolean {
    return this.strategies.delete(name);
  }

  public deletePattern(pattern: string): void {
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    const keysToDelete: string[] = [];
    
    // Find keys matching the pattern
    for (const key of this.memoryCache.keys()) {
      if (regex.test(key)) {
        keysToDelete.push(key);
      }
    }
    
    // Delete matching keys
    keysToDelete.forEach(key => this.deleteFromMemory(key));
  }

  private setInMemoryWithLRU(key: string, value: any, ttl?: number): void {
    const now = Date.now();
    const entry: CacheEntry = {
      data: value,
      timestamp: now,
      ttl: ttl || this.config.defaultTTL,
      lastAccessed: now,
    };

    // Check if we need to evict
    if (this.memoryCache.size >= this.config.maxSize) {
      this.evictLRU();
    }

    this.memoryCache.set(key, entry);
    this.stats.memory.size = this.memoryCache.size;
  }

  private evictLRU(): void {
    let oldestKey = '';
    let oldestTime = Date.now();

    for (const [key, entry] of this.memoryCache.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.memoryCache.delete(oldestKey);
      this.stats.memory.evictions++;
    }
  }
}
