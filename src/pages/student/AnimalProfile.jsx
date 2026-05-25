import React from 'react';
import { ANIMALS } from '../../config/animals.js';
import Timer from '../../components/Timer.jsx';

export default function AnimalProfile({ player, gameState, currentRoundConfig }) {
  if (!player || !player.animal) {
    return (
      <div className="page animate-fadeIn" style={{ justifyContent: 'center' }}>
        <span className="spinner" style={{ margin: '0 auto var(--space-md)' }}></span>
        <p>Loading your profile...</p>
      </div>
    );
  }

  const animal = ANIMALS[player.animal];
  if (!animal) return null;

  const currentRound = gameState?.currentRound || 1;

  return (
    <div className="profile-page animate-fadeIn has-tab-bar">

      {/* Header: avatar circle + name + points */}
      <div className="profile-header">
        <div className="profile-header__left">
          <div className="profile-avatar" style={{ background: animal.gradient }}>
            {animal.emoji}
          </div>
          <div className="profile-identity">
            <span className="profile-name">{player.name}</span>
            <span className="profile-animal">{animal.name}</span>
          </div>
        </div>
        <div className="profile-points">
          {player.score || 0} <span className="profile-points__label">pts</span>
        </div>
      </div>

      {/* Timer inline if running or paused with time remaining */}
      {(gameState?.timerRunning || (gameState?.timerRemaining > 0)) && (
        <Timer 
          timerEnd={gameState.timerEnd} 
          timerRunning={gameState.timerRunning} 
          timerRemaining={gameState.timerRemaining}
          size="small" 
        />
      )}

      {/* Rules section: plain list, no boxes */}
      <div className="profile-rules">
        <div className="profile-rule">
          <span className="profile-rule__label">Movement</span>
          <span className="profile-rule__value">{animal.movement}</span>
        </div>
        <div className="profile-rule">
          <span className="profile-rule__label">Speech</span>
          <span className="profile-rule__value">{animal.speech}</span>
        </div>
        <div className="profile-rule">
          <span className="profile-rule__label">Group</span>
          <span className="profile-rule__value">{animal.groupRule}</span>
        </div>
        <div className="profile-rule">
          <span className="profile-rule__label">Points</span>
          <span className="profile-rule__value">{animal.pointRule}</span>
        </div>
        {animal.startBonus > 0 && (
          <div className="profile-rule profile-rule--bonus">
            <span className="profile-rule__label">Bonus</span>
            <span className="profile-rule__value">+{animal.startBonus} point{animal.startBonus > 1 ? 's' : ''} each round</span>
          </div>
        )}
      </div>

      {/* Challenge requirement at bottom */}
      {currentRoundConfig && (
        <div className="profile-challenge">
          {!gameState?.challengeRevealed ? (
            <p className="profile-challenge__req" style={{ fontStyle: 'italic', color: 'var(--text-secondary)', textAlign: 'center', margin: 0 }}>
              Challenge hidden. Waiting for teacher to reveal...
            </p>
          ) : (
            <>
              <p className="profile-challenge__req" style={{ fontSize: 'var(--font-size-md)', fontWeight: 800, margin: 0 }}>
                {currentRoundConfig.requirement}
              </p>
              {currentRoundConfig.solidarityRule && (
                <p className="profile-challenge__solidarity">
                  Solidarity: {currentRoundConfig.solidarityDescription}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
