import React, { useEffect, useRef } from 'react';
import { designTokens } from '../tokens';
import './Modal.css';

export interface ModalProps {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export interface ModalHeaderProps {
  children: React.ReactNode;
  className?: string;
  onClose?: () => void;
  as?: keyof JSX.IntrinsicElements;
}

export interface ModalContentProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export interface ModalFooterProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export const Modal: React.FC<ModalProps> = ({
  children,
  isOpen,
  onClose,
  title,
  size = 'md',
  closeOnOverlayClick = true,
  closeOnEscape = true,
  className = '',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Store the currently focused element
      previousActiveElement.current = document.activeElement as HTMLElement;
      
      // Focus the modal
      modalRef.current?.focus();
      
      // Prevent body scroll
      document.body.style.overflow = 'hidden';
    } else {
      // Restore body scroll
      document.body.style.overflow = 'unset';
      
      // Restore focus to the previously focused element
      if (previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, closeOnEscape, onClose]);

  const handleOverlayClick = (event: React.MouseEvent) => {
    if (closeOnOverlayClick && event.target === event.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  const modalClasses = [
    'modal',
    `modal--${size}`,
    className,
  ].filter(Boolean).join(' ');

  return (
    <div
      className="modal-overlay"
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      <div
        ref={modalRef}
        className={modalClasses}
        tabIndex={-1}
        {...props}
      >
        {children}
      </div>
    </div>
  );
};

export const ModalHeader: React.FC<ModalHeaderProps> = ({
  children,
  className = '',
  onClose,
  as: Component = 'div',
  ...props
}) => {
  const headerClasses = [
    'modal__header',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component className={headerClasses} {...props}>
      <div className="modal__header-content">
        {children}
      </div>
      {onClose && (
        <button
          className="modal__close-button"
          onClick={onClose}
          aria-label="Close modal"
          type="button"
        >
          <span aria-hidden="true">&times;</span>
        </button>
      )}
    </Component>
  );
};

export const ModalContent: React.FC<ModalContentProps> = ({
  children,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  const contentClasses = [
    'modal__content',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component className={contentClasses} {...props}>
      {children}
    </Component>
  );
};

export const ModalFooter: React.FC<ModalFooterProps> = ({
  children,
  className = '',
  as: Component = 'div',
  ...props
}) => {
  const footerClasses = [
    'modal__footer',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Component className={footerClasses} {...props}>
      {children}
    </Component>
  );
};
