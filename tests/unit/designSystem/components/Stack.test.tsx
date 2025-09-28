import React from 'react';
import { render, screen } from '@testing-library/react';
import { Stack } from '@/design-system/components/Stack';

describe('Stack', () => {
  it('should render with default props', () => {
    render(
      <Stack data-testid="stack">
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack).toBeInTheDocument();
    expect(stack).toHaveClass('stack', 'stack--column', 'stack--spacing-md', 'stack--align-stretch', 'stack--justify-start');
  });

  it('should render with custom direction', () => {
    render(
      <Stack direction="row" data-testid="stack">
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack).toHaveClass('stack--row');
  });

  it('should render with custom spacing', () => {
    render(
      <Stack spacing="lg" data-testid="stack">
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack).toHaveClass('stack--spacing-lg');
  });

  it('should render with custom alignment', () => {
    render(
      <Stack align="center" data-testid="stack">
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack).toHaveClass('stack--align-center');
  });

  it('should render with custom justify', () => {
    render(
      <Stack justify="space-between" data-testid="stack">
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack).toHaveClass('stack--justify-space-between');
  });

  it('should render with wrap enabled', () => {
    render(
      <Stack wrap data-testid="stack">
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack).toHaveClass('stack--wrap');
  });

  it('should render with custom element', () => {
    render(
      <Stack as="section" data-testid="stack">
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack.tagName).toBe('SECTION');
  });

  it('should render with custom className', () => {
    render(
      <Stack className="custom-class" data-testid="stack">
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack).toHaveClass('custom-class');
  });

  it('should render with accessibility attributes', () => {
    render(
      <Stack 
        role="navigation" 
        aria-label="Main navigation"
        data-testid="stack"
      >
        <div>Item 1</div>
        <div>Item 2</div>
      </Stack>
    );

    const stack = screen.getByTestId('stack');
    expect(stack).toHaveAttribute('role', 'navigation');
    expect(stack).toHaveAttribute('aria-label', 'Main navigation');
  });

  it('should render children correctly', () => {
    render(
      <Stack data-testid="stack">
        <div data-testid="item-1">Item 1</div>
        <div data-testid="item-2">Item 2</div>
      </Stack>
    );

    expect(screen.getByTestId('item-1')).toBeInTheDocument();
    expect(screen.getByTestId('item-2')).toBeInTheDocument();
  });
});
