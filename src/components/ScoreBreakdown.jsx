import React from 'react';

/**
 * ScoreBreakdown Component
 * Displays a breakdown of a player's points for a specific round or cumulative.
 */
export default function ScoreBreakdown({ roundScore, roundNumber }) {
  if (!roundScore) return null;

  const { startBonus = 0, completionBonus = 0, groupBonus = 0, penalty = 0, total = 0 } = roundScore;

  return (
    <div className="card card--warm animate-scaleIn" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
      <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800, borderBottom: '2px solid var(--bg-warm-dark)', paddingBottom: 'var(--space-xs)' }}>
        Round {roundNumber} Score Breakdown
      </h3>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-md)' }}>
        <span>🎁 Start Bonus</span>
        <span style={{ fontWeight: 700, color: startBonus >= 0 ? 'var(--accent-mint-hover)' : 'var(--accent-coral)' }}>
          {startBonus >= 0 ? `+${startBonus}` : startBonus}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-md)' }}>
        <span>👥 Group Completion (+2 for valid group)</span>
        <span style={{ fontWeight: 700, color: completionBonus >= 0 ? 'var(--accent-mint-hover)' : 'var(--accent-coral)' }}>
          {completionBonus >= 0 ? `+${completionBonus}` : completionBonus}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-md)' }}>
        <span>🎲 Group Event / Random Roll</span>
        <span style={{ fontWeight: 700, color: groupBonus >= 0 ? 'var(--accent-mint-hover)' : 'var(--accent-coral)' }}>
          {groupBonus >= 0 ? `+${groupBonus}` : groupBonus}
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-md)' }}>
        <span>⚠️ Teacher Applied Penalties</span>
        <span style={{ fontWeight: 700, color: 'var(--accent-coral)' }}>
          {penalty > 0 ? `-${penalty}` : '0'}
        </span>
      </div>

      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        fontSize: 'var(--font-size-xl)', 
        fontWeight: 900, 
        marginTop: 'var(--space-xs)',
        paddingTop: 'var(--space-sm)',
        borderTop: '2px solid var(--bg-warm-dark)'
      }}>
        <span>Round Total</span>
        <span style={{ color: total >= 0 ? 'var(--accent-mint-hover)' : 'var(--accent-coral)' }}>
          {total >= 0 ? `+${total}` : total}
        </span>
      </div>
    </div>
  );
}
