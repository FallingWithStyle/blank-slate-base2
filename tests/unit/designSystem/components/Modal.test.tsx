import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal, ModalHeader, ModalContent, ModalFooter } from '@/design-system/components/Modal';

describe('Modal', () => {
  const defaultProps = {
    isOpen: true,
    onClose: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render when isOpen is true', () => {
    render(
      <Modal {...defaultProps} data-testid="modal">
        <div>Modal content</div>
      </Modal>
    );

    const modal = screen.getByTestId('modal');
    expect(modal).toBeInTheDocument();
  });

  it('should not render when isOpen is false', () => {
    render(
      <Modal {...defaultProps} isOpen={false} data-testid="modal">
        <div>Modal content</div>
      </Modal>
    );

    const modal = screen.queryByTestId('modal');
    expect(modal).not.toBeInTheDocument();
  });

  it('should render with default size', () => {
    render(
      <Modal {...defaultProps} data-testid="modal">
        <div>Modal content</div>
      </Modal>
    );

    const modal = screen.getByTestId('modal');
    expect(modal).toHaveClass('modal--md');
  });

  it('should render with custom size', () => {
    render(
      <Modal {...defaultProps} size="lg" data-testid="modal">
        <div>Modal content</div>
      </Modal>
    );

    const modal = screen.getByTestId('modal');
    expect(modal).toHaveClass('modal--lg');
  });

  it('should call onClose when overlay is clicked', () => {
    const onClose = jest.fn();
    render(
      <Modal {...defaultProps} onClose={onClose} closeOnOverlayClick>
        <div data-testid="modal">Modal content</div>
      </Modal>
    );

    const overlay = screen.getByRole('dialog');
    fireEvent.click(overlay);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should not call onClose when modal content is clicked', () => {
    const onClose = jest.fn();
    render(
      <Modal {...defaultProps} onClose={onClose} closeOnOverlayClick>
        <div data-testid="modal">Modal content</div>
      </Modal>
    );

    const modal = screen.getByTestId('modal');
    fireEvent.click(modal);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should call onClose when Escape key is pressed', () => {
    const onClose = jest.fn();
    render(
      <Modal {...defaultProps} onClose={onClose} closeOnEscape>
        <div data-testid="modal">Modal content</div>
      </Modal>
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should not call onClose when closeOnEscape is false', () => {
    const onClose = jest.fn();
    render(
      <Modal {...defaultProps} onClose={onClose} closeOnEscape={false}>
        <div data-testid="modal">Modal content</div>
      </Modal>
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should render with accessibility attributes', () => {
    render(
      <Modal 
        {...defaultProps} 
        aria-label="Confirmation dialog"
        data-testid="modal"
      >
        <div>Modal content</div>
      </Modal>
    );

    const overlay = screen.getByRole('dialog');
    expect(overlay).toHaveAttribute('aria-modal', 'true');
    expect(overlay).toHaveAttribute('aria-label', 'Confirmation dialog');
  });

  it('should focus the modal when opened', () => {
    render(
      <Modal {...defaultProps} data-testid="modal">
        <div>Modal content</div>
      </Modal>
    );

    const modal = screen.getByTestId('modal');
    expect(modal).toHaveFocus();
  });
});

describe('ModalHeader', () => {
  it('should render with default props', () => {
    render(
      <Modal isOpen={true} onClose={jest.fn()}>
        <ModalHeader data-testid="header">
          <h2>Modal Title</h2>
        </ModalHeader>
      </Modal>
    );

    const header = screen.getByTestId('header');
    expect(header).toBeInTheDocument();
    expect(header).toHaveClass('modal__header');
  });

  it('should render close button when onClose is provided', () => {
    const onClose = jest.fn();
    render(
      <Modal isOpen={true} onClose={jest.fn()}>
        <ModalHeader onClose={onClose} data-testid="header">
          <h2>Modal Title</h2>
        </ModalHeader>
      </Modal>
    );

    const closeButton = screen.getByLabelText('Close modal');
    expect(closeButton).toBeInTheDocument();
    
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should render with custom element', () => {
    render(
      <Modal isOpen={true} onClose={jest.fn()}>
        <ModalHeader as="header" data-testid="header">
          <h2>Modal Title</h2>
        </ModalHeader>
      </Modal>
    );

    const header = screen.getByTestId('header');
    expect(header.tagName).toBe('HEADER');
  });
});

describe('ModalContent', () => {
  it('should render with default props', () => {
    render(
      <Modal isOpen={true} onClose={jest.fn()}>
        <ModalContent data-testid="content">
          <p>Modal content</p>
        </ModalContent>
      </Modal>
    );

    const content = screen.getByTestId('content');
    expect(content).toBeInTheDocument();
    expect(content).toHaveClass('modal__content');
  });

  it('should render with custom element', () => {
    render(
      <Modal isOpen={true} onClose={jest.fn()}>
        <ModalContent as="main" data-testid="content">
          <p>Modal content</p>
        </ModalContent>
      </Modal>
    );

    const content = screen.getByTestId('content');
    expect(content.tagName).toBe('MAIN');
  });
});

describe('ModalFooter', () => {
  it('should render with default props', () => {
    render(
      <Modal isOpen={true} onClose={jest.fn()}>
        <ModalFooter data-testid="footer">
          <button>Cancel</button>
          <button>Confirm</button>
        </ModalFooter>
      </Modal>
    );

    const footer = screen.getByTestId('footer');
    expect(footer).toBeInTheDocument();
    expect(footer).toHaveClass('modal__footer');
  });

  it('should render with custom element', () => {
    render(
      <Modal isOpen={true} onClose={jest.fn()}>
        <ModalFooter as="footer" data-testid="footer">
          <button>Cancel</button>
          <button>Confirm</button>
        </ModalFooter>
      </Modal>
    );

    const footer = screen.getByTestId('footer');
    expect(footer.tagName).toBe('FOOTER');
  });
});
