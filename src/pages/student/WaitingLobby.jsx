import React from 'react';
import { usePlayers } from '../../hooks/usePlayers.js';

export default function WaitingLobby({ playerName }) {
  const { players } = usePlayers();
  const playerCount = Object.keys(players).length;

  const floatingEmojis = ['🐔', '🐄', '🐇', '🐕', '🐱', '🐦'];

  return (
    <div className="page animate-fadeIn" style={{ justifyContent: 'center', minHeight: 'calc(100vh - 40px)' }}>
      <div className="card card--glass" style={{ textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        
        {/* Floating background emojis */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-md)', fontSize: '2.5rem', marginBottom: 'var(--space-lg)' }}>
          {floatingEmojis.map((emoji, index) => (
            <span key={index} className="animate-float" style={{ animationDelay: `${index * 0.4}s` }}>
              {emoji}
            </span>
          ))}
        </div>

        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, marginBottom: 'var(--space-sm)' }}>
          Welcome, {playerName}!
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-xl)' }}>
          Waiting for the teacher to start the game...
        </p>

        <div style={{
          background: 'var(--bg-warm)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--space-md) var(--space-lg)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'var(--space-sm)',
          margin: '0 auto',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <span className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }}></span>
          <span style={{ fontWeight: 700 }}>
            {playerCount} student{playerCount === 1 ? '' : 's'} joined
          </span>
        </div>

        <div style={{ marginTop: 'var(--space-xl)', fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>
          💡 When the game starts, you'll be assigned a secret animal card.
        </div>
      </div>
    </div>
  );
}
