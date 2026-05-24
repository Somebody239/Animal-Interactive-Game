import React from 'react';

/**
 * GroupCard Component
 * Displays a group and its members (using names, animal emoji can be shown if revealed).
 * Under the student view, it shows first name only (or just name).
 * In teacher view, it displays validity controls.
 */
export default function GroupCard({ group, players, onValidToggle, isTeacher = false, onSelectExample, selectedExampleId }) {
  const members = group.members || [];
  const isValid = group.valid;
  
  const cardClass = [
    'group-card animate-fadeIn',
    isValid === true ? 'group-card--valid' : '',
    isValid === false ? 'group-card--invalid' : ''
  ].filter(Boolean).join(' ');

  return (
    <div className={cardClass}>
      <div className="group-card__header">
        <span className="group-card__name">{group.name}</span>
        <div>
          {isValid === true && <span className="badge badge--mint">✓ Valid</span>}
          {isValid === false && <span className="badge badge--coral">✗ Invalid</span>}
          {isValid === undefined || isValid === null ? <span className="badge badge--gold">Pending</span> : null}
        </div>
      </div>
      
      <div className="group-card__members" style={{ marginBottom: 'var(--space-md)' }}>
        {members.map(memberId => {
          const p = players[memberId];
          return (
            <span key={memberId} className="group-card__member">
              {p ? p.name : 'Unknown Player'}
            </span>
          );
        })}
        {members.length === 0 && (
          <span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>No members yet</span>
        )}
      </div>

      {isTeacher && (
        <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
          <button 
            onClick={() => onValidToggle(group.id, true)} 
            className={`btn btn--small ${isValid === true ? 'btn--success' : 'btn--secondary'}`}
          >
            ✓ Valid
          </button>
          <button 
            onClick={() => onValidToggle(group.id, false)} 
            className={`btn btn--small ${isValid === false ? 'btn--danger' : 'btn--secondary'}`}
          >
            ✗ Invalid
          </button>
          
          {onSelectExample && (
            <button
              onClick={() => onSelectExample(group.id)}
              className={`btn btn--small ${selectedExampleId === group.id ? 'btn--warning' : 'btn--secondary'}`}
              style={{ flex: 1 }}
            >
              ⭐ Example Group
            </button>
          )}
        </div>
      )}
    </div>
  );
}
