import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { PerformanceMonitor, PerformanceMetrics, PerformanceBudgets, PerformanceAlerts } from './PerformanceMonitor';

export interface PerformanceContextValue {
  metrics: PerformanceMetrics | null;
  isMonitoring: boolean;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  resetMetrics: () => void;
  getMetricValue: (metric: keyof PerformanceMetrics) => number | null;
  isMetricWithinBudget: (metric: keyof PerformanceBudgets, value: number) => boolean;
}

const PerformanceContext = createContext<PerformanceContextValue | undefined>(undefined);

export const usePerformance = (): PerformanceContextValue => {
  const context = useContext(PerformanceContext);
  if (context === undefined) {
    throw new Error('usePerformance must be used within a PerformanceProvider');
  }
  return context;
};

interface PerformanceProviderProps {
  children: ReactNode;
  budgets?: Partial<PerformanceBudgets>;
  alerts?: PerformanceAlerts;
  onBudgetExceeded?: (metric: keyof PerformanceBudgets, value: number) => void;
  enabled?: boolean;
  autoStart?: boolean;
}

export const PerformanceProvider: React.FC<PerformanceProviderProps> = ({
  children,
  budgets = {},
  alerts = {},
  onBudgetExceeded,
  enabled = true,
  autoStart = true,
}) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  
  const handleMetricsUpdate = useCallback((newMetrics: Partial<PerformanceMetrics>) => {
    setMetrics(prev => {
      const updated = prev ? { ...prev, ...newMetrics, timestamp: Date.now() } : {
        fcp: null,
        lcp: null,
        fid: null,
        cls: null,
        ttfb: null,
        bundleSize: null,
        memoryUsage: null,
        timestamp: Date.now(),
        ...newMetrics
      };
      return updated;
    });
  }, []);
  const [isMonitoring, setIsMonitoring] = useState(false);

  const startMonitoring = () => {
    setIsMonitoring(true);
  };

  const stopMonitoring = () => {
    setIsMonitoring(false);
  };

  const resetMetrics = () => {
    setMetrics(null);
  };

  const getMetricValue = (metric: keyof PerformanceMetrics): number | null => {
    return metrics?.[metric] || null;
  };

  const isMetricWithinBudget = (metric: keyof PerformanceBudgets, value: number): boolean => {
    const budget = budgets[metric];
    if (budget === undefined) return true;
    return value <= budget;
  };

  const handleBudgetExceeded = useCallback((metric: keyof PerformanceBudgets, value: number) => {
    onBudgetExceeded?.(metric, value);
  }, [onBudgetExceeded]);

  useEffect(() => {
    if (autoStart && enabled) {
      startMonitoring();
    }
  }, [autoStart, enabled]);

  const contextValue: PerformanceContextValue = {
    metrics,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    resetMetrics,
    getMetricValue,
    isMetricWithinBudget,
  };

  return (
    <PerformanceContext.Provider value={contextValue}>
      {children}
      {enabled && isMonitoring && (
        <PerformanceMonitor
          budgets={budgets}
          alerts={alerts}
          onBudgetExceeded={handleBudgetExceeded}
          enabled={isMonitoring}
          onMetricsUpdate={handleMetricsUpdate}
        />
      )}
    </PerformanceContext.Provider>
  );
};
