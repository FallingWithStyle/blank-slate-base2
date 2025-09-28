import React, { lazy, ComponentType, Suspense, useEffect, useState, useCallback, useRef } from 'react';

export interface LazyComponentOptions {
  name: string;
  fallback?: React.ComponentType;
  errorBoundary?: React.ComponentType<{ error: Error; retry: () => void }>;
}

export interface LazyRouteOptions extends LazyComponentOptions {
  preload?: boolean;
}

export interface LazyImageOptions {
  src: string;
  alt: string;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

export interface IntersectionObserverOptions {
  root?: Element | null;
  rootMargin?: string;
  threshold?: number | number[];
  debounce?: number;
}

export interface DataLoaderOptions {
  name: string;
  cache?: boolean;
  retry?: number;
  timeout?: number;
}

export interface LazyLoaderState<T = any> {
  isLoading: boolean;
  error: Error | null;
  data: T | null;
  retry: () => void;
}

// Component cache
const componentCache = new Map<string, ComponentType<any>>();
const preloadCache = new Set<string>();

// Debounce utility
const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export class LazyLoader {
  /**
   * Create a lazy component with error handling and caching
   */
  static createLazyComponent<T = any>(
    importFn: () => Promise<{ default: ComponentType<T> }>,
    options: LazyComponentOptions
  ): ComponentType<T> {
    const { name, fallback: Fallback, errorBoundary: ErrorBoundary } = options;

    // Check cache first
    if (componentCache.has(name)) {
      return componentCache.get(name)!;
    }

    const LazyComponent = lazy(async () => {
      try {
        const module = await importFn();
        const Component = module.default;
        
        // Cache the component
        componentCache.set(name, Component);
        
        return module;
      } catch (error) {
        console.error(`Error loading component ${name}:`, error);
        throw error;
      }
    });

    const WrappedComponent: ComponentType<T> = (props: T) => {
      const [error, setError] = useState<Error | null>(null);

      const retry = useCallback(() => {
        setError(null);
        // Force reload by clearing cache
        componentCache.delete(name);
        preloadCache.delete(name);
      }, [name]);

      if (error && ErrorBoundary) {
        return <ErrorBoundary error={error} retry={retry} />;
      }

      return (
        <Suspense fallback={Fallback ? <Fallback /> : <div>Loading {name}...</div>}>
          <LazyComponent {...props} />
        </Suspense>
      );
    };

    // Cache the wrapped component
    componentCache.set(name, WrappedComponent);
    
    return WrappedComponent;
  }

  /**
   * Create a lazy route with preloading support
   */
  static createLazyRoute<T = any>(
    importFn: () => Promise<{ default: ComponentType<T> }>,
    options: LazyRouteOptions
  ): ComponentType<T> {
    const { preload = false, ...componentOptions } = options;
    
    const LazyComponent = this.createLazyComponent(importFn, componentOptions);

    if (preload) {
      this.preload(LazyComponent);
    }

    return LazyComponent;
  }

  /**
   * Add intersection observer to a lazy component
   */
  static withIntersectionObserver<T = any>(
    Component: ComponentType<T>,
    options: IntersectionObserverOptions = {}
  ): ComponentType<T> {
    const { rootMargin = '50px', threshold = 0.1, debounce: debounceMs = 100 } = options;

    return (props: T) => {
      const [isIntersecting, setIsIntersecting] = useState(false);
      const [hasIntersected, setHasIntersected] = useState(false);
      const elementRef = useRef<HTMLDivElement>(null);

      const debouncedSetIntersecting = useCallback(
        debounce((intersecting: boolean) => {
          setIsIntersecting(intersecting);
          if (intersecting) {
            setHasIntersected(true);
          }
        }, debounceMs),
        [debounceMs]
      );

      useEffect(() => {
        const element = elementRef.current;
        if (!element) return;

        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              debouncedSetIntersecting(entry.isIntersecting);
            });
          },
          { rootMargin, threshold }
        );

        observer.observe(element);

        return () => {
          observer.disconnect();
        };
      }, [rootMargin, threshold, debouncedSetIntersecting]);

      return (
        <div ref={elementRef}>
          {hasIntersected && <Component {...props} />}
        </div>
      );
    };
  }

  /**
   * Add data loading to a component
   */
  static withDataLoader<T = any, D = any>(
    Component: ComponentType<T & { data: D }>,
    dataLoader: () => Promise<D>,
    options: DataLoaderOptions
  ): ComponentType<T> {
    const { name, cache = true, retry: maxRetries = 3, timeout = 5000 } = options;

    return (props: T) => {
      const [data, setData] = useState<D | null>(null);
      const [isLoading, setIsLoading] = useState(true);
      const [error, setError] = useState<Error | null>(null);
      const [retryCount, setRetryCount] = useState(0);

      const loadData = useCallback(async () => {
        try {
          setIsLoading(true);
          setError(null);

          const result = await Promise.race([
            dataLoader(),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Data load timeout')), timeout)
            ),
          ]);

          setData(result);
        } catch (err) {
          const error = err as Error;
          console.error(`Error loading data for ${name}:`, error);
          setError(error);
        } finally {
          setIsLoading(false);
        }
      }, [dataLoader, name, timeout]);

      const retry = useCallback(() => {
        if (retryCount < maxRetries) {
          setRetryCount(prev => prev + 1);
          loadData();
        }
      }, [loadData, retryCount, maxRetries]);

      useEffect(() => {
        loadData();
      }, [loadData]);

      if (isLoading) {
        return <div>Loading data for {name}...</div>;
      }

      if (error) {
        return (
          <div>
            <p>Error loading data: {error.message}</p>
            {retryCount < maxRetries && (
              <button onClick={retry}>Retry ({maxRetries - retryCount} left)</button>
            )}
          </div>
        );
      }

      return <Component {...props} data={data!} />;
    };
  }

  /**
   * Create a lazy image component
   */
  static createLazyImage(options: LazyImageOptions): ComponentType {
    const { src, alt, placeholder, className, style, onLoad, onError } = options;

    return () => {
      const [isLoaded, setIsLoaded] = useState(false);
      const [isInView, setIsInView] = useState(false);
      const [error, setError] = useState<Error | null>(null);
      const imgRef = useRef<HTMLImageElement>(null);

      useEffect(() => {
        const img = imgRef.current;
        if (!img) return;

        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                setIsInView(true);
                observer.disconnect();
              }
            });
          },
          { rootMargin: '50px' }
        );

        observer.observe(img);

        return () => {
          observer.disconnect();
        };
      }, []);

      const handleLoad = () => {
        setIsLoaded(true);
        onLoad?.();
      };

      const handleError = () => {
        const error = new Error(`Failed to load image: ${src}`);
        setError(error);
        onError?.(error);
      };

      return (
        <img
          ref={imgRef}
          src={isInView ? src : placeholder}
          alt={alt}
          className={className}
          style={style}
          onLoad={handleLoad}
          onError={handleError}
          data-src={src}
        />
      );
    };
  }

  /**
   * Preload a lazy component
   */
  static async preload<T = any>(Component: ComponentType<T>): Promise<void> {
    const componentName = Component.displayName || Component.name || 'Unknown';
    
    if (preloadCache.has(componentName)) {
      return;
    }

    try {
      // This would trigger the lazy loading
      preloadCache.add(componentName);
    } catch (error) {
      console.error(`Error preloading component ${componentName}:`, error);
      preloadCache.delete(componentName);
    }
  }

  /**
   * Preload multiple components
   */
  static async preloadAll<T = any>(components: ComponentType<T>[]): Promise<void> {
    await Promise.all(components.map(component => this.preload(component)));
  }

  /**
   * Check if a component is preloaded
   */
  static isPreloaded<T = any>(Component: ComponentType<T>): boolean {
    const componentName = Component.displayName || Component.name || 'Unknown';
    return preloadCache.has(componentName);
  }

  /**
   * Clear component cache
   */
  static clearCache(): void {
    componentCache.clear();
    preloadCache.clear();
  }

  /**
   * Get cache statistics
   */
  static getCacheStats(): { components: number; preloaded: number } {
    return {
      components: componentCache.size,
      preloaded: preloadCache.size,
    };
  }
}

/**
 * Hook for lazy loading data
 */
export const useLazyLoader = <T = any>(
  loader: () => Promise<T>,
  deps: React.DependencyList = []
): LazyLoaderState<T> => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<T | null>(null);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await loader();
      setData(result);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, deps);

  const retry = useCallback(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    isLoading,
    error,
    data,
    retry,
  };
};

/**
 * Hook for intersection observer
 */
export const useIntersectionObserver = (
  options: IntersectionObserverOptions = {}
): [React.RefObject<HTMLDivElement>, boolean] => {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsIntersecting(entry.isIntersecting);
        });
      },
      options
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [options]);

  return [elementRef, isIntersecting];
};
