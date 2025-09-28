import React, { createContext, useContext, useEffect, useCallback, useRef } from 'react';

interface KeyboardNavigationContextType {
  registerKeyHandler: (key: string, handler: () => void, element?: HTMLElement) => () => void;
  registerArrowNavigation: (container: HTMLElement, direction: 'horizontal' | 'vertical' | 'both') => () => void;
  registerEscapeHandler: (handler: () => void, element?: HTMLElement) => () => void;
}

const KeyboardNavigationContext = createContext<KeyboardNavigationContextType | null>(null);

export const useKeyboardNavigation = () => {
  const context = useContext(KeyboardNavigationContext);
  if (!context) {
    throw new Error('useKeyboardNavigation must be used within a KeyboardNavigationProvider');
  }
  return context;
};

interface KeyboardNavigationProviderProps {
  children: React.ReactNode;
}

export const KeyboardNavigationProvider: React.FC<KeyboardNavigationProviderProps> = ({ children }) => {
  const keyHandlersRef = useRef<Map<string, Set<() => void>>>(new Map());
  const arrowNavigationRef = useRef<Map<HTMLElement, () => void>>(new Map());
  const escapeHandlersRef = useRef<Set<() => void>>(new Set());

  const registerKeyHandler = useCallback((key: string, handler: () => void, _element?: HTMLElement) => {
    if (!keyHandlersRef.current.has(key)) {
      keyHandlersRef.current.set(key, new Set());
    }
    keyHandlersRef.current.get(key)!.add(handler);

    const cleanup = () => {
      const handlers = keyHandlersRef.current.get(key);
      if (handlers) {
        handlers.delete(handler);
        if (handlers.size === 0) {
          keyHandlersRef.current.delete(key);
        }
      }
    };

    return cleanup;
  }, []);

  const registerArrowNavigation = useCallback((container: HTMLElement, direction: 'horizontal' | 'vertical' | 'both') => {
    const getFocusableElements = (container: HTMLElement) => {
      return Array.from(container.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )) as HTMLElement[];
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const { key } = event;
      const isArrowKey = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);
      
      if (!isArrowKey) return;

      const focusableElements = getFocusableElements(container);
      const currentIndex = focusableElements.indexOf(document.activeElement as HTMLElement);
      
      if (currentIndex === -1) return;

      let nextIndex = currentIndex;

      switch (key) {
        case 'ArrowUp':
          if (direction === 'vertical' || direction === 'both') {
            event.preventDefault();
            nextIndex = currentIndex > 0 ? currentIndex - 1 : focusableElements.length - 1;
          }
          break;
        case 'ArrowDown':
          if (direction === 'vertical' || direction === 'both') {
            event.preventDefault();
            nextIndex = currentIndex < focusableElements.length - 1 ? currentIndex + 1 : 0;
          }
          break;
        case 'ArrowLeft':
          if (direction === 'horizontal' || direction === 'both') {
            event.preventDefault();
            nextIndex = currentIndex > 0 ? currentIndex - 1 : focusableElements.length - 1;
          }
          break;
        case 'ArrowRight':
          if (direction === 'horizontal' || direction === 'both') {
            event.preventDefault();
            nextIndex = currentIndex < focusableElements.length - 1 ? currentIndex + 1 : 0;
          }
          break;
      }

      if (nextIndex !== currentIndex) {
        focusableElements[nextIndex]?.focus();
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    arrowNavigationRef.current.set(container, () => {
      container.removeEventListener('keydown', handleKeyDown);
    });

    return () => {
      const cleanup = arrowNavigationRef.current.get(container);
      if (cleanup) {
        cleanup();
        arrowNavigationRef.current.delete(container);
      }
    };
  }, []);

  const registerEscapeHandler = useCallback((handler: () => void, _element?: HTMLElement) => {
    escapeHandlersRef.current.add(handler);

    const cleanup = () => {
      escapeHandlersRef.current.delete(handler);
    };

    return cleanup;
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const { key } = event;

      // Handle registered key handlers
      const handlers = keyHandlersRef.current.get(key);
      if (handlers) {
        handlers.forEach(handler => handler());
      }

      // Handle escape key
      if (key === 'Escape') {
        escapeHandlersRef.current.forEach(handler => handler());
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);

    return () => {
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, []);

  const contextValue: KeyboardNavigationContextType = {
    registerKeyHandler,
    registerArrowNavigation,
    registerEscapeHandler,
  };

  return (
    <KeyboardNavigationContext.Provider value={contextValue}>
      {children}
    </KeyboardNavigationContext.Provider>
  );
};
