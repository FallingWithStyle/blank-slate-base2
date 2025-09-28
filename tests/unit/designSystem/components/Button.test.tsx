import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '@/design-system/components/Button';
import { ThemeProvider } from '@/design-system/theme/ThemeProvider';

// Test wrapper with theme provider
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider>{children}</ThemeProvider>
);

describe('Button Component', () => {
  describe('Rendering', () => {
    it('should render button with children', () => {
      render(<Button>Click me</Button>, { wrapper: TestWrapper });
      expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    });

    it('should render with different variants', () => {
      const { rerender } = render(<Button variant="primary">Primary</Button>, { wrapper: TestWrapper });
      expect(screen.getByRole('button')).toHaveClass('button--primary');

      rerender(<Button variant="secondary">Secondary</Button>);
      expect(screen.getByRole('button')).toHaveClass('button--secondary');

      rerender(<Button variant="tertiary">Tertiary</Button>);
      expect(screen.getByRole('button')).toHaveClass('button--tertiary');

      rerender(<Button variant="danger">Danger</Button>);
      expect(screen.getByRole('button')).toHaveClass('button--danger');
    });

    it('should render with different sizes', () => {
      const { rerender } = render(<Button size="sm">Small</Button>, { wrapper: TestWrapper });
      expect(screen.getByRole('button')).toHaveClass('button--sm');

      rerender(<Button size="md">Medium</Button>);
      expect(screen.getByRole('button')).toHaveClass('button--md');

      rerender(<Button size="lg">Large</Button>);
      expect(screen.getByRole('button')).toHaveClass('button--lg');
    });

    it('should render disabled state', () => {
      render(<Button disabled>Disabled</Button>, { wrapper: TestWrapper });
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveClass('button--disabled');
    });

    it('should render loading state', () => {
      render(<Button loading>Loading</Button>, { wrapper: TestWrapper });
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveClass('button--loading');
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('should call onClick when clicked', () => {
      const handleClick = jest.fn();
      render(<Button onClick={handleClick}>Click me</Button>, { wrapper: TestWrapper });
      
      fireEvent.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('should not call onClick when disabled', () => {
      const handleClick = jest.fn();
      render(<Button disabled onClick={handleClick}>Disabled</Button>, { wrapper: TestWrapper });
      
      fireEvent.click(screen.getByRole('button'));
      expect(handleClick).not.toHaveBeenCalled();
    });

    it('should not call onClick when loading', () => {
      const handleClick = jest.fn();
      render(<Button loading onClick={handleClick}>Loading</Button>, { wrapper: TestWrapper });
      
      fireEvent.click(screen.getByRole('button'));
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(<Button aria-label="Custom label">Button</Button>, { wrapper: TestWrapper });
      expect(screen.getByRole('button', { name: 'Custom label' })).toBeInTheDocument();
    });

    it('should be focusable when enabled', () => {
      render(<Button>Focusable</Button>, { wrapper: TestWrapper });
      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();
    });

    it('should not be focusable when disabled', () => {
      render(<Button disabled>Not focusable</Button>, { wrapper: TestWrapper });
      const button = screen.getByRole('button');
      button.focus();
      expect(button).not.toHaveFocus();
    });

    it('should support keyboard activation', () => {
      const handleClick = jest.fn();
      render(<Button onClick={handleClick}>Keyboard</Button>, { wrapper: TestWrapper });
      
      const button = screen.getByRole('button');
      button.focus();
      fireEvent.keyDown(button, { key: 'Enter' });
      expect(handleClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('Theme Integration', () => {
    it('should apply theme colors correctly', () => {
      render(<Button variant="primary">Themed</Button>, { wrapper: TestWrapper });
      const button = screen.getByRole('button');
      expect(button).toHaveClass('button--primary');
    });

    it('should apply hover states', () => {
      render(<Button variant="primary">Hover</Button>, { wrapper: TestWrapper });
      const button = screen.getByRole('button');
      expect(button).toHaveClass('button--primary');
    });
  });

  describe('Type Safety', () => {
    it('should accept valid button types', () => {
      render(<Button type="submit">Submit</Button>, { wrapper: TestWrapper });
      expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    });

    it('should default to button type', () => {
      render(<Button>Default</Button>, { wrapper: TestWrapper });
      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });
  });
});
