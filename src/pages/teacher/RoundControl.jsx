import React, { useState, useEffect, useRef } from 'react';
import { db, ref, update, push, set, kickPlayer } from '../../config/firebase.js';
import { onValue } from 'firebase/database';
import { useToast } from '../../components/Toast.jsx';
import Timer from '../../components/Timer.jsx';
import GroupCard from '../../components/GroupCard.jsx';
import { now } from '../../utils/helpers.js';

export default function RoundControl({ gameState, players, groups, currentRoundConfig }) {
  const addToast = useToast();
  const [logs, setLogs] = useState([]);
  const feedEndRef = useRef(null);

  // Fetch event logs
  useEffect(() => {
    const logsRef = ref(db, 'logs');
    const unsubscribe = onValue(logsRef, (snapshot) => {
      const data = snapshot.val() || {};
      // Sort chronological (oldest to newest) to display bottom-to-top
      const sortedLogs = Object.values(data).sort((a, b) => a.timestamp - b.timestamp);
      setLogs(sortedLogs.slice(-25)); // Keep last 25 logs
    });
    return () => unsubscribe();
  }, []);

  // Scroll to bottom when logs update
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleStartTimer = async () => {
    const end = Date.now() + 90 * 1000; // Always 1m 30s initial duration
    try {
      await update(ref(db, 'game'), {
        timerRunning: true,
        timerEnd: end,
        timerRemaining: null,
        challengeRevealed: true
      });
      
      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${gameState.currentRound} started & challenge revealed (90s)`,
        timestamp: now()
      });
    } catch (err) {
      console.error(err);
      addToast('Failed to start timer', 'error');
    }
  };

  const handlePauseTimer = async () => {
    const rem = Math.max(0, Math.ceil((gameState.timerEnd - Date.now()) / 1000));
    try {
      await update(ref(db, 'game'), {
        timerRunning: false,
        timerRemaining: rem
      });

      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${gameState.currentRound} timer paused at ${rem}s`,
        timestamp: now()
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleResumeTimer = async () => {
    const rem = gameState.timerRemaining || 90;
    const end = Date.now() + rem * 1000;
    try {
      await update(ref(db, 'game'), {
        timerRunning: true,
        timerEnd: end,
        timerRemaining: null
      });

      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${gameState.currentRound} timer resumed with ${rem}s left`,
        timestamp: now()
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleAdjustTime = async (amount) => {
    try {
      const updates = {};
      if (gameState.timerRunning) {
        const newEnd = gameState.timerEnd + amount * 1000;
        updates['game/timerEnd'] = newEnd;
        
        const rem = Math.max(0, Math.ceil((newEnd - Date.now()) / 1000));
        const logRef = push(ref(db, 'logs'));
        await set(logRef, {
          text: `Round ${gameState.currentRound} timer adjusted by +${amount}s (now ${rem}s)`,
          timestamp: now()
        });
      } else {
        const newRem = Math.max(0, (gameState.timerRemaining || 0) + amount);
        updates['game/timerRemaining'] = newRem;

        const logRef = push(ref(db, 'logs'));
        await set(logRef, {
          text: `Round ${gameState.currentRound} paused timer adjusted by +${amount}s (now ${newRem}s)`,
          timestamp: now()
        });
      }
      await update(ref(db), updates);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetTimer = async () => {
    try {
      await update(ref(db, 'game'), {
        timerRunning: false,
        timerEnd: 0,
        timerRemaining: 0
      });

      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${gameState.currentRound} timer was reset`,
        timestamp: now()
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleEndRound = async () => {
    try {
      await update(ref(db, 'game'), {
        timerRunning: false,
        state: 'scoring'
      });

      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${gameState.currentRound} ended. Scoring mode active.`,
        timestamp: now()
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleRevealChallenge = async () => {
    const end = Date.now() + 90 * 1000; // Also starts 1m 30s timer
    try {
      await update(ref(db, 'game'), {
        challengeRevealed: true,
        timerRunning: true,
        timerEnd: end,
        timerRemaining: null
      });

      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${gameState.currentRound} challenge revealed and timer started (90s)`,
        timestamp: now()
      });
    } catch (err) {
      console.error(err);
    }
  };

  const activeGroups = Object.values(groups).filter(g => g.round === gameState.currentRound);

  return (
    <div className="dashboard animate-fadeIn" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', padding: 'var(--space-md) var(--space-lg)' }}>
      
      {/* Top Banner: simple compact challenge description */}
      <div className="card" style={{ padding: '16px var(--space-md)', background: 'var(--bg-card)', borderLeft: '4px solid var(--accent-sky)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        {!gameState?.challengeRevealed ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', width: '100%', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              Round {gameState.currentRound} Challenge is Hidden
            </span>
            <button onClick={handleRevealChallenge} className="btn btn--primary">
              Reveal Challenge to Students
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-sm)' }}>
              <span style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800, color: 'var(--accent-sky)', textTransform: 'uppercase' }}>
                Round {gameState.currentRound} Requirement:
              </span>
              <strong style={{ fontSize: 'var(--font-size-lg)', color: 'var(--text-primary)', fontWeight: 900 }}>
                {currentRoundConfig?.requirement}
              </strong>
            </div>
            {currentRoundConfig?.solidarityRule && (
              <span className="badge badge--gold" style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, padding: '4px 10px' }}>
                Solidarity: {currentRoundConfig?.solidarityDescription}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 'var(--space-lg)' }}>
        
        {/* Left Column: Live Feed & Active Groups (The biggest components) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
          
          {/* Live Activity Feed */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', height: '360px' }}>
            <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 800, borderBottom: '2px solid var(--bg-cream)', paddingBottom: '6px', margin: 0 }}>
              Live Activity Feed
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
              {logs.map((log, index) => (
                <div key={index} style={{
                  fontSize: 'var(--font-size-xs)',
                  padding: '6px var(--space-sm)',
                  background: 'var(--bg-cream)',
                  borderRadius: 'var(--radius-sm)',
                  lineHeight: 1.3
                }}>
                  <span style={{ fontSize: '9px', color: 'var(--text-muted)', marginRight: '6px' }}>
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <strong>{log.text}</strong>
                </div>
              ))}
              <div ref={feedEndRef} />
              {logs.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-md)', fontSize: 'var(--font-size-sm)' }}>
                  No activities logged yet.
                </div>
              )}
            </div>
          </div>

          {/* Active Groups Display */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 800, margin: 0 }}>
              Active Groups ({activeGroups.length})
            </h3>
            <div style={{ 
              display: 'flex', 
              flexWrap: 'wrap', 
              gap: 'var(--space-md)', 
              justifyContent: 'flex-start' 
            }}>
              {activeGroups.map(group => (
                <GroupCard
                  key={group.id}
                  group={group}
                  players={players}
                  currentRound={gameState.currentRound}
                />
              ))}
              {activeGroups.length === 0 && (
                <div style={{ 
                  width: '100%', 
                  textAlign: 'center', 
                  padding: 'var(--space-xl)', 
                  color: 'var(--text-muted)', 
                  border: '2px dashed var(--bg-warm-dark)', 
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--font-size-sm)'
                }}>
                  Waiting for students to form groups...
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Timer Control & Manage Students (The small components) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
          
          {/* Timer Control Box */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', padding: 'var(--space-md)' }}>
            <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, margin: 0, borderBottom: '2px solid var(--bg-cream)', paddingBottom: '4px' }}>
              Timer Control
            </h3>
            
            <Timer 
              timerEnd={gameState.timerEnd} 
              timerRunning={gameState.timerRunning} 
              timerRemaining={gameState.timerRemaining}
            />

            {/* Play/Pause controls */}
            {!gameState.timerEnd && !gameState.timerRemaining ? (
              <button onClick={handleStartTimer} className="btn btn--success btn--full">
                Start Timer (1:30)
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', width: '100%' }}>
                <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
                  {gameState.timerRunning ? (
                    <button onClick={handlePauseTimer} className="btn btn--secondary" style={{ flex: 1 }}>
                      Pause
                    </button>
                  ) : (
                    <button onClick={handleResumeTimer} className="btn btn--success" style={{ flex: 1 }}>
                      Resume
                    </button>
                  )}
                  <button onClick={handleResetTimer} className="btn btn--danger btn--small">
                    Reset
                  </button>
                </div>
                
                {/* Active adjustment buttons */}
                <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                  <button onClick={() => handleAdjustTime(5)} className="btn btn--small btn--ghost" style={{ flex: 1, padding: '4px 0', fontSize: '10px' }}>+5s</button>
                  <button onClick={() => handleAdjustTime(10)} className="btn btn--small btn--ghost" style={{ flex: 1, padding: '4px 0', fontSize: '10px' }}>+10s</button>
                  <button onClick={() => handleAdjustTime(30)} className="btn btn--small btn--ghost" style={{ flex: 1, padding: '4px 0', fontSize: '10px' }}>+30s</button>
                </div>
              </div>
            )}

            <button onClick={handleEndRound} className="btn btn--danger btn--full btn--small" style={{ marginTop: 'var(--space-xs)' }}>
              End Round & Score
            </button>
          </div>

          {/* Manage Students */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', maxHeight: '250px' }}>
            <h3 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, borderBottom: '2px solid var(--bg-cream)', paddingBottom: '4px', margin: 0 }}>
              Manage Students ({Object.keys(players).length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto', flex: 1 }}>
              {Object.entries(players).map(([id, p]) => (
                <div key={id} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '4px 6px',
                  background: 'var(--bg-cream)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '11px'
                }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '160px' }}>
                    <strong>{p.name}</strong> 
                    <span style={{ color: 'var(--text-secondary)', marginLeft: '4px', fontSize: '9px' }}>
                      ({p.animal ? p.animal.toUpperCase() : 'NO ROLE'})
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to remove ${p.name} from the game?`)) {
                        kickPlayer(id, p, groups);
                      }
                    }}
                    className="btn btn--small btn--danger animate-scaleIn"
                    style={{ padding: '2px 4px', fontSize: '9px', minHeight: '18px' }}
                  >
                    Kick
                  </button>
                </div>
              ))}
              {Object.keys(players).length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-sm)', fontSize: 'var(--font-size-xs)' }}>
                  No students joined.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
