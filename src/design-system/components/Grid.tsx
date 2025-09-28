import React from 'react';
import { designTokens } from '../tokens';
import './Grid.css';

export interface GridProps {
  children: React.ReactNode;
  columns?: number | { xs?: number; sm?: number; md?: number; lg?: number; xl?: number };
  gap?: keyof typeof designTokens.spacing;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly';
  className?: string;
  as?: keyof JSX.IntrinsicElements;
  role?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export interface GridItemProps {
  children: React.ReactNode;
  span?: number | { xs?: number; sm?: number; md?: number; lg?: number; xl?: number };
  start?: number | { xs?: number; sm?: number; md?: number; lg?: number; xl?: number };
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export const Grid: React.FC<GridProps> = ({
  children,
  columns = 12,
  gap = 'md',
  align = 'stretch',
  justify = 'start',
  className = '',
  as: Component = 'div',
  role,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}) => {
  const gridClasses = [
    'grid',
    `grid--gap-${gap}`,
    `grid--align-${align}`,
    `grid--justify-${justify}`,
    className,
  ].filter(Boolean).join(' ');

  const gridStyle = typeof columns === 'number' 
    ? { '--grid-columns': columns } as React.CSSProperties
    : { '--grid-columns': 12 } as React.CSSProperties;

  return (
    <Component
      className={gridClasses}
      style={gridStyle}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      {...props}
    >
      {children}
    </Component>
  );
};

export const GridItem: React.FC<GridItemProps> = ({
  children,
  span = 1,
  start,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  const itemClasses = [
    'grid-item',
    className,
  ].filter(Boolean).join(' ');

  const itemStyle: React.CSSProperties = {};
  
  if (typeof span === 'number') {
    itemStyle.gridColumn = `span ${span}`;
  } else {
    // Responsive span will be handled by CSS classes
    Object.entries(span).forEach(([breakpoint, value]) => {
      if (value) {
        (itemStyle as any)[`--grid-span-${breakpoint}`] = value;
      }
    });
  }

  if (start) {
    if (typeof start === 'number') {
      itemStyle.gridColumnStart = start;
    } else {
      // Responsive start will be handled by CSS classes
      Object.entries(start).forEach(([breakpoint, value]) => {
        if (value) {
          (itemStyle as any)[`--grid-start-${breakpoint}`] = value;
        }
      });
    }
  }

  return (
    <Component
      className={itemClasses}
      style={itemStyle}
      {...props}
    >
      {children}
    </Component>
  );
};
