import React from 'react';
import { designTokens } from '../tokens';
import './Card.css';

export interface CardProps {
  children: React.ReactNode;
  variant?: 'elevated' | 'outlined' | 'filled';
  padding?: keyof typeof designTokens.spacing;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
  role?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  onClick?: () => void;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  tabIndex?: number;
}

export interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export interface CardContentProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export interface CardFooterProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'elevated',
  padding = 'lg',
  className = '',
  as: Component = 'div',
  role = 'region',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  onClick,
  onKeyDown,
  tabIndex,
  ...props
}) => {
  const cardClasses = [
    'card',
    `card--${variant}`,
    `card--padding-${padding}`,
    onClick ? 'card--interactive' : '',
    className,
  ].filter(Boolean).join(' ');

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (onClick && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      onClick();
    }
    onKeyDown?.(event);
  };

  return (
    <Component
      className={cardClasses}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={onClick ? tabIndex || 0 : undefined}
      {...props}
    >
      {children}
    </Component>
  );
};

export const CardHeader: React.FC<CardHeaderProps> = ({
  children,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  const headerClasses = [
    'card__header',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component
      className={headerClasses}
      {...props}
    >
      {children}
    </Component>
  );
};

export const CardContent: React.FC<CardContentProps> = ({
  children,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  const contentClasses = [
    'card__content',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component
      className={contentClasses}
      {...props}
    >
      {children}
    </Component>
  );
};

export const CardFooter: React.FC<CardFooterProps> = ({
  children,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  const footerClasses = [
    'card__footer',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component
      className={footerClasses}
      {...props}
    >
      {children}
    </Component>
  );
};
