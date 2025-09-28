import React, { forwardRef } from 'react';
import './Input.css';

export interface InputProps {
  variant?: 'default' | 'filled' | 'outlined';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  error?: boolean;
  label?: string;
  placeholder?: string;
  helperText?: string;
  errorMessage?: string;
  value?: string;
  defaultValue?: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search';
  name?: string;
  id?: string;
  required?: boolean;
  autoComplete?: string;
  autoFocus?: boolean;
  maxLength?: number;
  minLength?: number;
  pattern?: string;
  onChange?: (value: string) => void;
  onFocus?: (event: React.FocusEvent<HTMLInputElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onKeyUp?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  variant = 'default',
  size = 'md',
  disabled = false,
  error = false,
  label,
  placeholder,
  helperText,
  errorMessage,
  value,
  defaultValue,
  type = 'text',
  name,
  id,
  required = false,
  autoComplete,
  autoFocus = false,
  maxLength,
  minLength,
  pattern,
  onChange,
  onFocus,
  onBlur,
  onKeyDown,
  onKeyUp,
  className = '',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}, ref) => {
  const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;
  const helperTextId = helperText ? `${inputId}-helper` : undefined;
  const errorMessageId = errorMessage ? `${inputId}-error` : undefined;
  const describedBy = [ariaDescribedBy, helperTextId, errorMessageId].filter(Boolean).join(' ');

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!disabled && onChange) {
      onChange(event.target.value);
    }
  };

  const inputClasses = [
    'input',
    `input--${variant}`,
    `input--${size}`,
    disabled ? 'input--disabled' : '',
    error ? 'input--error' : '',
    className,
  ].filter(Boolean).join(' ');

  const inputProps = {
    ref,
    id: inputId,
    name,
    type,
    value,
    defaultValue,
    placeholder,
    disabled,
    required,
    autoComplete,
    autoFocus,
    maxLength,
    minLength,
    pattern,
    onChange: handleChange,
    onFocus,
    onBlur,
    onKeyDown,
    onKeyUp,
    className: inputClasses,
    'aria-label': ariaLabel || label,
    'aria-describedby': describedBy || undefined,
    'aria-invalid': ariaInvalid !== undefined ? ariaInvalid : error,
    ...props,
  };

  return (
    <div className="input-container">
      {label && (
        <label htmlFor={inputId} className="input-label">
          {label}
          {required && <span className="input-required" aria-label="required">*</span>}
        </label>
      )}
      
      <input {...inputProps} />
      
      {error && errorMessage && (
        <div id={errorMessageId} className="input-error-message" role="alert">
          {errorMessage}
        </div>
      )}
      
      {!error && helperText && (
        <div id={helperTextId} className="input-helper-text">
          {helperText}
        </div>
      )}
    </div>
  );
});

Input.displayName = 'Input';
