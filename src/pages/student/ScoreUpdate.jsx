import React, { useState, useEffect } from 'react';
import ScoreBreakdown from '../../components/ScoreBreakdown.jsx';

export default function ScoreUpdate({ player, currentRound }) {
  const [animatedScore, setAnimatedScore] = useState(0);

  const roundScore = player?.roundScores?.[currentRound];
  const totalScore = player?.score || 0;

  useEffect(() => {
    if (roundScore) {
      // Small animation to tick up the score
      let start = Math.max(0, totalScore - roundScore.total);
      setAnimatedScore(start);
      const timer = setInterval(() => {
        if (start < totalScore) {
          start++;
          setAnimatedScore(start);
        } else {
          clearInterval(timer);
        }
      }, 50);
      return () => clearInterval(timer);
    }
  }, [roundScore, totalScore]);

  if (!roundScore) {
    return (
      <div className="page animate-fadeIn" style={{ justifyContent: 'center', minHeight: 'calc(100vh - 40px)' }}>
        <div className="card card--glass" style={{ textAlign: 'center' }}>
          <span className="spinner" style={{ margin: '0 auto var(--space-md)' }}></span>
          <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800 }}>Calculating Scores...</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-xs)' }}>
            The teacher is currently reviewing group submissions and rolls.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page animate-fadeIn" style={{ gap: 'var(--space-md)', justifyContent: 'center', minHeight: 'calc(100vh - 40px)' }}>
      <div className="card card--glass" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div style={{ fontSize: '4rem' }}>📊</div>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900 }}>
          Round {currentRound} Complete!
        </h1>
        
        <ScoreBreakdown roundScore={roundScore} roundNumber={currentRound} />

        <div style={{
          background: 'linear-gradient(135deg, var(--accent-gold), #FFE08A)',
          padding: 'var(--space-md)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-glow)',
          marginTop: 'var(--space-sm)'
        }}>
          <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
            Total Score
          </span>
          <h2 style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
            {animatedScore} <span style={{ fontSize: 'var(--font-size-xl)' }}>points</span>
          </h2>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)', fontStyle: 'italic', marginTop: 'var(--space-sm)' }}>
          Waiting for the teacher to advance to the next round...
        </p>
      </div>
    </div>
  );
}
