import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { ThemeProvider, useTheme } from '@/design-system/theme/ThemeProvider';
import { designTokens } from '@/design-system/tokens';

// Test component to access theme context
const TestComponent: React.FC = () => {
  const { theme, isDark, toggleTheme } = useTheme();
  
  return (
    <div>
      <div data-testid="current-theme">{theme}</div>
      <div data-testid="is-dark">{isDark.toString()}</div>
      <button onClick={toggleTheme}>Toggle Theme</button>
    </div>
  );
};

describe('ThemeProvider', () => {
  describe('Theme Context', () => {
    it('should provide light theme by default', () => {
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );
      
      expect(screen.getByTestId('current-theme')).toHaveTextContent('light');
      expect(screen.getByTestId('is-dark')).toHaveTextContent('false');
    });

    it('should provide theme switching functionality', () => {
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );
      
      const toggleButton = screen.getByText('Toggle Theme');
      expect(screen.getByTestId('current-theme')).toHaveTextContent('light');
      
      // Toggle to dark theme
      act(() => {
        toggleButton.click();
      });
      expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');
      expect(screen.getByTestId('is-dark')).toHaveTextContent('true');
      
      // Toggle back to light theme
      act(() => {
        toggleButton.click();
      });
      expect(screen.getByTestId('current-theme')).toHaveTextContent('light');
      expect(screen.getByTestId('is-dark')).toHaveTextContent('false');
    });

    it('should persist theme preference in localStorage', () => {
      // Clear localStorage before test
      localStorage.clear();
      
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );
      
      const toggleButton = screen.getByText('Toggle Theme');
      
      // Toggle to dark theme
      act(() => {
        toggleButton.click();
      });
      expect(localStorage.getItem('lucce-theme')).toBe('dark');
      
      // Toggle back to light theme
      act(() => {
        toggleButton.click();
      });
      expect(localStorage.getItem('lucce-theme')).toBe('light');
    });

    it('should load theme from localStorage on mount', () => {
      // Set dark theme in localStorage
      localStorage.setItem('lucce-theme', 'dark');
      
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );
      
      expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');
      expect(screen.getByTestId('is-dark')).toHaveTextContent('true');
    });

    it('should fallback to light theme for invalid localStorage value', () => {
      // Set invalid theme in localStorage
      localStorage.setItem('lucce-theme', 'invalid-theme');
      
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );
      
      expect(screen.getByTestId('current-theme')).toHaveTextContent('light');
      expect(screen.getByTestId('is-dark')).toHaveTextContent('false');
    });
  });

  describe('CSS Custom Properties', () => {
    it('should apply light theme CSS custom properties', () => {
      render(
        <ThemeProvider>
          <div data-testid="themed-element">Test</div>
        </ThemeProvider>
      );
      
      const element = screen.getByTestId('themed-element');
      const computedStyle = getComputedStyle(element);
      
      // Check that CSS custom properties are applied
      expect(document.documentElement.style.getPropertyValue('--color-primary-500')).toBe(
        designTokens.themes.light.colors.primary[500]
      );
      expect(document.documentElement.style.getPropertyValue('--color-neutral-background')).toBe(
        designTokens.themes.light.colors.neutral.background
      );
    });

    it('should apply dark theme CSS custom properties when theme changes', () => {
      const TestComponentWithTheme: React.FC = () => {
        const { setTheme } = useTheme();
        
        return (
          <div>
            <div data-testid="themed-element">Test</div>
            <button onClick={() => setTheme('dark')}>Set Dark Theme</button>
          </div>
        );
      };
      
      render(
        <ThemeProvider>
          <TestComponentWithTheme />
        </ThemeProvider>
      );
      
      const setDarkButton = screen.getByText('Set Dark Theme');
      act(() => {
        setDarkButton.click();
      });
      
      // Check that dark theme CSS custom properties are applied
      expect(document.documentElement.style.getPropertyValue('--color-primary-500')).toBe(
        designTokens.themes.dark.colors.primary[500]
      );
      expect(document.documentElement.style.getPropertyValue('--color-neutral-background')).toBe(
        designTokens.themes.dark.colors.neutral.background
      );
    });
  });

  describe('System Theme Detection', () => {
    it('should detect system dark theme preference', () => {
      // Mock matchMedia for dark theme
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation(query => ({
          matches: query === '(prefers-color-scheme: dark)',
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          dispatchEvent: jest.fn(),
        })),
      });
      
      // Clear localStorage to test system preference
      localStorage.clear();
      
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );
      
      // Should detect system dark theme
      expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');
    });

    it('should prioritize localStorage over system preference', () => {
      // Mock matchMedia for light theme
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation(query => ({
          matches: query === '(prefers-color-scheme: light)',
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          dispatchEvent: jest.fn(),
        })),
      });
      
      // Set dark theme in localStorage
      localStorage.setItem('lucce-theme', 'dark');
      
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );
      
      // Should use localStorage value over system preference
      expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');
    });
  });

  describe('Error Handling', () => {
    it('should throw error when useTheme is used outside ThemeProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      expect(() => {
        render(<TestComponent />);
      }).toThrow('useTheme must be used within a ThemeProvider');
      
      consoleSpy.mockRestore();
    });
  });
});
