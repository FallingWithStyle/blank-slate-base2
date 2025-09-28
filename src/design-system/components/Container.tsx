import React from 'react';
import { designTokens } from '../tokens';
import './Container.css';

export interface ContainerProps {
  children: React.ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  padding?: keyof typeof designTokens.spacing;
  center?: boolean;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
  role?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export const Container: React.FC<ContainerProps> = ({
  children,
  maxWidth = 'xl',
  padding = 'lg',
  center = true,
  className = '',
  as: Component = 'div',
  role,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}) => {
  const containerClasses = [
    'container',
    `container--max-width-${maxWidth}`,
    `container--padding-${padding}`,
    center ? 'container--center' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component
      className={containerClasses}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      {...props}
    >
      {children}
    </Component>
  );
};
