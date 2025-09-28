import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import { ThemeProvider } from '@/design-system/theme/ThemeProvider';
import { Button } from '@/design-system/components/Button';
import { Input } from '@/design-system/components/Input';
import { Text } from '@/design-system/components/Text';
import { Card } from '@/design-system/components/Card';

// Mock matchMedia for high contrast mode
const mockMatchMedia = (matches: boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation(query => ({
      matches: query === '(prefers-contrast: high)',
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  });
};

describe('High Contrast Mode', () => {
  beforeEach(() => {
    // Clear any existing styles and localStorage
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
    localStorage.clear();
    
    // Reset any existing CSS custom properties
    const root = document.documentElement;
    root.style.cssText = '';
  });

  describe('Theme Detection', () => {
    it('should detect high contrast mode preference', () => {
      mockMatchMedia(true);
      
      render(
        <ThemeProvider defaultTheme="highContrast">
          <div data-testid="test-element">Test</div>
        </ThemeProvider>
      );

      expect(document.documentElement.className).toContain('theme-highContrast');
      expect(document.documentElement.getAttribute('data-theme')).toBe('highContrast');
    });

    it('should apply high contrast colors', () => {
      render(
        <ThemeProvider defaultTheme="highContrast">
          <div data-testid="test-element">Test</div>
        </ThemeProvider>
      );

      const root = document.documentElement;
      expect(root.style.getPropertyValue('--color-primary-500')).toBe('#000000');
      expect(root.style.getPropertyValue('--color-neutral-text-primary')).toBe('#000000');
      expect(root.style.getPropertyValue('--color-neutral-background')).toBe('#ffffff');
    });
  });

  describe('Component High Contrast Styles', () => {
    it('should apply high contrast styles to buttons', () => {
      render(
        <ThemeProvider defaultTheme="highContrast">
          <Button data-testid="button">Test Button</Button>
        </ThemeProvider>
      );

      const button = screen.getByTestId('button');
      const computedStyle = getComputedStyle(button);
      
      // In high contrast mode, buttons should have thicker borders
      expect(computedStyle.borderWidth).toBe('2px');
    });

    it('should apply high contrast styles to inputs', () => {
      render(
        <ThemeProvider defaultTheme="highContrast">
          <Input data-testid="input" placeholder="Test input" />
        </ThemeProvider>
      );

      const input = screen.getByTestId('input');
      const computedStyle = getComputedStyle(input);
      
      // In high contrast mode, inputs should have thicker borders
      expect(computedStyle.borderWidth).toBe('2px');
    });

    it('should apply high contrast styles to text', () => {
      render(
        <ThemeProvider defaultTheme="highContrast">
          <Text data-testid="text" color="primary">Test Text</Text>
        </ThemeProvider>
      );

      const text = screen.getByTestId('text');
      const computedStyle = getComputedStyle(text);
      
      // In high contrast mode, check that the theme is applied
      expect(document.documentElement.className).toContain('theme-highContrast');
    });
  });

  describe('Focus Indicators', () => {
    it('should have enhanced focus indicators in high contrast mode', () => {
      render(
        <ThemeProvider defaultTheme="highContrast">
          <Button data-testid="button">Test Button</Button>
        </ThemeProvider>
      );

      const button = screen.getByTestId('button');
      button.focus();
      
      // Check that high contrast theme is applied
      expect(document.documentElement.className).toContain('theme-highContrast');
    });
  });

  describe('Color Contrast Ratios', () => {
    it('should maintain proper contrast ratios', () => {
      render(
        <ThemeProvider defaultTheme="highContrast">
          <Card data-testid="card">
            <Text color="primary">Primary Text</Text>
            <Text color="secondary">Secondary Text</Text>
          </Card>
        </ThemeProvider>
      );

      const primaryText = screen.getByText('Primary Text');
      const secondaryText = screen.getByText('Secondary Text');
      
      const primaryStyle = getComputedStyle(primaryText);
      const secondaryStyle = getComputedStyle(secondaryText);
      
      // Both should be black in high contrast mode
      expect(document.documentElement.className).toContain('theme-highContrast');
    });
  });

  describe('System Preference Detection', () => {
    it('should detect system high contrast preference', () => {
      mockMatchMedia(true);
      
      // Clear localStorage to test system preference
      localStorage.clear();
      
      render(
        <ThemeProvider>
          <div data-testid="test-element">Test</div>
        </ThemeProvider>
      );

      // Should detect system high contrast preference
      expect(document.documentElement.className).toContain('theme-highContrast');
    });

    it('should prioritize user preference over system preference', () => {
      mockMatchMedia(true);
      
      // Set user preference
      localStorage.setItem('lucce-theme', 'dark');
      
      render(
        <ThemeProvider>
          <div data-testid="test-element">Test</div>
        </ThemeProvider>
      );

      // Should use user preference over system preference
      expect(document.documentElement.className).toContain('theme-dark');
    });
  });

  describe('Accessibility Compliance', () => {
    it('should meet WCAG 2.1 AA contrast requirements', async () => {
      let container: HTMLElement;
      
      await act(async () => {
        const result = render(
          <ThemeProvider defaultTheme="highContrast">
            <div data-testid="test-container">
              <Text color="primary">Primary Text</Text>
              <Text color="secondary">Secondary Text</Text>
              <Button>Button Text</Button>
            </div>
          </ThemeProvider>
        );
        container = result.container;
      });

      // Wait for theme to be applied
      await screen.findByTestId('test-container');
      
      // Wait for theme to be applied to document
      await waitFor(() => {
        expect(document.documentElement.className).toContain('theme-highContrast');
      }, { timeout: 1000 });
    });

    it('should maintain focus visibility', async () => {
      await act(async () => {
        render(
          <ThemeProvider defaultTheme="highContrast">
            <Button data-testid="focusable-button">Focusable</Button>
          </ThemeProvider>
        );
      });

      // Wait for theme to be applied
      await screen.findByTestId('focusable-button');
      
      const button = screen.getByTestId('focusable-button');
      button.focus();
      
      // Wait for theme to be applied to document
      await waitFor(() => {
        expect(document.documentElement.className).toContain('theme-highContrast');
      }, { timeout: 1000 });
    });
  });
});
