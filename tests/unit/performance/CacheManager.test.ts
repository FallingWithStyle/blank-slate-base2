import { CacheManager, CacheConfig, CacheStrategy } from '@/performance/CacheManager';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

// Mock sessionStorage
const sessionStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn(),
};

Object.defineProperty(window, 'sessionStorage', {
  value: sessionStorageMock,
  writable: true,
});

describe('CacheManager', () => {
  let cacheManager: CacheManager;

  beforeEach(() => {
    jest.clearAllMocks();
    // Clear all storage first
    localStorageMock.clear();
    sessionStorageMock.clear();
    // Create fresh cache manager
    cacheManager = new CacheManager();
  });

  describe('Memory Cache', () => {
    it('should store and retrieve data from memory cache', () => {
      const key = 'test-key';
      const data = { message: 'test data' };
      const ttl = 1000; // 1 second

      cacheManager.set(key, data, { ttl, strategy: 'memory' });
      const result = cacheManager.get(key);

      expect(result).toEqual(data);
    });

    it('should return null for expired memory cache entries', (done) => {
      const key = 'expired-key';
      const data = { message: 'expired data' };
      const ttl = 100; // 100ms

      cacheManager.set(key, data, { ttl, strategy: 'memory' });

      setTimeout(() => {
        const result = cacheManager.get(key);
        expect(result).toBeNull();
        done();
      }, 150);
    });

    it('should evict least recently used items when cache is full', () => {
      const config: CacheConfig = {
        maxSize: 2,
        strategy: 'lru',
      };

      const limitedCache = new CacheManager(config);

      // Add 3 items to a cache with max size 2
      limitedCache.set('key1', 'value1', { strategy: 'lru' });
      limitedCache.set('key2', 'value2', { strategy: 'lru' });
      limitedCache.set('key3', 'value3', { strategy: 'lru' });

      // key1 should be evicted
      expect(limitedCache.get('key1', { strategy: 'lru' })).toBeNull();
      expect(limitedCache.get('key2', { strategy: 'lru' })).toBe('value2');
      expect(limitedCache.get('key3', { strategy: 'lru' })).toBe('value3');
    });

    it('should update access time on get operations', () => {
      const key = 'lru-key';
      const data = { message: 'lru data' };

      cacheManager.set(key, data, { strategy: 'memory' });
      
      // Access the item
      cacheManager.get(key);
      
      // Access time should be updated
      const cacheEntry = (cacheManager as any).memoryCache.get(key);
      expect(cacheEntry.lastAccessed).toBeDefined();
    });
  });

  describe('LocalStorage Cache', () => {
    it('should store and retrieve data from localStorage', () => {
      const key = 'local-key';
      const data = { message: 'local data' };
      const ttl = 1000;

      // Mock localStorage.getItem to return the stored data
      const storedData = {
        data,
        timestamp: Date.now(),
        ttl,
      };
      localStorageMock.getItem.mockReturnValue(JSON.stringify(storedData));

      cacheManager.set(key, data, { ttl, strategy: 'localStorage' });
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        `cache_${key}`,
        expect.stringContaining(JSON.stringify(data))
      );

      const result = cacheManager.get(key, { strategy: 'localStorage' });
      expect(result).toEqual(data);
    });

    it('should return null for expired localStorage entries', () => {
      const key = 'expired-local-key';
      const data = { message: 'expired local data' };
      const ttl = 100;

      // Mock expired data
      const expiredData = {
        data,
        timestamp: Date.now() - 200, // 200ms ago
        ttl,
      };
      localStorageMock.getItem.mockReturnValue(JSON.stringify(expiredData));

      const result = cacheManager.get(key, { strategy: 'localStorage' });
      expect(result).toBeNull();
    });

    it('should handle localStorage errors gracefully', () => {
      const key = 'error-key';
      const data = { message: 'error data' };

      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('localStorage error');
      });

      expect(() => {
        cacheManager.set(key, data, { strategy: 'localStorage' });
      }).not.toThrow();
    });
  });

  describe('SessionStorage Cache', () => {
    it('should store and retrieve data from sessionStorage', () => {
      const key = 'session-key';
      const data = { message: 'session data' };
      const ttl = 1000;

      cacheManager.set(key, data, { ttl, strategy: 'sessionStorage' });
      
      expect(sessionStorageMock.setItem).toHaveBeenCalledWith(
        `cache_${key}`,
        expect.stringContaining(JSON.stringify(data))
      );

      // Mock sessionStorage.getItem to return the stored data
      const storedData = {
        data,
        timestamp: Date.now(),
        ttl,
      };
      sessionStorageMock.getItem.mockReturnValue(JSON.stringify(storedData));

      const result = cacheManager.get(key, { strategy: 'sessionStorage' });
      expect(result).toEqual(data);
    });
  });

  describe('Cache Strategies', () => {
    it('should use memory strategy by default', () => {
      const key = 'default-key';
      const data = { message: 'default data' };

      cacheManager.set(key, data);
      const result = cacheManager.get(key);

      expect(result).toEqual(data);
    });

    it('should support custom cache strategies', () => {
      const customStrategy: CacheStrategy = {
        name: 'custom',
        get: jest.fn().mockReturnValue('custom-data'),
        set: jest.fn(),
        delete: jest.fn(),
        clear: jest.fn(),
      };

      const customCacheManager = new CacheManager({
        strategies: { custom: customStrategy },
      });

      const result = customCacheManager.get('custom-key', { strategy: 'custom' });
      expect(result).toBe('custom-data');
      expect(customStrategy.get).toHaveBeenCalledWith('custom-key');
    });
  });

  describe('Cache Operations', () => {
    it('should delete cache entries', () => {
      const key = 'delete-key';
      const data = { message: 'delete data' };

      cacheManager.set(key, data, { strategy: 'memory' });
      expect(cacheManager.get(key)).toEqual(data);

      cacheManager.delete(key);
      expect(cacheManager.get(key)).toBeNull();
    });

    it('should clear all cache entries', () => {
      cacheManager.set('key1', 'value1', { strategy: 'memory' });
      cacheManager.set('key2', 'value2', { strategy: 'memory' });

      cacheManager.clear();

      expect(cacheManager.get('key1')).toBeNull();
      expect(cacheManager.get('key2')).toBeNull();
    });

    it('should check if cache entry exists', () => {
      const key = 'exists-key';
      const data = { message: 'exists data' };

      expect(cacheManager.has(key)).toBe(false);

      cacheManager.set(key, data, { strategy: 'memory' });
      expect(cacheManager.has(key)).toBe(true);

      cacheManager.delete(key);
      expect(cacheManager.has(key)).toBe(false);
    });

    it('should get cache statistics', () => {
      cacheManager.set('key1', 'value1', { strategy: 'memory' });
      cacheManager.set('key2', 'value2', { strategy: 'memory' });

      const stats = cacheManager.getStats();
      
      expect(stats.memory.size).toBe(2);
      expect(stats.memory.hits).toBe(0);
      expect(stats.memory.misses).toBe(0);
    });
  });

  describe('Cache Configuration', () => {
    it('should respect max size configuration', () => {
      const config: CacheConfig = {
        maxSize: 1,
        strategy: 'lru',
      };

      const limitedCache = new CacheManager(config);
      limitedCache.set('key1', 'value1', { strategy: 'lru' });
      limitedCache.set('key2', 'value2', { strategy: 'lru' });

      expect(limitedCache.get('key1', { strategy: 'lru' })).toBeNull();
      expect(limitedCache.get('key2', { strategy: 'lru' })).toBe('value2');
    });

    it('should respect default TTL configuration', (done) => {
      const config: CacheConfig = {
        defaultTTL: 100,
        strategy: 'memory',
      };

      const ttlCache = new CacheManager(config);
      ttlCache.set('ttl-key', 'ttl-value', { strategy: 'memory' });

      setTimeout(() => {
        expect(ttlCache.get('ttl-key')).toBeNull();
        done();
      }, 150);
    });
  });

  describe('Error Handling', () => {
    it('should handle JSON parsing errors', () => {
      localStorageMock.getItem.mockReturnValue('invalid-json');

      const result = cacheManager.get('invalid-key');
      expect(result).toBeNull();
    });

    it('should handle missing cache entries gracefully', () => {
      const result = cacheManager.get('non-existent-key');
      expect(result).toBeNull();
    });

    it('should handle cache strategy errors', () => {
      const errorStrategy: CacheStrategy = {
        name: 'error',
        get: jest.fn().mockImplementation(() => {
          throw new Error('Strategy error');
        }),
        set: jest.fn(),
        delete: jest.fn(),
        clear: jest.fn(),
      };

      const errorCacheManager = new CacheManager({
        strategies: { error: errorStrategy },
      });

      const result = errorCacheManager.get('error-key', { strategy: 'error' });
      expect(result).toBeNull();
    });
  });
});
