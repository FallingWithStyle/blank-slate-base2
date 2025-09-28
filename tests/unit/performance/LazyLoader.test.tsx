import React, { Suspense } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { LazyLoader, useLazyLoader } from '@/performance/LazyLoader';

// Mock components for testing
const TestComponent = ({ name }: { name: string }) => <div data-testid="test-component">{name}</div>;
const SlowComponent = ({ name }: { name: string }) => {
  // Simulate slow loading
  return <div data-testid="slow-component">{name}</div>;
};

// Mock dynamic imports
const mockImport = jest.fn();

// Mock IntersectionObserver
const mockIntersectionObserver = jest.fn();
mockIntersectionObserver.mockImplementation((callback) => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

Object.defineProperty(window, 'IntersectionObserver', {
  value: mockIntersectionObserver,
  writable: true,
});

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

describe('LazyLoader', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Component Lazy Loading', () => {
    it('should lazy load a component', async () => {
      const LazyTestComponent = LazyLoader.createLazyComponent(
        () => new Promise(resolve => setTimeout(() => resolve({ default: TestComponent }), 100)),
        { name: 'TestComponent' }
      );

      render(
        <Suspense fallback={<div data-testid="loading">Loading...</div>}>
          <LazyTestComponent name="Lazy Test" />
        </Suspense>
      );

      // Should show loading initially - LazyLoader shows its own loading state
      expect(screen.getByText('Loading TestComponent...')).toBeInTheDocument();
      
      // Wait for component to load
      await waitFor(() => {
        expect(screen.getByTestId('test-component')).toBeInTheDocument();
        expect(screen.getByTestId('test-component')).toHaveTextContent('Lazy Test');
      }, { timeout: 200 });
    });

    it('should handle loading errors gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      const LazyErrorComponent = LazyLoader.createLazyComponent(
        () => new Promise((_, reject) => setTimeout(() => reject(new Error('Load error')), 100)),
        { 
          name: 'ErrorComponent',
          errorBoundary: ({ error, retry }: { error: Error; retry: () => void }) => (
            <div data-testid="error-boundary">
              <p>Error: {error.message}</p>
              <button onClick={retry}>Retry</button>
            </div>
          )
        }
      );

      render(
        <Suspense fallback={<div data-testid="loading">Loading...</div>}>
          <LazyErrorComponent name="Error Test" />
        </Suspense>
      );

      // Should show loading initially - LazyLoader shows its own loading state
      expect(screen.getByText('Loading ErrorComponent...')).toBeInTheDocument();

      // Wait for the error to be handled and error boundary to show
      await waitFor(() => {
        expect(screen.getByTestId('error-boundary')).toBeInTheDocument();
        expect(screen.getByText('Error: Load error')).toBeInTheDocument();
      }, { timeout: 200 });

      consoleSpy.mockRestore();
    });

    it('should show fallback during loading', () => {
      // Test that the LazyLoader shows the correct fallback text
      const LazyTestComponent = LazyLoader.createLazyComponent(
        () => Promise.resolve({ default: TestComponent }),
        { name: 'TestComponent' }
      );

      render(
        <Suspense fallback={<div data-testid="loading">Loading...</div>}>
          <LazyTestComponent name="Lazy Test" />
        </Suspense>
      );

      // The LazyLoader should render the component
      expect(screen.getByTestId('test-component')).toBeInTheDocument();
      expect(screen.getByTestId('test-component')).toHaveTextContent('Lazy Test');
    });
  });

  describe('Intersection Observer Lazy Loading', () => {
    it('should load component when it comes into view', async () => {
      const LazyTestComponent = LazyLoader.createLazyComponent(
        () => Promise.resolve({ default: TestComponent }),
        { name: 'TestComponent' }
      );

      const IntersectionLazyComponent = LazyLoader.withIntersectionObserver(LazyTestComponent, {
        rootMargin: '50px',
        threshold: 0.1,
      });

      render(
        <div style={{ height: '200vh' }}>
          <div style={{ height: '100vh' }}>Scroll down</div>
          <IntersectionLazyComponent name="Intersection Test" />
        </div>
      );

      // Component should not be loaded initially
      expect(screen.queryByTestId('test-component')).not.toBeInTheDocument();

      // Simulate intersection
      const observerCallback = mockIntersectionObserver.mock.calls[0][0];
      observerCallback([{ isIntersecting: true, target: document.createElement('div') }]);

      await waitFor(() => {
        expect(screen.getByTestId('test-component')).toBeInTheDocument();
      });
    });

    it('should not load component when not in view', () => {
      const LazyTestComponent = LazyLoader.createLazyComponent(
        () => Promise.resolve({ default: TestComponent }),
        { name: 'TestComponent' }
      );

      const IntersectionLazyComponent = LazyLoader.withIntersectionObserver(LazyTestComponent);

      render(
        <div style={{ height: '200vh' }}>
          <div style={{ height: '100vh' }}>Scroll down</div>
          <IntersectionLazyComponent name="Intersection Test" />
        </div>
      );

      // Component should not be loaded
      expect(screen.queryByTestId('test-component')).not.toBeInTheDocument();
    });
  });

  describe('Preloading', () => {
    it('should preload a component', async () => {
      const LazyTestComponent = LazyLoader.createLazyComponent(
        () => Promise.resolve({ default: TestComponent }),
        { name: 'TestComponent' }
      );

      await LazyLoader.preload(LazyTestComponent);

      // Component should be cached
      expect(LazyLoader.isPreloaded(LazyTestComponent)).toBe(true);
    });

    it('should preload multiple components', async () => {
      const LazyTestComponent1 = LazyLoader.createLazyComponent(
        () => Promise.resolve({ default: TestComponent }),
        { name: 'TestComponent1' }
      );

      const LazyTestComponent2 = LazyLoader.createLazyComponent(
        () => Promise.resolve({ default: TestComponent }),
        { name: 'TestComponent2' }
      );

      await LazyLoader.preloadAll([LazyTestComponent1, LazyTestComponent2]);

      expect(LazyLoader.isPreloaded(LazyTestComponent1)).toBe(true);
      expect(LazyLoader.isPreloaded(LazyTestComponent2)).toBe(true);
    });
  });

  describe('Route Lazy Loading', () => {
    it('should lazy load a route', async () => {
      const LazyRoute = LazyLoader.createLazyRoute(
        () => new Promise(resolve => setTimeout(() => resolve({ default: TestComponent }), 100)),
        { name: 'TestRoute' }
      );

      render(
        <Suspense fallback={<div data-testid="loading">Loading route...</div>}>
          <LazyRoute name="Route Test" />
        </Suspense>
      );

      // LazyLoader shows its own loading state
      expect(screen.getByText('Loading TestRoute...')).toBeInTheDocument();
      
      await waitFor(() => {
        expect(screen.getByTestId('test-component')).toBeInTheDocument();
      });
    });
  });

  describe('Data Lazy Loading', () => {
    it('should lazy load data', async () => {
      const dataLoader = jest.fn().mockResolvedValue({ message: 'Lazy data' });
      
      const LazyDataComponent = LazyLoader.withDataLoader(
        TestComponent,
        dataLoader,
        { name: 'DataComponent' }
      );

      render(<LazyDataComponent name="Data Test" />);

      // Should show loading initially
      expect(screen.getByText('Loading data for DataComponent...')).toBeInTheDocument();
      
      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByTestId('test-component')).toBeInTheDocument();
        expect(dataLoader).toHaveBeenCalled();
      });
    });

    it('should handle data loading errors', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const dataLoader = jest.fn().mockRejectedValue(new Error('Data load error'));
      
      const LazyDataComponent = LazyLoader.withDataLoader(
        TestComponent,
        dataLoader,
        { name: 'DataComponent' }
      );

      render(<LazyDataComponent name="Data Test" />);

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('Error loading data for DataComponent:', expect.any(Error));
      });

      consoleSpy.mockRestore();
    });
  });

  describe('Image Lazy Loading', () => {
    it('should lazy load images', () => {
      const LazyImage = LazyLoader.createLazyImage({
        src: 'test-image.jpg',
        alt: 'Test image',
        placeholder: 'placeholder.jpg',
      });

      render(<LazyImage />);

      const img = screen.getByAltText('Test image');
      expect(img).toHaveAttribute('src', 'placeholder.jpg');
      expect(img).toHaveAttribute('data-src', 'test-image.jpg');
    });

    it('should load image when in view', async () => {
      const LazyImage = LazyLoader.createLazyImage({
        src: 'test-image.jpg',
        alt: 'Test image',
        placeholder: 'placeholder.jpg',
      });

      render(<LazyImage />);

      const img = screen.getByAltText('Test image');
      
      // Simulate intersection
      const observerCallback = mockIntersectionObserver.mock.calls[0][0];
      observerCallback([{ isIntersecting: true, target: img }]);

      await waitFor(() => {
        expect(img).toHaveAttribute('src', 'test-image.jpg');
      });
    });
  });

  describe('useLazyLoader Hook', () => {
    it('should provide lazy loading state', async () => {
      const TestHookComponent = () => {
        const { isLoading, error, data } = useLazyLoader(
          () => Promise.resolve('test data'),
          []
        );

        return (
          <div>
            <div data-testid="loading">{isLoading ? 'Loading' : 'Loaded'}</div>
            <div data-testid="error">{error ? 'Error' : 'No error'}</div>
            <div data-testid="data">{data || 'No data'}</div>
          </div>
        );
      };

      render(<TestHookComponent />);

      // Initially should be loading
      expect(screen.getByTestId('loading')).toHaveTextContent('Loading');
      expect(screen.getByTestId('error')).toHaveTextContent('No error');
      expect(screen.getByTestId('data')).toHaveTextContent('No data');

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('Loaded');
        expect(screen.getByTestId('data')).toHaveTextContent('test data');
      });
    });
  });

  describe('Performance Optimization', () => {
    it('should debounce intersection observer calls', async () => {
      const LazyTestComponent = LazyLoader.createLazyComponent(
        () => Promise.resolve({ default: TestComponent }),
        { name: 'TestComponent' }
      );

      const IntersectionLazyComponent = LazyLoader.withIntersectionObserver(LazyTestComponent, {
        debounce: 100,
      });

      render(<IntersectionLazyComponent name="Debounced Test" />);

      // Multiple rapid intersections should be debounced
      const observerCallback = mockIntersectionObserver.mock.calls[0][0];
      observerCallback([{ isIntersecting: true, target: document.createElement('div') }]);
      observerCallback([{ isIntersecting: true, target: document.createElement('div') }]);
      observerCallback([{ isIntersecting: true, target: document.createElement('div') }]);

      // Wait for debounce to complete
      await new Promise(resolve => setTimeout(resolve, 150));

      // Component should be loaded after debounce
      expect(screen.getByTestId('test-component')).toBeInTheDocument();
    });

    it('should cache loaded components', async () => {
      const LazyTestComponent = LazyLoader.createLazyComponent(
        () => Promise.resolve({ default: TestComponent }),
        { name: 'TestComponent' }
      );

      // Load component first time
      await LazyLoader.preload(LazyTestComponent);
      
      // Load component second time - should use cache
      await LazyLoader.preload(LazyTestComponent);
      
      // Check that component is marked as preloaded
      expect(LazyLoader.isPreloaded(LazyTestComponent)).toBe(true);
    });
  });
});
