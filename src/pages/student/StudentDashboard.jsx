import React from 'react';
import AnimalProfile from './AnimalProfile.jsx';

export default function StudentDashboard({ player, players, groups, gameState, currentRoundConfig }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <AnimalProfile
        player={player}
        players={players}
        groups={groups}
        gameState={gameState}
        currentRoundConfig={currentRoundConfig}
      />
    </div>
  );
}
