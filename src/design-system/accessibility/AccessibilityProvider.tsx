import React from 'react';
import { FocusManagerProvider } from './FocusManager';
import { KeyboardNavigationProvider } from './KeyboardNavigation';

interface AccessibilityProviderProps {
  children: React.ReactNode;
}

export const AccessibilityProvider: React.FC<AccessibilityProviderProps> = ({ children }) => {
  return (
    <FocusManagerProvider>
      <KeyboardNavigationProvider>
        {children}
      </KeyboardNavigationProvider>
    </FocusManagerProvider>
  );
};

// Re-export hooks for convenience
export { useFocusManager } from './FocusManager';
export { useKeyboardNavigation } from './KeyboardNavigation';
