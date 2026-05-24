import React, { useState } from 'react';
import { usePlayers } from '../../hooks/usePlayers.js';
import { ANIMALS } from '../../config/animals.js';
import AnimalCard from '../../components/AnimalCard.jsx';

export default function EndGame({ player }) {
  const { players, loading } = usePlayers();
  const [flipped, setFlipped] = useState(false);

  if (loading || !player) {
    return (
      <div className="page animate-fadeIn" style={{ justifyContent: 'center' }}>
        <div className="card card--glass" style={{ textAlign: 'center' }}>
          <span className="spinner" style={{ margin: '0 auto var(--space-md)' }}></span>
          <p>Loading final results...</p>
        </div>
      </div>
    );
  }

  const allPlayers = Object.entries(players).map(([id, p]) => ({ id, ...p }));
  const overallSorted = [...allPlayers].sort((a, b) => b.score - a.score);

  const reflectionPrompts = [
    "Speciesism: Why did some animals have start bonuses and others had none or penalties?",
    "Solidarity: Did privileged animals (Cats, Birds) help the restricted ones, or focus on their own scores?",
    "Voice: How did it feel to be a Rabbit or Cow, unable to speak freely or move?",
    "Human Control: What does this simulation show about how humans value different animal lives?"
  ];

  return (
    <div className="page animate-fadeIn" style={{ gap: 'var(--space-md)', paddingBottom: 'var(--space-2xl)' }}>
      <div style={{ textAlign: 'center', margin: 'var(--space-md) 0' }}>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 900, color: 'var(--accent-coral)' }}>
          🏁 Game Over!
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          The final scores are in. Time to reveal all identities.
        </p>
      </div>

      {/* Interactive Card Flip */}
      {!flipped ? (
        <div 
          onClick={() => setFlipped(true)}
          className="card animate-float" 
          style={{ 
            textAlign: 'center', 
            cursor: 'pointer', 
            background: 'linear-gradient(135deg, var(--bg-warm-dark) 0%, var(--bg-warm) 100%)',
            border: '3px dashed var(--text-secondary)',
            padding: 'var(--space-2xl) var(--space-md)'
          }}
        >
          <span style={{ fontSize: '4rem' }}>❓</span>
          <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 900, marginTop: 'var(--space-sm)' }}>
            Tap to Flip Card!
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
            Reveal your true animal identity and final rules.
          </p>
        </div>
      ) : (
        <div className="animate-scaleIn" style={{ width: '100%' }}>
          <AnimalCard animalKey={player.animal} showDetails={true} flipped={true} />
          <div style={{
            background: 'linear-gradient(135deg, var(--accent-gold), #FFE08A)',
            padding: 'var(--space-md)',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
            boxShadow: 'var(--shadow-glow)',
            marginTop: 'var(--space-md)'
          }}>
            <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
              Final Score
            </span>
            <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, margin: 0 }}>
              {player.score || 0} points
            </h2>
          </div>
        </div>
      )}

      {/* Final Class Leaderboard (REVEALED) */}
      <div className="card" style={{ padding: 'var(--space-sm)', marginTop: 'var(--space-md)' }}>
        <h3 style={{ padding: 'var(--space-md) var(--space-md) var(--space-sm)', fontSize: 'var(--font-size-lg)', fontWeight: 900, textAlign: 'center' }}>
          🏆 Final Revealed Leaderboard
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {overallSorted.map((p, index) => {
            const isMe = p.id === player.id;
            const rank = index + 1;
            const animalDef = ANIMALS[p.animal];

            return (
              <div
                key={p.id}
                className={`leaderboard-row ${isMe ? 'leaderboard-row--me' : ''}`}
                style={{ justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
                  <span className={`leaderboard-rank leaderboard-rank--${rank <= 3 ? rank : 'other'}`}>
                    {rank}
                  </span>
                  <span style={{ fontSize: '1.5rem' }}>{animalDef?.emoji || '❓'}</span>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span className="leaderboard-name" style={{ fontSize: 'var(--font-size-md)' }}>{p.name}</span>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                      {animalDef?.name || 'Spectator'}
                    </span>
                  </div>
                </div>
                <span className="leaderboard-score">{p.score} pts</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reflection prompts */}
      <div className="card card--warm" style={{ borderLeft: '4px solid var(--accent-lavender)' }}>
        <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 900, marginBottom: 'var(--space-sm)' }}>
          💬 Discussion & Reflection Prompts
        </h3>
        <ul style={{ paddingLeft: 'var(--space-md)', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', fontSize: 'var(--font-size-sm)' }}>
          {reflectionPrompts.map((prompt, i) => (
            <li key={i} style={{ color: 'var(--text-primary)' }}>{prompt}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
