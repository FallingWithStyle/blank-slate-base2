import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Input } from '@/design-system/components/Input';
import { ThemeProvider } from '@/design-system/theme/ThemeProvider';

// Test wrapper with theme provider
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider>{children}</ThemeProvider>
);

describe('Input Component', () => {
  describe('Rendering', () => {
    it('should render input with placeholder', () => {
      render(<Input placeholder="Enter text" />, { wrapper: TestWrapper });
      expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
    });

    it('should render with different variants', () => {
      const { rerender } = render(<Input variant="default" placeholder="Default" />, { wrapper: TestWrapper });
      expect(screen.getByPlaceholderText('Default')).toHaveClass('input--default');

      rerender(<Input variant="filled" placeholder="Filled" />);
      expect(screen.getByPlaceholderText('Filled')).toHaveClass('input--filled');

      rerender(<Input variant="outlined" placeholder="Outlined" />);
      expect(screen.getByPlaceholderText('Outlined')).toHaveClass('input--outlined');
    });

    it('should render with different sizes', () => {
      const { rerender } = render(<Input size="sm" placeholder="Small" />, { wrapper: TestWrapper });
      expect(screen.getByPlaceholderText('Small')).toHaveClass('input--sm');

      rerender(<Input size="md" placeholder="Medium" />);
      expect(screen.getByPlaceholderText('Medium')).toHaveClass('input--md');

      rerender(<Input size="lg" placeholder="Large" />);
      expect(screen.getByPlaceholderText('Large')).toHaveClass('input--lg');
    });

    it('should render disabled state', () => {
      render(<Input disabled placeholder="Disabled" />, { wrapper: TestWrapper });
      const input = screen.getByPlaceholderText('Disabled');
      expect(input).toBeDisabled();
      expect(input).toHaveClass('input--disabled');
    });

    it('should render error state', () => {
      render(<Input error placeholder="Error" />, { wrapper: TestWrapper });
      const input = screen.getByPlaceholderText('Error');
      expect(input).toHaveClass('input--error');
    });

    it('should render with label', () => {
      render(<Input label="Username" placeholder="Enter username" />, { wrapper: TestWrapper });
      expect(screen.getByLabelText('Username')).toBeInTheDocument();
      expect(screen.getByText('Username')).toBeInTheDocument();
    });

    it('should render with helper text', () => {
      render(<Input helperText="This field is required" placeholder="Required" />, { wrapper: TestWrapper });
      expect(screen.getByText('This field is required')).toBeInTheDocument();
    });

    it('should render with error message', () => {
      render(<Input error errorMessage="Invalid input" placeholder="Invalid" />, { wrapper: TestWrapper });
      expect(screen.getByText('Invalid input')).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('should handle value changes', () => {
      const handleChange = jest.fn();
      render(<Input onChange={handleChange} placeholder="Test" />, { wrapper: TestWrapper });
      
      const input = screen.getByPlaceholderText('Test');
      fireEvent.change(input, { target: { value: 'test value' } });
      
      expect(handleChange).toHaveBeenCalledWith('test value');
      expect(input).toHaveValue('test value');
    });

    it('should handle focus and blur events', () => {
      const handleFocus = jest.fn();
      const handleBlur = jest.fn();
      render(
        <Input 
          onFocus={handleFocus} 
          onBlur={handleBlur} 
          placeholder="Test" 
        />, 
        { wrapper: TestWrapper }
      );
      
      const input = screen.getByPlaceholderText('Test');
      
      fireEvent.focus(input);
      expect(handleFocus).toHaveBeenCalledTimes(1);
      
      fireEvent.blur(input);
      expect(handleBlur).toHaveBeenCalledTimes(1);
    });

    it('should not handle changes when disabled', () => {
      const handleChange = jest.fn();
      render(<Input disabled onChange={handleChange} placeholder="Disabled" />, { wrapper: TestWrapper });
      
      const input = screen.getByPlaceholderText('Disabled');
      fireEvent.change(input, { target: { value: 'test' } });
      
      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(
        <Input 
          label="Email" 
          placeholder="Enter email" 
          aria-describedby="email-help"
          required 
        />, 
        { wrapper: TestWrapper }
      );
      
      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-describedby', 'email-help');
      expect(input).toHaveAttribute('required');
    });

    it('should associate label with input', () => {
      render(<Input label="Password" placeholder="Enter password" />, { wrapper: TestWrapper });
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });

    it('should associate error message with input', () => {
      render(
        <Input 
          label="Username" 
          error 
          errorMessage="Username is required" 
          placeholder="Enter username" 
        />, 
        { wrapper: TestWrapper }
      );
      
      const input = screen.getByLabelText('Username');
      const errorMessage = screen.getByText('Username is required');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAttribute('aria-describedby', errorMessage.id);
    });

    it('should be focusable when enabled', () => {
      render(<Input placeholder="Focusable" />, { wrapper: TestWrapper });
      const input = screen.getByPlaceholderText('Focusable');
      input.focus();
      expect(input).toHaveFocus();
    });

    it('should not be focusable when disabled', () => {
      render(<Input disabled placeholder="Not focusable" />, { wrapper: TestWrapper });
      const input = screen.getByPlaceholderText('Not focusable');
      input.focus();
      expect(input).not.toHaveFocus();
    });
  });

  describe('Type Safety', () => {
    it('should accept different input types', () => {
      const { rerender } = render(<Input type="text" placeholder="Text" />, { wrapper: TestWrapper });
      expect(screen.getByPlaceholderText('Text')).toHaveAttribute('type', 'text');

      rerender(<Input type="email" placeholder="Email" />);
      expect(screen.getByPlaceholderText('Email')).toHaveAttribute('type', 'email');

      rerender(<Input type="password" placeholder="Password" />);
      expect(screen.getByPlaceholderText('Password')).toHaveAttribute('type', 'password');
    });

    it('should default to text type', () => {
      render(<Input placeholder="Default" />, { wrapper: TestWrapper });
      expect(screen.getByPlaceholderText('Default')).toHaveAttribute('type', 'text');
    });
  });

  describe('Form Integration', () => {
    it('should work with form submission', () => {
      const handleSubmit = jest.fn((e) => e.preventDefault());
      render(
        <form onSubmit={handleSubmit}>
          <Input name="username" placeholder="Username" />
          <button type="submit">Submit</button>
        </form>,
        { wrapper: TestWrapper }
      );
      
      const input = screen.getByPlaceholderText('Username');
      const submitButton = screen.getByText('Submit');
      
      fireEvent.change(input, { target: { value: 'testuser' } });
      fireEvent.click(submitButton);
      
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
  });
});
