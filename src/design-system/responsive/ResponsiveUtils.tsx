import React from 'react';
import { useBreakpoint } from './useBreakpoint';

interface ResponsiveProps {
  children: React.ReactNode;
  showOn?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'mobile' | 'tablet' | 'desktop';
  hideOn?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'mobile' | 'tablet' | 'desktop';
  className?: string;
}

export const Responsive: React.FC<ResponsiveProps> = ({
  children,
  showOn,
  hideOn,
  className = '',
}) => {
  const breakpoint = useBreakpoint();
  
  let shouldShow = true;

  if (showOn) {
    switch (showOn) {
      case 'xs':
        shouldShow = breakpoint.isXs;
        break;
      case 'sm':
        shouldShow = breakpoint.isSm;
        break;
      case 'md':
        shouldShow = breakpoint.isMd;
        break;
      case 'lg':
        shouldShow = breakpoint.isLg;
        break;
      case 'xl':
        shouldShow = breakpoint.isXl;
        break;
      case 'mobile':
        shouldShow = breakpoint.isMobile;
        break;
      case 'tablet':
        shouldShow = breakpoint.isTablet;
        break;
      case 'desktop':
        shouldShow = breakpoint.isDesktop;
        break;
    }
  }

  if (hideOn) {
    switch (hideOn) {
      case 'xs':
        shouldShow = !breakpoint.isXs;
        break;
      case 'sm':
        shouldShow = !breakpoint.isSm;
        break;
      case 'md':
        shouldShow = !breakpoint.isMd;
        break;
      case 'lg':
        shouldShow = !breakpoint.isLg;
        break;
      case 'xl':
        shouldShow = !breakpoint.isXl;
        break;
      case 'mobile':
        shouldShow = !breakpoint.isMobile;
        break;
      case 'tablet':
        shouldShow = !breakpoint.isTablet;
        break;
      case 'desktop':
        shouldShow = !breakpoint.isDesktop;
        break;
    }
  }

  if (!shouldShow) {
    return null;
  }

  return (
    <div className={`responsive ${className}`}>
      {children}
    </div>
  );
};

interface ResponsiveValueProps<T> {
  xs?: T;
  sm?: T;
  md?: T;
  lg?: T;
  xl?: T;
  mobile?: T;
  tablet?: T;
  desktop?: T;
  fallback?: T;
}

export const useResponsiveValue = <T,>(values: ResponsiveValueProps<T>): T | undefined => {
  const breakpoint = useBreakpoint();

  // Check specific breakpoints first
  if (breakpoint.isXs && values.xs !== undefined) return values.xs;
  if (breakpoint.isSm && values.sm !== undefined) return values.sm;
  if (breakpoint.isMd && values.md !== undefined) return values.md;
  if (breakpoint.isLg && values.lg !== undefined) return values.lg;
  if (breakpoint.isXl && values.xl !== undefined) return values.xl;

  // Check device types
  if (breakpoint.isMobile && values.mobile !== undefined) return values.mobile;
  if (breakpoint.isTablet && values.tablet !== undefined) return values.tablet;
  if (breakpoint.isDesktop && values.desktop !== undefined) return values.desktop;

  // Return fallback
  return values.fallback;
};
