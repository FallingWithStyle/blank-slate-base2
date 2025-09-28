import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { FocusManagerProvider, useFocusManager } from '@/design-system/accessibility/FocusManager';

// Test component that uses the focus manager
const TestComponent: React.FC = () => {
  const { trapFocus, restoreFocus, setFocus, announceToScreenReader } = useFocusManager();
  const containerRef = React.useRef<HTMLDivElement>(null);

  const handleTrapFocus = () => {
    if (containerRef.current) {
      trapFocus(containerRef.current);
    }
  };

  const handleSetFocus = () => {
    const button = screen.getByTestId('focus-target');
    setFocus(button);
  };

  const handleAnnounce = () => {
    announceToScreenReader('Test announcement');
  };

  return (
    <div>
      <button onClick={handleTrapFocus}>Trap Focus</button>
      <button onClick={restoreFocus}>Restore Focus</button>
      <button onClick={handleSetFocus}>Set Focus</button>
      <button onClick={handleAnnounce}>Announce</button>
      
      <div ref={containerRef} data-testid="focus-container">
        <button data-testid="focus-target">Target Button</button>
        <button>Another Button</button>
        <input data-testid="focus-input" />
      </div>
    </div>
  );
};

describe('FocusManager', () => {
  beforeEach(() => {
    // Clear any existing announcements
    const existingAnnouncer = document.querySelector('[aria-live]');
    if (existingAnnouncer) {
      existingAnnouncer.remove();
    }
  });

  it('should provide focus manager context', () => {
    render(
      <FocusManagerProvider>
        <TestComponent />
      </FocusManagerProvider>
    );

    expect(screen.getByText('Trap Focus')).toBeInTheDocument();
    expect(screen.getByText('Restore Focus')).toBeInTheDocument();
    expect(screen.getByText('Set Focus')).toBeInTheDocument();
    expect(screen.getByText('Announce')).toBeInTheDocument();
  });

  it('should trap focus within container', () => {
    render(
      <FocusManagerProvider>
        <TestComponent />
      </FocusManagerProvider>
    );

    const trapButton = screen.getByText('Trap Focus');
    const targetButton = screen.getByTestId('focus-target');
    const anotherButton = screen.getByText('Another Button');
    const input = screen.getByTestId('focus-input');

    // Click trap focus button
    fireEvent.click(trapButton);

    // Focus should be on the first focusable element
    expect(targetButton).toHaveFocus();

    // Manually focus the last element to test wrap-around
    input.focus();
    expect(input).toHaveFocus();

    // Tab should wrap back to first element
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(targetButton).toHaveFocus();

    // Shift+Tab should go to last element
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(input).toHaveFocus();
  });

  it('should handle shift+tab for reverse focus', () => {
    render(
      <FocusManagerProvider>
        <TestComponent />
      </FocusManagerProvider>
    );

    const trapButton = screen.getByText('Trap Focus');
    const targetButton = screen.getByTestId('focus-target');
    const input = screen.getByTestId('focus-input');

    // Click trap focus button
    fireEvent.click(trapButton);

    // Focus should be on the first focusable element
    expect(targetButton).toHaveFocus();

    // Shift+Tab should go to last element
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(input).toHaveFocus();
  });

  it('should set focus to specific element', () => {
    render(
      <FocusManagerProvider>
        <TestComponent />
      </FocusManagerProvider>
    );

    const setFocusButton = screen.getByText('Set Focus');
    const targetButton = screen.getByTestId('focus-target');

    // Click set focus button
    fireEvent.click(setFocusButton);

    // Target button should be focused
    expect(targetButton).toHaveFocus();
  });

  it('should announce to screen reader', () => {
    render(
      <FocusManagerProvider>
        <TestComponent />
      </FocusManagerProvider>
    );

    const announceButton = screen.getByText('Announce');
    
    // Click announce button
    fireEvent.click(announceButton);

    // Check if announcer was created and has the message
    const announcer = document.querySelector('[aria-live]');
    expect(announcer).toBeInTheDocument();
    expect(announcer).toHaveTextContent('Test announcement');
  });

  it('should throw error when used outside provider', () => {
    // Suppress console.error for this test
    const originalError = console.error;
    console.error = jest.fn();

    expect(() => {
      render(<TestComponent />);
    }).toThrow('useFocusManager must be used within a FocusManagerProvider');

    console.error = originalError;
  });
});
