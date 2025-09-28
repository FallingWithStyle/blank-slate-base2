import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { PerformanceMonitor, usePerformanceMetrics } from '@/performance/PerformanceMonitor';
import { PerformanceProvider } from '@/performance/PerformanceProvider';

// Mock performance API
const mockPerformance = {
  now: jest.fn(() => Date.now()),
  getEntriesByType: jest.fn((type) => {
    if (type === 'paint') {
      return [
        { name: 'first-contentful-paint', startTime: 1000 },
        { name: 'largest-contentful-paint', startTime: 2000 }
      ];
    }
    if (type === 'navigation') {
      return [{
        responseStart: 100,
        requestStart: 0,
        name: 'navigation'
      }];
    }
    return [];
  }),
  getEntriesByName: jest.fn(() => []),
  mark: jest.fn(),
  measure: jest.fn(),
  clearMarks: jest.fn(),
  clearMeasures: jest.fn(),
  memory: {
    usedJSHeapSize: 50 * 1024 * 1024, // 50MB
    totalJSHeapSize: 100 * 1024 * 1024, // 100MB
    jsHeapSizeLimit: 200 * 1024 * 1024, // 200MB
  },
};

// Apply the mock to window.performance
Object.defineProperty(window, 'performance', {
  value: mockPerformance,
  writable: true,
});

// Also add memory property directly to performance
Object.defineProperty(mockPerformance, 'memory', {
  value: {
    usedJSHeapSize: 50 * 1024 * 1024, // 50MB
    totalJSHeapSize: 100 * 1024 * 1024, // 100MB
    jsHeapSizeLimit: 200 * 1024 * 1024, // 200MB
  },
  writable: true,
});

// Ensure the memory property is enumerable
Object.defineProperty(mockPerformance, 'memory', {
  value: {
    usedJSHeapSize: 50 * 1024 * 1024, // 50MB
    totalJSHeapSize: 100 * 1024 * 1024, // 100MB
    jsHeapSizeLimit: 200 * 1024 * 1024, // 200MB
  },
  writable: true,
  enumerable: true,
  configurable: true,
});

// Mock PerformanceObserver
const mockPerformanceObserver = jest.fn();
mockPerformanceObserver.mockImplementation((callback) => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  takeRecords: jest.fn(() => []),
}));

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Test component to access performance metrics
const TestComponent: React.FC = () => {
  const metrics = usePerformanceMetrics();
  
  return (
    <div>
      <div data-testid="fcp">{metrics?.fcp || 'N/A'}</div>
      <div data-testid="lcp">{metrics?.lcp || 'N/A'}</div>
      <div data-testid="fid">{metrics?.fid || 'N/A'}</div>
      <div data-testid="cls">{metrics?.cls || 'N/A'}</div>
      <div data-testid="memory">{metrics?.memoryUsage || 'N/A'}</div>
    </div>
  );
};

describe('PerformanceMonitor', () => {
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock performance API
    Object.defineProperty(window, 'performance', {
      value: mockPerformance,
      writable: true,
    });
    
    // Mock PerformanceObserver
    Object.defineProperty(window, 'PerformanceObserver', {
      value: mockPerformanceObserver,
      writable: true,
    });
  });

  describe('Performance Metrics Collection', () => {
    it('should collect Core Web Vitals metrics', async () => {
      // Mock paint entries
      mockPerformance.getEntriesByType.mockReturnValue([
        {
          name: 'first-contentful-paint',
          startTime: 1000,
          entryType: 'paint',
        },
        {
          name: 'largest-contentful-paint',
          startTime: 2000,
          entryType: 'largest-contentful-paint',
        },
      ]);

      render(
        <PerformanceProvider>
          <PerformanceMonitor />
          <TestComponent />
        </PerformanceProvider>
      );

      // Wait for the metrics to be collected
      await screen.findByTestId('fcp');
      
      expect(screen.getByTestId('fcp')).toHaveTextContent('1000');
      expect(screen.getByTestId('lcp')).toHaveTextContent('2000');
    });

    it('should collect memory usage metrics', async () => {
      render(
        <PerformanceProvider>
          <PerformanceMonitor />
          <TestComponent />
        </PerformanceProvider>
      );

      // Wait for the metrics to be collected
      await screen.findByTestId('memory');
      
      expect(screen.getByTestId('memory')).toHaveTextContent('50');
    });

    it('should handle missing performance API gracefully', () => {
      // Remove performance API
      Object.defineProperty(window, 'performance', {
        value: undefined,
        writable: true,
      });

      render(
        <PerformanceProvider>
          <PerformanceMonitor />
          <TestComponent />
        </PerformanceProvider>
      );

      expect(screen.getByTestId('fcp')).toHaveTextContent('N/A');
      expect(screen.getByTestId('memory')).toHaveTextContent('N/A');
    });

    it('should handle missing memory API gracefully', () => {
      // Mock performance without memory
      const performanceWithoutMemory = {
        ...mockPerformance,
        memory: undefined,
      };

      Object.defineProperty(window, 'performance', {
        value: performanceWithoutMemory,
        writable: true,
      });

      render(
        <PerformanceProvider>
          <PerformanceMonitor />
          <TestComponent />
        </PerformanceProvider>
      );

      expect(screen.getByTestId('memory')).toHaveTextContent('N/A');
    });
  });

  describe('Performance Alerts', () => {
    it('should alert on slow First Contentful Paint', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Mock slow FCP
      mockPerformance.getEntriesByType.mockReturnValue([
        {
          name: 'first-contentful-paint',
          startTime: 3000, // 3 seconds - slow
          entryType: 'paint',
        },
      ]);

      render(
        <PerformanceProvider>
          <PerformanceMonitor />
        </PerformanceProvider>
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        'First Contentful Paint is slow:',
        3000
      );

      consoleSpy.mockRestore();
    });

    it('should alert on high memory usage', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      
      // Mock high memory usage
      const highMemoryPerformance = {
        ...mockPerformance,
        memory: {
          ...mockPerformance.memory,
          usedJSHeapSize: 150 * 1024 * 1024, // 150MB - high
        },
      };

      Object.defineProperty(window, 'performance', {
        value: highMemoryPerformance,
        writable: true,
      });

      render(
        <PerformanceProvider>
          <PerformanceMonitor />
        </PerformanceProvider>
      );

      expect(consoleSpy).toHaveBeenCalledWith(
        'High memory usage:',
        150
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Performance Budgets', () => {
    it('should track performance against budgets', () => {
      const mockOnBudgetExceeded = jest.fn();
      
      render(
        <PerformanceProvider onBudgetExceeded={mockOnBudgetExceeded}>
          <PerformanceMonitor />
        </PerformanceProvider>
      );

      // Simulate budget exceeded
      act(() => {
        // Trigger budget check
        jest.advanceTimersByTime(1000);
      });

      // Budget checks should be called
      expect(mockOnBudgetExceeded).toHaveBeenCalled();
    });
  });

  describe('Performance Observer Integration', () => {
    it('should observe paint entries', () => {
      render(
        <PerformanceProvider>
          <PerformanceMonitor />
        </PerformanceProvider>
      );

      expect(mockPerformanceObserver).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });

    it('should observe largest contentful paint', () => {
      render(
        <PerformanceProvider>
          <PerformanceMonitor />
        </PerformanceProvider>
      );

      expect(mockPerformanceObserver).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });
  });

  describe('Cleanup', () => {
    it('should cleanup observers on unmount', () => {
      const mockDisconnect = jest.fn();
      mockPerformanceObserver.mockImplementation((callback) => ({
        observe: jest.fn(),
        disconnect: mockDisconnect,
        takeRecords: jest.fn(() => []),
      }));

      const { unmount } = render(
        <PerformanceProvider>
          <PerformanceMonitor />
        </PerformanceProvider>
      );

      unmount();

      expect(mockDisconnect).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle observer errors gracefully', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      // Mock observer that throws
      mockPerformanceObserver.mockImplementation(() => {
        throw new Error('Observer error');
      });

      expect(() => {
        render(
          <PerformanceProvider>
            <PerformanceMonitor />
          </PerformanceProvider>
        );
      }).not.toThrow();

      consoleSpy.mockRestore();
    });
  });
});
