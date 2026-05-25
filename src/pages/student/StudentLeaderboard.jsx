import React, { useState } from 'react';
import { usePlayers } from '../../hooks/usePlayers.js';
import { ANIMALS } from '../../config/animals.js';

export default function StudentLeaderboard({ currentPlayerId, playerAnimal, onClose }) {
  const { players, loading } = usePlayers();
  const [activeTab, setActiveTab] = useState('overall'); // 'overall' | 'animal'

  if (loading) {
    return (
      <div className="page animate-fadeIn" style={{ justifyContent: 'center' }}>
        <div className="card card--glass" style={{ textAlign: 'center' }}>
          <span className="spinner" style={{ margin: '0 auto var(--space-md)' }}></span>
          <p>Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  const allPlayers = Object.entries(players).map(([id, p]) => ({ id, ...p }));

  // Sort overall
  const overallSorted = [...allPlayers].sort((a, b) => b.score - a.score);

  // Filter & sort for own animal only
  const animalDef = playerAnimal ? ANIMALS[playerAnimal.toLowerCase()] : null;
  const animalSorted = allPlayers
    .filter(p => p.animal && playerAnimal && p.animal.toLowerCase() === playerAnimal.toLowerCase())
    .sort((a, b) => b.score - a.score);

  const myAnimalRank = animalSorted.findIndex(p => p.id === currentPlayerId) + 1;
  const totalAnimalCount = animalSorted.length;

  return (
    <div className="page animate-fadeIn has-tab-bar" style={{ gap: 'var(--space-md)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, margin: 0 }}>
          Leaderboard
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="btn btn--secondary btn--small"
            style={{ fontWeight: 700, minHeight: '36px', height: '36px', padding: '0 12px' }}
          >
            ✕ Close
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', width: '100%', background: 'var(--bg-warm)', padding: '4px', borderRadius: 'var(--radius-md)' }}>
        <button
          onClick={() => setActiveTab('overall')}
          className="btn btn--small"
          style={{
            flex: 1,
            background: activeTab === 'overall' ? 'var(--bg-card)' : 'transparent',
            boxShadow: activeTab === 'overall' ? 'var(--shadow-sm)' : 'none',
            borderRadius: 'var(--radius-sm)',
            fontWeight: 700
          }}
        >
          Overall Rankings
        </button>
        <button
          onClick={() => setActiveTab('animal')}
          className="btn btn--small"
          style={{
            flex: 1,
            background: activeTab === 'animal' ? 'var(--bg-card)' : 'transparent',
            boxShadow: activeTab === 'animal' ? 'var(--shadow-sm)' : 'none',
            borderRadius: 'var(--radius-sm)',
            fontWeight: 700
          }}
        >
          {animalDef ? `${animalDef.emoji} My Species` : 'My Species'}
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'overall' ? (
        <div className="card" style={{ padding: 'var(--space-sm)' }}>
          <h3 style={{ padding: 'var(--space-md) var(--space-md) var(--space-sm)', fontSize: 'var(--font-size-md)', fontWeight: 800 }}>
            Class Leaderboard (Animal Identity Secret)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {overallSorted.map((p, index) => {
              const isMe = p.id === currentPlayerId;
              const rank = index + 1;

              return (
                <div
                  key={p.id}
                  className={`leaderboard-row ${isMe ? 'leaderboard-row--me animate-float' : ''}`}
                >
                  <span className={`leaderboard-rank leaderboard-rank--${rank <= 3 ? rank : 'other'}`}>
                    {rank}
                  </span>
                  <span className="leaderboard-name">
                    {p.name} {isMe && '(You)'}
                  </span>
                  <span className="leaderboard-score">{p.score} pts</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          {/* Rank highlight box */}
          {animalDef && (
            <div style={{
              background: animalDef.gradient || 'var(--bg-warm)',
              padding: 'var(--space-lg)',
              borderRadius: 'var(--radius-lg)',
              textAlign: 'center',
              boxShadow: 'var(--shadow-md)'
            }}>
              <span style={{ fontSize: '3rem' }}>{animalDef.emoji}</span>
              <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 900, marginTop: 'var(--space-sm)' }}>
                {animalDef.name} Standings
              </h3>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
                You are compared only with other {animalDef.name}s.
              </p>
              <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 900 }}>
                Rank #{myAnimalRank} <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 600, color: 'var(--text-secondary)' }}>of {totalAnimalCount}</span>
              </div>
            </div>
          )}

          <div className="card" style={{ padding: 'var(--space-sm)' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {animalSorted.map((p, index) => {
                const isMe = p.id === currentPlayerId;
                const rank = index + 1;

                return (
                  <div
                    key={p.id}
                    className={`leaderboard-row ${isMe ? 'leaderboard-row--me' : ''}`}
                  >
                    <span className="leaderboard-rank">{rank}</span>
                    <span className="leaderboard-name">
                      {p.name} {isMe && '(You)'}
                    </span>
                    <span className="leaderboard-score">{p.score} pts</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
