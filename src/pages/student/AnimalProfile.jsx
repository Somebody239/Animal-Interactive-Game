import React from 'react';
import AnimalCard from '../../components/AnimalCard.jsx';
import Timer from '../../components/Timer.jsx';

export default function AnimalProfile({ player, gameState, currentRoundConfig }) {
  if (!player || !player.animal) {
    return (
      <div className="page animate-fadeIn" style={{ justifyContent: 'center' }}>
        <div className="card card--glass" style={{ textAlign: 'center' }}>
          <span className="spinner" style={{ margin: '0 auto var(--space-md)' }}></span>
          <p>Loading your animal profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page animate-fadeIn has-tab-bar" style={{ gap: 'var(--space-md)' }}>
      {/* Top sticky stats bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        background: 'var(--bg-card)',
        padding: 'var(--space-sm) var(--space-md)',
        borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 800 }}>
            Round {gameState?.currentRound || 1}
          </span>
          <span style={{ fontWeight: 800, fontSize: 'var(--font-size-md)' }}>
            {currentRoundConfig?.name || 'Round Active'}
          </span>
        </div>
        <div className="score-badge">
          ⭐ {player.score || 0} pts
        </div>
      </div>

      {/* Timer if running */}
      {gameState?.timerRunning && (
        <Timer timerEnd={gameState.timerEnd} timerRunning={gameState.timerRunning} />
      )}

      {/* Current Round Challenge Requirement Card */}
      {currentRoundConfig && (
        <div className="card card--warm" style={{ borderLeft: '4px solid var(--accent-sky)' }}>
          <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 900, marginBottom: 'var(--space-xs)', color: 'var(--text-primary)' }}>
            🎯 This Round's Challenge: {currentRoundConfig.name}
          </h3>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)', fontStyle: 'italic' }}>
            "{currentRoundConfig.narrative}"
          </p>
          <div style={{
            background: 'var(--bg-card)',
            padding: 'var(--space-sm) var(--space-md)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--bg-warm-dark)',
            fontSize: 'var(--font-size-sm)'
          }}>
            <strong>Requirement:</strong> {currentRoundConfig.requirement}
          </div>
          {currentRoundConfig.solidarityRule && (
            <div style={{
              marginTop: 'var(--space-sm)',
              padding: 'var(--space-sm) var(--space-md)',
              background: '#FFF3D4',
              borderRadius: 'var(--radius-sm)',
              borderLeft: '4px solid var(--accent-gold)',
              fontSize: 'var(--font-size-xs)',
              color: '#A07A00',
              fontWeight: 600
            }}>
              🤝 <strong>Solidarity Rule:</strong> {currentRoundConfig.solidarityDescription}
            </div>
          )}
        </div>
      )}

      {/* Animal Card Details */}
      <AnimalCard animalKey={player.animal} showDetails={true} />
    </div>
  );
}
