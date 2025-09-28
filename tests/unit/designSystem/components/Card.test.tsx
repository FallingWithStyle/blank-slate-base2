import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Card, CardHeader, CardContent, CardFooter } from '@/design-system/components/Card';

describe('Card', () => {
  it('should render with default props', () => {
    render(
      <Card data-testid="card">
        <div>Card content</div>
      </Card>
    );

    const card = screen.getByTestId('card');
    expect(card).toBeInTheDocument();
    expect(card).toHaveClass('card', 'card--elevated', 'card--padding-lg');
    expect(card).toHaveAttribute('role', 'region');
  });

  it('should render with custom variant', () => {
    render(
      <Card variant="outlined" data-testid="card">
        <div>Card content</div>
      </Card>
    );

    const card = screen.getByTestId('card');
    expect(card).toHaveClass('card--outlined');
  });

  it('should render with custom padding', () => {
    render(
      <Card padding="sm" data-testid="card">
        <div>Card content</div>
      </Card>
    );

    const card = screen.getByTestId('card');
    expect(card).toHaveClass('card--padding-sm');
  });

  it('should render as interactive when onClick is provided', () => {
    const handleClick = jest.fn();
    render(
      <Card onClick={handleClick} data-testid="card">
        <div>Card content</div>
      </Card>
    );

    const card = screen.getByTestId('card');
    expect(card).toHaveClass('card--interactive');
    expect(card).toHaveAttribute('tabIndex', '0');
  });

  it('should handle click events', () => {
    const handleClick = jest.fn();
    render(
      <Card onClick={handleClick} data-testid="card">
        <div>Card content</div>
      </Card>
    );

    const card = screen.getByTestId('card');
    fireEvent.click(card);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('should handle keyboard events', () => {
    const handleClick = jest.fn();
    render(
      <Card onClick={handleClick} data-testid="card">
        <div>Card content</div>
      </Card>
    );

    const card = screen.getByTestId('card');
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(handleClick).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(card, { key: ' ' });
    expect(handleClick).toHaveBeenCalledTimes(2);
  });

  it('should render with custom element', () => {
    render(
      <Card as="article" data-testid="card">
        <div>Card content</div>
      </Card>
    );

    const card = screen.getByTestId('card');
    expect(card.tagName).toBe('ARTICLE');
  });

  it('should render with accessibility attributes', () => {
    render(
      <Card 
        aria-label="Product card"
        data-testid="card"
      >
        <div>Card content</div>
      </Card>
    );

    const card = screen.getByTestId('card');
    expect(card).toHaveAttribute('aria-label', 'Product card');
  });
});

describe('CardHeader', () => {
  it('should render with default props', () => {
    render(
      <Card>
        <CardHeader data-testid="header">
          <h2>Card Title</h2>
        </CardHeader>
      </Card>
    );

    const header = screen.getByTestId('header');
    expect(header).toBeInTheDocument();
    expect(header).toHaveClass('card__header');
  });

  it('should render with custom element', () => {
    render(
      <Card>
        <CardHeader as="header" data-testid="header">
          <h2>Card Title</h2>
        </CardHeader>
      </Card>
    );

    const header = screen.getByTestId('header');
    expect(header.tagName).toBe('HEADER');
  });
});

describe('CardContent', () => {
  it('should render with default props', () => {
    render(
      <Card>
        <CardContent data-testid="content">
          <p>Card content</p>
        </CardContent>
      </Card>
    );

    const content = screen.getByTestId('content');
    expect(content).toBeInTheDocument();
    expect(content).toHaveClass('card__content');
  });

  it('should render with custom element', () => {
    render(
      <Card>
        <CardContent as="main" data-testid="content">
          <p>Card content</p>
        </CardContent>
      </Card>
    );

    const content = screen.getByTestId('content');
    expect(content.tagName).toBe('MAIN');
  });
});

describe('CardFooter', () => {
  it('should render with default props', () => {
    render(
      <Card>
        <CardFooter data-testid="footer">
          <button>Action</button>
        </CardFooter>
      </Card>
    );

    const footer = screen.getByTestId('footer');
    expect(footer).toBeInTheDocument();
    expect(footer).toHaveClass('card__footer');
  });

  it('should render with custom element', () => {
    render(
      <Card>
        <CardFooter as="footer" data-testid="footer">
          <button>Action</button>
        </CardFooter>
      </Card>
    );

    const footer = screen.getByTestId('footer');
    expect(footer.tagName).toBe('FOOTER');
  });
});
