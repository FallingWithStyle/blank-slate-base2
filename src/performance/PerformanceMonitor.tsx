import React, { useEffect, useState, useCallback } from 'react';
import { usePerformance } from './PerformanceProvider';

export interface PerformanceMetrics {
  fcp: number | null; // First Contentful Paint
  lcp: number | null; // Largest Contentful Paint
  fid: number | null; // First Input Delay
  cls: number | null; // Cumulative Layout Shift
  ttfb: number | null; // Time to First Byte
  bundleSize: number | null;
  memoryUsage: number | null;
  timestamp: number;
}

export interface PerformanceBudgets {
  fcp: number; // 2 seconds
  lcp: number; // 2.5 seconds
  fid: number; // 100ms
  cls: number; // 0.1
  memoryUsage: number; // 100MB
  bundleSize: number; // 1MB
}

export interface PerformanceAlerts {
  onSlowFCP?: (value: number) => void;
  onSlowLCP?: (value: number) => void;
  onHighFID?: (value: number) => void;
  onHighCLS?: (value: number) => void;
  onHighMemoryUsage?: (value: number) => void;
  onLargeBundleSize?: (value: number) => void;
}

export interface PerformanceMonitorProps {
  budgets?: Partial<PerformanceBudgets>;
  alerts?: PerformanceAlerts;
  onBudgetExceeded?: (metric: keyof PerformanceBudgets, value: number) => void;
  onMetricsUpdate?: (metrics: Partial<PerformanceMetrics>) => void;
  enabled?: boolean;
}

const DEFAULT_BUDGETS: PerformanceBudgets = {
  fcp: 2000, // 2 seconds
  lcp: 2500, // 2.5 seconds
  fid: 100, // 100ms
  cls: 0.1, // 0.1
  memoryUsage: 100, // 100MB
  bundleSize: 1024, // 1MB
};

const DEFAULT_ALERTS: PerformanceAlerts = {
  onSlowFCP: (value: number) => console.warn('First Contentful Paint is slow:', value),
  onSlowLCP: (value: number) => console.warn('Largest Contentful Paint is slow:', value),
  onHighFID: (value: number) => console.warn('First Input Delay is high:', value),
  onHighCLS: (value: number) => console.warn('Cumulative Layout Shift is high:', value),
  onHighMemoryUsage: (value: number) => console.warn('High memory usage:', value),
  onLargeBundleSize: (value: number) => console.warn('Bundle size is large:', value),
};

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  budgets = {},
  alerts = {},
  onBudgetExceeded,
  onMetricsUpdate,
  enabled = true,
}) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fcp: null,
    lcp: null,
    fid: null,
    cls: null,
    ttfb: null,
    bundleSize: null,
    memoryUsage: null,
    timestamp: Date.now(),
  });

  const mergedBudgets = { ...DEFAULT_BUDGETS, ...budgets };
  const mergedAlerts = { ...DEFAULT_ALERTS, ...alerts };

  const checkPerformanceBudget = useCallback((metric: keyof PerformanceBudgets, value: number) => {
    const budget = mergedBudgets[metric];
    if (value > budget) {
      // Map metric names to alert function names
      const alertMap: Record<keyof PerformanceBudgets, keyof PerformanceAlerts> = {
        fcp: 'onSlowFCP',
        lcp: 'onSlowLCP',
        fid: 'onHighFID',
        cls: 'onHighCLS',
        memoryUsage: 'onHighMemoryUsage',
        bundleSize: 'onLargeBundleSize',
      };
      
      const alertFunction = alertMap[metric];
      if (alertFunction && mergedAlerts[alertFunction]) {
        mergedAlerts[alertFunction]?.(value);
      }
      
      onBudgetExceeded?.(metric, value);
    }
  }, [mergedBudgets, mergedAlerts, onBudgetExceeded]);

  const updateMetrics = useCallback((newMetrics: Partial<PerformanceMetrics>) => {
    setMetrics(prev => {
      const updated = { ...prev, ...newMetrics, timestamp: Date.now() };
      return updated;
    });
    onMetricsUpdate?.(newMetrics);
  }, [onMetricsUpdate]);

  const collectCoreWebVitals = useCallback(() => {
    if (!enabled || typeof window === 'undefined' || !window.performance) {
      return;
    }

    try {
      // Check if performance methods are available
      if (typeof window.performance.getEntriesByType !== 'function') {
        console.warn('Performance API methods not available in test environment');
        return;
      }

      // Collect First Contentful Paint
      const paintEntries = window.performance.getEntriesByType('paint');
      const fcpEntry = paintEntries.find(entry => entry.name === 'first-contentful-paint');
      if (fcpEntry) {
        updateMetrics({ fcp: fcpEntry.startTime });
      }

      // Collect Time to First Byte
      const navigationEntries = window.performance.getEntriesByType('navigation');
      if (navigationEntries.length > 0) {
        const navEntry = navigationEntries[0] as PerformanceNavigationTiming;
        updateMetrics({ ttfb: navEntry.responseStart - navEntry.requestStart });
      }

      // Collect memory usage
      if ('memory' in window.performance) {
        const memory = (window.performance as any).memory;
        if (memory && memory.usedJSHeapSize) {
          const memoryUsageMB = memory.usedJSHeapSize / 1024 / 1024;
          updateMetrics({ memoryUsage: memoryUsageMB });
        }
      }

      // Estimate bundle size (this would be more accurate with webpack stats)
      const scripts = document.querySelectorAll('script[src]');
      let totalSize = 0;
      scripts.forEach(script => {
        const src = script.getAttribute('src');
        if (src && !src.includes('node_modules')) {
          // Rough estimation - in real implementation, this would use webpack stats
          totalSize += 100; // Assume 100KB per script
        }
      });
      updateMetrics({ bundleSize: totalSize });

    } catch (error) {
      // Only log errors in non-test environments
      if (process.env.NODE_ENV !== 'test') {
        console.error('Error collecting performance metrics:', error);
      }
    }
  }, [enabled, updateMetrics]);

  const setupPerformanceObservers = useCallback(() => {
    if (!enabled || typeof window === 'undefined' || !window.PerformanceObserver) {
      return;
    }

    try {
      // Observe paint entries for FCP
      const paintObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (entry.entryType === 'paint' && entry.name === 'first-contentful-paint') {
            updateMetrics({ fcp: entry.startTime });
          }
        });
      });
      paintObserver.observe({ entryTypes: ['paint'] });

      // Observe largest contentful paint
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        updateMetrics({ lcp: lastEntry.startTime });
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

      // Observe first input delay
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (entry.entryType === 'first-input') {
            const fidEntry = entry as PerformanceEventTiming;
            updateMetrics({ fid: fidEntry.processingStart - fidEntry.startTime });
          }
        });
      });
      fidObserver.observe({ entryTypes: ['first-input'] });

      // Observe layout shifts for CLS
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (entry.entryType === 'layout-shift' && !(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
            updateMetrics({ cls: clsValue });
          }
        });
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });

      // Return cleanup function
      return () => {
        paintObserver.disconnect();
        lcpObserver.disconnect();
        fidObserver.disconnect();
        clsObserver.disconnect();
      };

    } catch (error) {
      console.error('Error setting up performance observers:', error);
      return () => {};
    }
  }, [enabled, updateMetrics]);

  const setupMemoryMonitoring = useCallback(() => {
    if (!enabled || typeof window === 'undefined' || !window.performance || !('memory' in window.performance)) {
      return;
    }

    const memoryInterval = setInterval(() => {
      try {
        const memory = (window.performance as any).memory;
        if (memory && memory.usedJSHeapSize) {
          const memoryUsageMB = memory.usedJSHeapSize / 1024 / 1024;
          updateMetrics({ memoryUsage: memoryUsageMB });
        }
      } catch (error) {
        console.error('Error collecting memory metrics:', error);
      }
    }, 1000);

    return () => clearInterval(memoryInterval);
  }, [enabled, updateMetrics]);

  // Check budgets when metrics change
  useEffect(() => {
    if (metrics.fcp !== null) checkPerformanceBudget('fcp', metrics.fcp);
    if (metrics.lcp !== null) checkPerformanceBudget('lcp', metrics.lcp);
    if (metrics.fid !== null) checkPerformanceBudget('fid', metrics.fid);
    if (metrics.cls !== null) checkPerformanceBudget('cls', metrics.cls);
    if (metrics.memoryUsage !== null) checkPerformanceBudget('memoryUsage', metrics.memoryUsage);
    if (metrics.bundleSize !== null) checkPerformanceBudget('bundleSize', metrics.bundleSize);
  }, [metrics, checkPerformanceBudget]);

  useEffect(() => {
    if (!enabled) return;

    // Initial collection
    collectCoreWebVitals();

    // Setup observers
    const cleanupObservers = setupPerformanceObservers();
    const cleanupMemory = setupMemoryMonitoring();

    // Cleanup on unmount
    return () => {
      cleanupObservers?.();
      cleanupMemory?.();
    };
  }, [enabled, collectCoreWebVitals, setupPerformanceObservers, setupMemoryMonitoring]);

  // This component doesn't render anything
  return null;
};

// Hook to access performance metrics
export const usePerformanceMetrics = (): PerformanceMetrics | null => {
  // Import the usePerformance hook from PerformanceProvider
  const { metrics } = usePerformance();
  return metrics;
};
