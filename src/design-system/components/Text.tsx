import React from 'react';
import './Text.css';

export type TextSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
export type TextWeight = 'light' | 'normal' | 'medium' | 'semibold' | 'bold';
export type TextColor = 'primary' | 'secondary' | 'tertiary' | 'success' | 'warning' | 'error' | 'info';
export type TextAlign = 'left' | 'center' | 'right' | 'justify';
export type TextElement = 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'label' | 'strong' | 'em' | 'small';

export interface TextProps {
  as?: TextElement;
  size?: TextSize | Partial<Record<'base' | 'sm' | 'md' | 'lg' | 'xl', TextSize>>;
  weight?: TextWeight;
  color?: TextColor | Partial<Record<'base' | 'sm' | 'md' | 'lg' | 'xl', TextColor>>;
  align?: TextAlign;
  truncate?: boolean;
  lineClamp?: number;
  children: React.ReactNode;
  className?: string;
  id?: string;
  role?: string;
  'aria-label'?: string;
  'aria-hidden'?: boolean;
  'aria-live'?: 'off' | 'polite' | 'assertive';
  'data-testid'?: string;
  style?: React.CSSProperties;
}

export const Text: React.FC<TextProps> = ({
  as: Component = 'p',
  size = 'md',
  weight = 'normal',
  color = 'primary',
  align = 'left',
  truncate = false,
  lineClamp,
  children,
  className = '',
  id,
  role,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
  'aria-live': ariaLive,
  'data-testid': dataTestId,
  style,
  ...props
}) => {
  // Handle responsive size
  const getSizeClass = () => {
    if (typeof size === 'object') {
      return `text--${size.base || 'md'}`;
    }
    return `text--${size}`;
  };

  // Handle responsive color
  const getColorClass = () => {
    if (typeof color === 'object') {
      return `text--${color.base || 'primary'}`;
    }
    return `text--${color}`;
  };

  const textClasses = [
    'text',
    getSizeClass(),
    `text--${weight}`,
    getColorClass(),
    `text--${align}`,
    truncate ? 'text--truncate' : '',
    lineClamp ? `text--line-clamp-${lineClamp}` : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component
      id={id}
      className={textClasses}
      role={role}
      aria-label={ariaLabel}
      aria-hidden={ariaHidden}
      aria-live={ariaLive}
      data-testid={dataTestId}
      style={style}
      {...props}
    >
      {children}
    </Component>
  );
};
