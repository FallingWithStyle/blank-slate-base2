import React from 'react';
import { render, screen } from '@testing-library/react';
import { Text } from '@/design-system/components/Text';
import { ThemeProvider } from '@/design-system/theme/ThemeProvider';

// Test wrapper with theme provider
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider>{children}</ThemeProvider>
);

describe('Text Component', () => {
  describe('Rendering', () => {
    it('should render text content', () => {
      render(<Text>Hello World</Text>, { wrapper: TestWrapper });
      expect(screen.getByText('Hello World')).toBeInTheDocument();
    });

    it('should render with different HTML elements', () => {
      const { rerender } = render(<Text as="p">Paragraph</Text>, { wrapper: TestWrapper });
      expect(screen.getByText('Paragraph').tagName).toBe('P');

      rerender(<Text as="span">Span</Text>);
      expect(screen.getByText('Span').tagName).toBe('SPAN');

      rerender(<Text as="div">Div</Text>);
      expect(screen.getByText('Div').tagName).toBe('DIV');

      rerender(<Text as="h1">Heading</Text>);
      expect(screen.getByText('Heading').tagName).toBe('H1');
    });

    it('should render with different sizes', () => {
      const { rerender } = render(<Text size="xs">Extra Small</Text>, { wrapper: TestWrapper });
      expect(screen.getByText('Extra Small')).toHaveClass('text--xs');

      rerender(<Text size="sm">Small</Text>);
      expect(screen.getByText('Small')).toHaveClass('text--sm');

      rerender(<Text size="md">Medium</Text>);
      expect(screen.getByText('Medium')).toHaveClass('text--md');

      rerender(<Text size="lg">Large</Text>);
      expect(screen.getByText('Large')).toHaveClass('text--lg');

      rerender(<Text size="xl">Extra Large</Text>);
      expect(screen.getByText('Extra Large')).toHaveClass('text--xl');
    });

    it('should render with different weights', () => {
      const { rerender } = render(<Text weight="light">Light</Text>, { wrapper: TestWrapper });
      expect(screen.getByText('Light')).toHaveClass('text--light');

      rerender(<Text weight="normal">Normal</Text>);
      expect(screen.getByText('Normal')).toHaveClass('text--normal');

      rerender(<Text weight="medium">Medium</Text>);
      expect(screen.getByText('Medium')).toHaveClass('text--medium');

      rerender(<Text weight="semibold">Semibold</Text>);
      expect(screen.getByText('Semibold')).toHaveClass('text--semibold');

      rerender(<Text weight="bold">Bold</Text>);
      expect(screen.getByText('Bold')).toHaveClass('text--bold');
    });

    it('should render with different colors', () => {
      const { rerender } = render(<Text color="primary">Primary</Text>, { wrapper: TestWrapper });
      expect(screen.getByText('Primary')).toHaveClass('text--primary');

      rerender(<Text color="secondary">Secondary</Text>);
      expect(screen.getByText('Secondary')).toHaveClass('text--secondary');

      rerender(<Text color="success">Success</Text>);
      expect(screen.getByText('Success')).toHaveClass('text--success');

      rerender(<Text color="warning">Warning</Text>);
      expect(screen.getByText('Warning')).toHaveClass('text--warning');

      rerender(<Text color="error">Error</Text>);
      expect(screen.getByText('Error')).toHaveClass('text--error');
    });

    it('should render with different alignments', () => {
      const { rerender } = render(<Text align="left">Left</Text>, { wrapper: TestWrapper });
      expect(screen.getByText('Left')).toHaveClass('text--left');

      rerender(<Text align="center">Center</Text>);
      expect(screen.getByText('Center')).toHaveClass('text--center');

      rerender(<Text align="right">Right</Text>);
      expect(screen.getByText('Right')).toHaveClass('text--right');

      rerender(<Text align="justify">Justify</Text>);
      expect(screen.getByText('Justify')).toHaveClass('text--justify');
    });

    it('should render with truncation', () => {
      render(<Text truncate>This is a very long text that should be truncated</Text>, { wrapper: TestWrapper });
      expect(screen.getByText('This is a very long text that should be truncated')).toHaveClass('text--truncate');
    });

    it('should render with line clamp', () => {
      render(<Text lineClamp={2}>This is a very long text that should be clamped to two lines</Text>, { wrapper: TestWrapper });
      const element = screen.getByText('This is a very long text that should be clamped to two lines');
      expect(element).toHaveClass('text--line-clamp-2');
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(
        <Text 
          as="p" 
          role="status" 
          aria-live="polite"
          aria-label="Status message"
        >
          Status
        </Text>, 
        { wrapper: TestWrapper }
      );
      
      const element = screen.getByText('Status');
      expect(element).toHaveAttribute('role', 'status');
      expect(element).toHaveAttribute('aria-live', 'polite');
      expect(element).toHaveAttribute('aria-label', 'Status message');
    });

    it('should support screen readers', () => {
      render(
        <Text as="span" aria-hidden="true">
          Decorative text
        </Text>, 
        { wrapper: TestWrapper }
      );
      
      const element = screen.getByText('Decorative text');
      expect(element).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Theme Integration', () => {
    it('should apply theme colors correctly', () => {
      render(<Text color="primary">Themed</Text>, { wrapper: TestWrapper });
      const element = screen.getByText('Themed');
      expect(element).toHaveClass('text--primary');
    });

    it('should apply responsive classes', () => {
      render(
        <Text 
          size={{ base: 'sm', md: 'md', lg: 'lg' }}
          color={{ base: 'secondary', md: 'primary' }}
        >
          Responsive
        </Text>, 
        { wrapper: TestWrapper }
      );
      
      const element = screen.getByText('Responsive');
      expect(element).toHaveClass('text--sm');
      expect(element).toHaveClass('text--secondary');
    });
  });

  describe('Type Safety', () => {
    it('should accept valid HTML attributes', () => {
      render(
        <Text 
          as="p" 
          id="test-text"
          className="custom-class"
          data-testid="test-element"
        >
          Test
        </Text>, 
        { wrapper: TestWrapper }
      );
      
      const element = screen.getByText('Test');
      expect(element).toHaveAttribute('id', 'test-text');
      expect(element).toHaveClass('custom-class');
      expect(element).toHaveAttribute('data-testid', 'test-element');
    });
  });

  describe('Composition', () => {
    it('should work with other components', () => {
      render(
        <div>
          <Text as="h1" size="xl" weight="bold">Title</Text>
          <Text as="p" size="md" color="secondary">Description</Text>
        </div>,
        { wrapper: TestWrapper }
      );
      
      expect(screen.getByText('Title')).toBeInTheDocument();
      expect(screen.getByText('Description')).toBeInTheDocument();
    });

    it('should handle nested content', () => {
      render(
        <Text as="p">
          This is <Text as="strong" weight="bold">bold</Text> text with{' '}
          <Text as="em" style={{ fontStyle: 'italic' }}>emphasis</Text>.
        </Text>,
        { wrapper: TestWrapper }
      );
      
      expect(screen.getByText('bold')).toBeInTheDocument();
      expect(screen.getByText('emphasis')).toBeInTheDocument();
      
      // Check that the paragraph contains the expected text
      const paragraph = screen.getByText('bold').closest('p');
      expect(paragraph).toHaveTextContent('This is bold text with emphasis.');
    });
  });
});
