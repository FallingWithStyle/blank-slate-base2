import React, { useState } from 'react';
import { AISuggestions, GTDCategory } from '@/types';
import './AISuggestion.css';

interface AISuggestionProps {
  suggestions: AISuggestions;
  onAccept: (suggestions: AISuggestions) => void;
  onReject: () => void;
  onEdit: (suggestions: Partial<AISuggestions>) => void;
}

export const AISuggestion: React.FC<AISuggestionProps> = ({
  suggestions,
  onAccept,
  onReject,
  onEdit
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedSuggestions, setEditedSuggestions] = useState<AISuggestions>(suggestions);

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    onEdit(editedSuggestions);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditedSuggestions(suggestions);
    setIsEditing(false);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'high';
    if (confidence >= 0.6) return 'medium';
    return 'low';
  };

  const getCategoryLabel = (category: GTDCategory) => {
    const labels = {
      'next-actions': 'Next Actions',
      'waiting-for': 'Waiting For',
      'someday-maybe': 'Someday/Maybe',
      'reference': 'Reference'
    };
    return labels[category];
  };

  return (
    <div className="ai-suggestion-container">
      <div className="suggestion-header">
        <h4 className="suggestion-title">AI Suggestions</h4>
        <div className={`confidence-badge ${getConfidenceColor(suggestions.confidence)}`}>
          <span className="confidence-icon">🤖</span>
          <span className="confidence-text">
          {Math.round(suggestions.confidence * 100)}% confidence
          </span>
        </div>
      </div>

      <div className="suggestion-content">
        <div className="suggestion-field">
          <span className="field-label">Actionable:</span>
          <span className={`actionable-badge ${suggestions.isActionable ? 'actionable' : 'not-actionable'}`}>
            {suggestions.isActionable ? 'Yes' : 'No'}
          </span>
        </div>

        <div className="suggestion-field">
          <span className="field-label">Category:</span>
          {isEditing ? (
            <select
              value={editedSuggestions.suggestedCategory}
              onChange={(e) => setEditedSuggestions({
                ...editedSuggestions,
                suggestedCategory: e.target.value as GTDCategory
              })}
              className="field-select"
            >
              <option value="next-actions">Next Actions</option>
              <option value="waiting-for">Waiting For</option>
              <option value="someday-maybe">Someday/Maybe</option>
              <option value="reference">Reference</option>
            </select>
          ) : (
            <span className="field-value">{getCategoryLabel(suggestions.suggestedCategory)}</span>
          )}
        </div>

        {suggestions.suggestedNextAction && (
          <div className="suggestion-field">
            <span className="field-label">Next Action:</span>
            {isEditing ? (
              <textarea
                value={editedSuggestions.suggestedNextAction}
                onChange={(e) => setEditedSuggestions({
                  ...editedSuggestions,
                  suggestedNextAction: e.target.value
                })}
                rows={3}
                className="field-textarea"
              />
            ) : (
              <span className="field-value">{suggestions.suggestedNextAction}</span>
            )}
          </div>
        )}

        {suggestions.reasoning && (
          <div className="suggestion-field">
            <span className="field-label">Reasoning:</span>
            <p className="reasoning-text">{suggestions.reasoning}</p>
          </div>
        )}
      </div>

      <div className="suggestion-actions">
        {isEditing ? (
          <div className="edit-actions">
            <button onClick={handleSaveEdit} className="action-button save">
              <span className="action-icon">💾</span>
              <span className="action-label">
              Save Changes
              </span>
            </button>
            <button onClick={handleCancelEdit} className="action-button cancel">
              <span className="action-icon">✕</span>
              <span className="action-label">
              Cancel
              </span>
            </button>
          </div>
        ) : (
          <div className="view-actions">
            <button onClick={() => onAccept(suggestions)} className="action-button accept">
              <span className="action-icon">✅</span>
              <span className="action-label">
              Accept
              </span>
            </button>
            <button onClick={handleEdit} className="action-button edit">
              <span className="action-icon">✏️</span>
              <span className="action-label">
              Edit
              </span>
            </button>
            <button onClick={onReject} className="action-button reject">
              <span className="action-icon">❌</span>
              <span className="action-label">
              Reject
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
