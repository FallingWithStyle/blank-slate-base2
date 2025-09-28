import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { designTokens, getThemeColors } from '@/design-system/tokens';
import './ThemeProvider.css';

export type Theme = 'light' | 'dark' | 'highContrast';

export interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  isDark: boolean;
  isHighContrast: boolean;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'light',
  storageKey = 'lucce-theme',
}) => {
  const [theme, setThemeState] = useState<Theme>(defaultTheme);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const initializeTheme = () => {
      try {
        // Check localStorage first
        const storedTheme = localStorage.getItem(storageKey) as Theme;
        if (storedTheme && ['light', 'dark', 'highContrast'].includes(storedTheme)) {
          setThemeState(storedTheme);
          return;
        }

        // Check for high contrast mode preference
        if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-contrast: high)').matches) {
          setThemeState('highContrast');
        } else if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
          setThemeState('dark');
        } else {
          setThemeState('light');
        }
      } catch (error) {
        console.warn('Failed to initialize theme:', error);
        setThemeState(defaultTheme);
      }
    };

    initializeTheme();
  }, [defaultTheme, storageKey]);

  // Apply theme to CSS custom properties
  useEffect(() => {
    const applyTheme = () => {
      try {
        const themeColors = getThemeColors(theme);
        const root = document.documentElement;

        // Apply color tokens as CSS custom properties
        Object.entries(themeColors.primary).forEach(([key, value]) => {
          root.style.setProperty(`--color-primary-${key}`, value);
        });

        Object.entries(themeColors.semantic).forEach(([key, value]) => {
          root.style.setProperty(`--color-semantic-${key}`, value);
        });

        Object.entries(themeColors.neutral).forEach(([key, value]) => {
          if (typeof value === 'string') {
            root.style.setProperty(`--color-neutral-${key}`, value);
          } else if (typeof value === 'object') {
            Object.entries(value).forEach(([subKey, subValue]) => {
              root.style.setProperty(`--color-neutral-${key}-${subKey}`, subValue);
            });
          }
        });

        // Apply other design tokens
        Object.entries(designTokens.typography.fontFamily).forEach(([key, value]) => {
          root.style.setProperty(`--font-family-${key}`, value);
        });

        Object.entries(designTokens.typography.fontSize).forEach(([key, value]) => {
          root.style.setProperty(`--font-size-${key}`, value);
        });

        Object.entries(designTokens.typography.fontWeight).forEach(([key, value]) => {
          root.style.setProperty(`--font-weight-${key}`, value.toString());
        });

        Object.entries(designTokens.typography.lineHeight).forEach(([key, value]) => {
          root.style.setProperty(`--line-height-${key}`, value.toString());
        });

        Object.entries(designTokens.spacing).forEach(([key, value]) => {
          root.style.setProperty(`--spacing-${key}`, value);
        });

        Object.entries(designTokens.breakpoints).forEach(([key, value]) => {
          root.style.setProperty(`--breakpoint-${key}`, value);
        });

        Object.entries(designTokens.shadows).forEach(([key, value]) => {
          root.style.setProperty(`--shadow-${key}`, value);
        });

        Object.entries(designTokens.borders.radius).forEach(([key, value]) => {
          root.style.setProperty(`--border-radius-${key}`, value);
        });

        Object.entries(designTokens.borders.width).forEach(([key, value]) => {
          root.style.setProperty(`--border-width-${key}`, value);
        });

        // Apply animation tokens
        Object.entries(designTokens.animations.duration).forEach(([key, value]) => {
          root.style.setProperty(`--animation-duration-${key}`, value);
        });

        Object.entries(designTokens.animations.easing).forEach(([key, value]) => {
          root.style.setProperty(`--animation-easing-${key}`, value);
        });

        Object.entries(designTokens.animations.delay).forEach(([key, value]) => {
          root.style.setProperty(`--animation-delay-${key}`, value);
        });

        // Set theme class on document for CSS targeting
        document.documentElement.className = `theme-${theme}`;
        document.documentElement.setAttribute('data-theme', theme);

      } catch (error) {
        console.error('Failed to apply theme:', error);
      }
    };

    applyTheme();
  }, [theme]);

  // Listen for system theme changes
  useEffect(() => {
    // Check if matchMedia is available (not available in test environments)
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      
      const handleSystemThemeChange = (e: MediaQueryListEvent) => {
        // Only apply system theme if no user preference is stored
        if (!localStorage.getItem(storageKey)) {
          setThemeState(e.matches ? 'dark' : 'light');
        }
      };

      mediaQuery.addEventListener('change', handleSystemThemeChange);
      
      return () => {
        mediaQuery.removeEventListener('change', handleSystemThemeChange);
      };
    }
  }, [storageKey]);

  const setTheme = (newTheme: Theme) => {
    try {
      setThemeState(newTheme);
      localStorage.setItem(storageKey, newTheme);
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  };

  const contextValue: ThemeContextValue = {
    theme,
    setTheme,
    toggleTheme,
    isDark: theme === 'dark',
    isHighContrast: theme === 'highContrast',
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};
