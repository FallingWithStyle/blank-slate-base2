import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AISuggestion } from '@/components/AISuggestion';
import { AISuggestions, GTDCategory } from '@/types';

describe('AISuggestion', () => {
  const mockSuggestions: AISuggestions = {
    isActionable: true,
    confidence: 0.9,
    suggestedCategory: 'next-actions' as GTDCategory,
    suggestedNextAction: 'Call the dentist office',
    reasoning: 'Clear action item with specific next step'
  };

  const mockOnAccept = jest.fn();
  const mockOnReject = jest.fn();
  const mockOnEdit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should render AI suggestions', () => {
    render(
      <AISuggestion
        suggestions={mockSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    expect(screen.getByText('AI Suggestions')).toBeInTheDocument();
    expect(screen.getByText('90% confidence')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(screen.getByText('Next Actions')).toBeInTheDocument();
    expect(screen.getByText('Call the dentist office')).toBeInTheDocument();
    expect(screen.getByText('Clear action item with specific next step')).toBeInTheDocument();
  });

  test('should show confidence badge with correct color class', () => {
    const highConfidenceSuggestions = { ...mockSuggestions, confidence: 0.95 };
    
    render(
      <AISuggestion
        suggestions={highConfidenceSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const confidenceBadge = screen.getByText('95% confidence');
    expect(confidenceBadge).toHaveClass('confidence-badge', 'high');
  });

  test('should show medium confidence badge', () => {
    const mediumConfidenceSuggestions = { ...mockSuggestions, confidence: 0.7 };
    
    render(
      <AISuggestion
        suggestions={mediumConfidenceSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const confidenceBadge = screen.getByText('70% confidence');
    expect(confidenceBadge).toHaveClass('confidence-badge', 'medium');
  });

  test('should show low confidence badge', () => {
    const lowConfidenceSuggestions = { ...mockSuggestions, confidence: 0.3 };
    
    render(
      <AISuggestion
        suggestions={lowConfidenceSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const confidenceBadge = screen.getByText('30% confidence');
    expect(confidenceBadge).toHaveClass('confidence-badge', 'low');
  });

  test('should show actionable status correctly', () => {
    const nonActionableSuggestions = { ...mockSuggestions, isActionable: false };
    
    render(
      <AISuggestion
        suggestions={nonActionableSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    expect(screen.getByText('No')).toBeInTheDocument();
    expect(screen.getByText('No')).toHaveClass('not-actionable');
  });

  test('should show correct category labels', () => {
    const waitingForSuggestions = { ...mockSuggestions, suggestedCategory: 'waiting-for' as GTDCategory };
    
    render(
      <AISuggestion
        suggestions={waitingForSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    expect(screen.getByText('Waiting For')).toBeInTheDocument();
  });

  test('should handle missing next action', () => {
    const noNextActionSuggestions = { ...mockSuggestions, suggestedNextAction: undefined };
    
    render(
      <AISuggestion
        suggestions={noNextActionSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    expect(screen.queryByText('Next Action:')).not.toBeInTheDocument();
  });

  test('should handle missing reasoning', () => {
    const noReasoningSuggestions = { ...mockSuggestions, reasoning: undefined };
    
    render(
      <AISuggestion
        suggestions={noReasoningSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    expect(screen.queryByText('Reasoning:')).not.toBeInTheDocument();
  });

  test('should call onAccept when accept button is clicked', () => {
    render(
      <AISuggestion
        suggestions={mockSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const acceptButton = screen.getByText('Accept');
    fireEvent.click(acceptButton);

    expect(mockOnAccept).toHaveBeenCalledWith(mockSuggestions);
  });

  test('should call onReject when reject button is clicked', () => {
    render(
      <AISuggestion
        suggestions={mockSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const rejectButton = screen.getByText('Reject');
    fireEvent.click(rejectButton);

    expect(mockOnReject).toHaveBeenCalled();
  });

  test('should enter edit mode when edit button is clicked', () => {
    render(
      <AISuggestion
        suggestions={mockSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const editButton = screen.getByText('Edit');
    fireEvent.click(editButton);

    expect(screen.getByText('Save Changes')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.queryByText('Accept')).not.toBeInTheDocument();
    expect(screen.queryByText('Reject')).not.toBeInTheDocument();
  });

  test('should show editable fields in edit mode', () => {
    render(
      <AISuggestion
        suggestions={mockSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const editButton = screen.getByText('Edit');
    fireEvent.click(editButton);

    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Call the dentist office')).toBeInTheDocument();
  });

  test('should save changes when save button is clicked', () => {
    render(
      <AISuggestion
        suggestions={mockSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const editButton = screen.getByText('Edit');
    fireEvent.click(editButton);

    const categorySelect = screen.getByRole('combobox');
    fireEvent.change(categorySelect, { target: { value: 'waiting-for' } });

    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    expect(mockOnEdit).toHaveBeenCalledWith({
      ...mockSuggestions,
      suggestedCategory: 'waiting-for'
    });
  });

  test('should cancel changes when cancel button is clicked', () => {
    render(
      <AISuggestion
        suggestions={mockSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const editButton = screen.getByText('Edit');
    fireEvent.click(editButton);

    const categorySelect = screen.getByRole('combobox');
    fireEvent.change(categorySelect, { target: { value: 'waiting-for' } });

    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);

    expect(screen.getByText('Next Actions')).toBeInTheDocument();
    expect(screen.queryByText('Save Changes')).not.toBeInTheDocument();
  });

  test('should update next action textarea in edit mode', () => {
    render(
      <AISuggestion
        suggestions={mockSuggestions}
        onAccept={mockOnAccept}
        onReject={mockOnReject}
        onEdit={mockOnEdit}
      />
    );

    const editButton = screen.getByText('Edit');
    fireEvent.click(editButton);

    const nextActionTextarea = screen.getByDisplayValue('Call the dentist office');
    fireEvent.change(nextActionTextarea, { target: { value: 'Updated next action' } });

    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    expect(mockOnEdit).toHaveBeenCalledWith({
      ...mockSuggestions,
      suggestedNextAction: 'Updated next action'
    });
  });
});
