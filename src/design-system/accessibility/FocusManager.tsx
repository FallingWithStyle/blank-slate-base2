import React, { createContext, useContext, useEffect, useRef, useCallback } from 'react';

interface FocusManagerContextType {
  trapFocus: (element: HTMLElement) => () => void;
  restoreFocus: () => void;
  setFocus: (element: HTMLElement | null) => void;
  announceToScreenReader: (message: string, priority?: 'polite' | 'assertive') => void;
}

const FocusManagerContext = createContext<FocusManagerContextType | null>(null);

export const useFocusManager = () => {
  const context = useContext(FocusManagerContext);
  if (!context) {
    throw new Error('useFocusManager must be used within a FocusManagerProvider');
  }
  return context;
};

interface FocusManagerProviderProps {
  children: React.ReactNode;
}

export const FocusManagerProvider: React.FC<FocusManagerProviderProps> = ({ children }) => {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const focusTrapRef = useRef<HTMLElement | null>(null);
  const announcerRef = useRef<HTMLElement | null>(null);

  // Create screen reader announcer
  useEffect(() => {
    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('aria-atomic', 'true');
    announcer.style.position = 'absolute';
    announcer.style.left = '-10000px';
    announcer.style.width = '1px';
    announcer.style.height = '1px';
    announcer.style.overflow = 'hidden';
    document.body.appendChild(announcer);
    announcerRef.current = announcer;

    return () => {
      if (announcerRef.current) {
        document.body.removeChild(announcerRef.current);
      }
    };
  }, []);

  const trapFocus = useCallback((element: HTMLElement) => {
    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    ) as NodeListOf<HTMLElement>;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        const activeElement = document.activeElement as HTMLElement;
        
        // Check if the active element is within the trapped container
        if (!element.contains(activeElement)) {
          return;
        }

        if (event.shiftKey) {
          if (activeElement === firstElement) {
            event.preventDefault();
            lastElement?.focus();
          }
        } else {
          if (activeElement === lastElement) {
            event.preventDefault();
            firstElement?.focus();
          }
        }
      }
    };

    // Add event listener to document to catch all keydown events
    document.addEventListener('keydown', handleKeyDown);
    focusTrapRef.current = element;

    // Focus the first element
    firstElement?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      focusTrapRef.current = null;
    };
  }, []);

  const restoreFocus = useCallback(() => {
    if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, []);

  const setFocus = useCallback((element: HTMLElement | null) => {
    if (element) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      element.focus();
    }
  }, []);

  const announceToScreenReader = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    if (announcerRef.current) {
      announcerRef.current.setAttribute('aria-live', priority);
      announcerRef.current.textContent = message;
    }
  }, []);

  const contextValue: FocusManagerContextType = {
    trapFocus,
    restoreFocus,
    setFocus,
    announceToScreenReader,
  };

  return (
    <FocusManagerContext.Provider value={contextValue}>
      {children}
    </FocusManagerContext.Provider>
  );
};
