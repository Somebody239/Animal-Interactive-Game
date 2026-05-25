import React from 'react';
import { ANIMALS } from '../config/animals.js';
import { validateGroup } from '../utils/scoring.js';
import { ROUNDS } from '../config/rounds.js';

/**
 * GroupCard Component
 * Displays a group of members as circular profile avatars containing their secret animal emoji,
 * with their names directly underneath. It automatically computes validation using
 * validateGroup and displays a colored border (green for valid, dashed red for invalid) with a small badge.
 */
export default function GroupCard({ group, players, currentRound }) {
  const members = Array.isArray(group.members) ? group.members : Object.keys(group.members || {});
  const roundConfig = ROUNDS[currentRound - 1];
  const isValid = validateGroup(group, players, roundConfig);

  const borderStyle = isValid 
    ? '2px solid var(--accent-mint)' 
    : '2px dashed var(--accent-coral)';
    
  const shadowStyle = isValid
    ? '0 4px 12px rgba(46, 204, 113, 0.12)'
    : 'none';

  return (
    <div style={{
      border: borderStyle,
      borderRadius: 'var(--radius-lg)',
      padding: 'var(--space-md)',
      background: 'var(--bg-card)',
      boxShadow: shadowStyle,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 'var(--space-md)',
      position: 'relative',
      minWidth: '220px',
      flex: '1 1 calc(33.333% - var(--space-md))',
      maxWidth: '300px',
      margin: '0 auto var(--space-md)'
    }}>
      {/* Validation Badge */}
      <div style={{
        position: 'absolute',
        top: '-10px',
        right: '12px',
        background: isValid ? 'var(--accent-mint)' : 'var(--accent-coral)',
        color: 'white',
        fontSize: '10px',
        fontWeight: 800,
        padding: '2px 8px',
        borderRadius: '10px',
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
        boxShadow: 'var(--shadow-sm)'
      }}>
        {isValid ? 'Valid' : 'Invalid'}
      </div>

      {/* Member profiles row */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 'var(--space-md)'
      }}>
        {members.map(memberId => {
          const p = players[memberId];
          const anim = p ? ANIMALS[p.animal] : null;
          return (
            <div key={memberId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', width: '64px', gap: '4px' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: anim?.gradient || 'var(--bg-warm-dark)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.4rem',
                boxShadow: 'var(--shadow-sm)',
                border: '2px solid white'
              }}>
                {anim?.emoji || '❓'}
              </div>
              <span style={{ 
                fontSize: '10px', 
                fontWeight: 700, 
                width: '100%', 
                overflow: 'hidden', 
                textOverflow: 'ellipsis', 
                whiteSpace: 'nowrap', 
                color: 'var(--text-primary)' 
              }}>
                {p ? p.name : 'Unknown'}
              </span>
            </div>
          );
        })}
        {members.length === 0 && (
          <span style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>No members yet</span>
        )}
      </div>
    </div>
  );
}
