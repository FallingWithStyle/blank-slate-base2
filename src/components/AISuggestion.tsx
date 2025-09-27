import React, { useState } from 'react';
import { AISuggestions, GTDCategory } from '@/types';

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
    <div className="ai-suggestion">
      <div className="suggestion-header">
        <h3>AI Suggestions</h3>
        <div className={`confidence-badge ${getConfidenceColor(suggestions.confidence)}`}>
          {Math.round(suggestions.confidence * 100)}% confidence
        </div>
      </div>

      <div className="suggestion-content">
        <div className="suggestion-item">
          <label>Actionable:</label>
          <span className={suggestions.isActionable ? 'actionable' : 'not-actionable'}>
            {suggestions.isActionable ? 'Yes' : 'No'}
          </span>
        </div>

        <div className="suggestion-item">
          <label>Category:</label>
          {isEditing ? (
            <select
              value={editedSuggestions.suggestedCategory}
              onChange={(e) => setEditedSuggestions({
                ...editedSuggestions,
                suggestedCategory: e.target.value as GTDCategory
              })}
            >
              <option value="next-actions">Next Actions</option>
              <option value="waiting-for">Waiting For</option>
              <option value="someday-maybe">Someday/Maybe</option>
              <option value="reference">Reference</option>
            </select>
          ) : (
            <span>{getCategoryLabel(suggestions.suggestedCategory)}</span>
          )}
        </div>

        {suggestions.suggestedNextAction && (
          <div className="suggestion-item">
            <label>Next Action:</label>
            {isEditing ? (
              <textarea
                value={editedSuggestions.suggestedNextAction}
                onChange={(e) => setEditedSuggestions({
                  ...editedSuggestions,
                  suggestedNextAction: e.target.value
                })}
                rows={3}
              />
            ) : (
              <span>{suggestions.suggestedNextAction}</span>
            )}
          </div>
        )}

        {suggestions.reasoning && (
          <div className="suggestion-item">
            <label>Reasoning:</label>
            <p className="reasoning">{suggestions.reasoning}</p>
          </div>
        )}
      </div>

      <div className="suggestion-actions">
        {isEditing ? (
          <>
            <button onClick={handleSaveEdit} className="save-button">
              Save Changes
            </button>
            <button onClick={handleCancelEdit} className="cancel-button">
              Cancel
            </button>
          </>
        ) : (
          <>
            <button onClick={() => onAccept(suggestions)} className="accept-button">
              Accept
            </button>
            <button onClick={handleEdit} className="edit-button">
              Edit
            </button>
            <button onClick={onReject} className="reject-button">
              Reject
            </button>
          </>
        )}
      </div>
    </div>
  );
};
