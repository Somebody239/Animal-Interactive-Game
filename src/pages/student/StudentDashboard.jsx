import React, { useState, useEffect } from 'react';
import AnimalProfile from './AnimalProfile.jsx';
import GroupPanel from './GroupPanel.jsx';
import StudentLeaderboard from './StudentLeaderboard.jsx';

export default function StudentDashboard({ player, players, groups, gameState, currentRoundConfig }) {
  const [activeTab, setActiveTab] = useState('profile');
  const isLeaderboardVisible = gameState?.leaderboardVisible;

  // Auto-switch to leaderboard tab if teacher enables it and player is not already on it
  useEffect(() => {
    if (isLeaderboardVisible) {
      setActiveTab('leaderboard');
    }
  }, [isLeaderboardVisible]);

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <AnimalProfile
            player={player}
            gameState={gameState}
            currentRoundConfig={currentRoundConfig}
          />
        );
      case 'groups':
        return (
          <GroupPanel
            player={player}
            players={players}
            groups={groups}
            currentRound={gameState?.currentRound || 1}
            gameState={gameState}
          />
        );
      case 'leaderboard':
        return (
          <StudentLeaderboard
            currentPlayerId={player?.id}
            playerAnimal={player?.animal}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      
      {/* Content Area */}
      {renderActiveTab()}

      {/* Bottom Navigation Tab Bar */}
      <nav className="tab-bar">
        <button
          onClick={() => setActiveTab('profile')}
          className={`tab-bar__item ${activeTab === 'profile' ? 'tab-bar__item--active' : ''}`}
        >
          <span className="tab-bar__item__icon">👤</span>
          <span>Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('groups')}
          className={`tab-bar__item ${activeTab === 'groups' ? 'tab-bar__item--active' : ''}`}
        >
          <span className="tab-bar__item__icon">👥</span>
          <span>Groups</span>
        </button>

        {isLeaderboardVisible && (
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`tab-bar__item ${activeTab === 'leaderboard' ? 'tab-bar__item--active' : ''}`}
          >
            <span className="tab-bar__item__icon">🏆</span>
            <span>Leaderboard</span>
          </button>
        )}
      </nav>
    </div>
  );
}
