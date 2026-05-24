import React, { useState, useEffect } from 'react';
import { db, ref, update, push, kickPlayer } from '../../config/firebase.js';
import { useToast } from '../../components/Toast.jsx';
import Timer from '../../components/Timer.jsx';
import GroupCard from '../../components/GroupCard.jsx';
import { now } from '../../utils/helpers.js';

export default function RoundControl({ gameState, players, groups, currentRoundConfig }) {
  const addToast = useToast();
  const [duration, setDuration] = useState(90); // default 90s
  const [logs, setLogs] = useState([]);

  // Fetch event logs
  useEffect(() => {
    const logsRef = ref(db, 'logs');
    // We will subscribe to logs in parent App.jsx and pass down, 
    // or just listen locally here
    const unsubscribe = onValue(logsRef, (snapshot) => {
      const data = snapshot.val() || {};
      const sortedLogs = Object.values(data).sort((a, b) => b.timestamp - a.timestamp);
      setLogs(sortedLogs.slice(0, 15)); // last 15 logs
    });
    return () => unsubscribe();
  }, []);

  const handleStartTimer = async () => {
    const end = Date.now() + duration * 1000;
    try {
      await update(ref(db, 'game'), {
        timerRunning: true,
        timerEnd: end
      });
      
      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${gameState.currentRound} timer started (${duration}s)`,
        timestamp: now(),
        icon: '⏱️'
      });

      addToast('Timer started!', 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to start timer', 'error');
    }
  };

  const handlePauseTimer = async () => {
    try {
      await update(ref(db, 'game'), {
        timerRunning: false
      });
      addToast('Timer paused', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetTimer = async () => {
    try {
      await update(ref(db, 'game'), {
        timerRunning: false,
        timerEnd: 0
      });
      addToast('Timer reset', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const adjustTimer = (amount) => {
    setDuration(prev => Math.max(10, prev + amount));
    addToast(`Timer duration set to ${duration + amount}s`, 'info');
  };

  const handleEndRound = async () => {
    try {
      // First pause timer
      await update(ref(db, 'game'), {
        timerRunning: false,
        state: 'scoring'
      });

      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${gameState.currentRound} ended. Scoring mode active.`,
        timestamp: now(),
        icon: '✅'
      });

      addToast('Round ended. Proceed to scoring review.', 'success');
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleValid = async (groupId, isValid) => {
    try {
      await update(ref(db, `groups/${groupId}`), { valid: isValid });
      
      const groupName = groups[groupId]?.name || 'Group';
      // Log
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Teacher marked ${groupName} as ${isValid ? 'VALID' : 'INVALID'}`,
        timestamp: now(),
        icon: isValid ? '📋' : '⚠️'
      });

      addToast(`${groupName} set to ${isValid ? 'valid' : 'invalid'}`, 'success');
    } catch (err) {
      console.error(err);
    }
  };

  const activeGroups = Object.values(groups).filter(g => g.round === gameState.currentRound);

  return (
    <div className="dashboard animate-fadeIn">
      {/* Left Column: Control Panel */}
      <div className="dashboard__main">
        <div className="card card--animal" style={{ '--animal-color': 'var(--accent-sky)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="badge badge--sky" style={{ fontSize: 'var(--font-size-sm)' }}>
              Round {gameState.currentRound} Active
            </span>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              Challenge Screen
            </span>
          </div>

          <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, marginTop: 'var(--space-sm)' }}>
            {currentRoundConfig?.name}
          </h2>
          <p style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
            "{currentRoundConfig?.narrative}"
          </p>

          <div style={{
            background: 'var(--bg-warm)',
            padding: 'var(--space-md)',
            borderRadius: 'var(--radius-md)',
            borderLeft: '4px solid var(--accent-sky)',
            marginBottom: 'var(--space-lg)'
          }}>
            <strong>Requirement:</strong> {currentRoundConfig?.requirement}
          </div>

          {currentRoundConfig?.teacherNote && (
            <div style={{
              background: 'var(--bg-cream)',
              padding: 'var(--space-md)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--font-size-sm)',
              border: '1px solid var(--bg-warm-dark)',
              color: 'var(--text-secondary)',
              marginBottom: 'var(--space-md)'
            }}>
              💡 <strong>Teacher Cue:</strong> {currentRoundConfig.teacherNote}
            </div>
          )}
        </div>

        {/* Timer Panel */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', alignItems: 'center' }}>
          <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800 }}>Timer Control</h3>
          
          <Timer timerEnd={gameState.timerEnd} timerRunning={gameState.timerRunning} />

          <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button onClick={handleStartTimer} className="btn btn--success">▶ Start Timer</button>
            <button onClick={handlePauseTimer} className="btn btn--secondary">⏸ Pause</button>
            <button onClick={handleResetTimer} className="btn btn--secondary">🔄 Reset</button>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button onClick={() => adjustTimer(-30)} className="btn btn--small btn--secondary">-30s</button>
            <button onClick={() => adjustTimer(-10)} className="btn btn--small btn--secondary">-10s</button>
            <span style={{ padding: '8px var(--space-md)', fontWeight: 700, background: 'var(--bg-warm)', borderRadius: 'var(--radius-sm)' }}>
              Preset: {duration}s
            </span>
            <button onClick={() => adjustTimer(10)} className="btn btn--small btn--secondary">+10s</button>
            <button onClick={() => adjustTimer(30)} className="btn btn--small btn--secondary">+30s</button>
          </div>

          <button onClick={handleEndRound} className="btn btn--danger btn--full btn--large" style={{ marginTop: 'var(--space-md)' }}>
            ⏹ End Round & Calculate Scores
          </button>
        </div>

        {/* Group list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800 }}>
            Active Groups ({activeGroups.length})
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-md)' }}>
            {activeGroups.map(group => (
              <GroupCard
                key={group.id}
                group={group}
                players={players}
                isTeacher={true}
                onValidToggle={handleToggleValid}
              />
            ))}
            {activeGroups.length === 0 && (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-muted)' }}>
                No student groups formed yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Event Log & Student Manager */}
      <div className="dashboard__sidebar" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        {/* Live Activity Feed */}
        <div className="card" style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 'var(--space-md)', maxHeight: '350px' }}>
          <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800, borderBottom: '2px solid var(--bg-cream)', paddingBottom: 'var(--space-sm)' }}>
            ⚡ Live Activity Feed
          </h3>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-sm)',
            overflowY: 'auto',
            flex: 1
          }}>
            {logs.map((log, index) => (
              <div key={index} style={{
                fontSize: 'var(--font-size-sm)',
                display: 'flex',
                gap: 'var(--space-sm)',
                padding: '8px var(--space-md)',
                background: 'var(--bg-cream)',
                borderRadius: 'var(--radius-md)',
                lineHeight: 1.4
              }}>
                <span>{log.icon || '🟢'}</span>
                <div>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block' }}>
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <strong>{log.text}</strong>
                </div>
              </div>
            ))}
            {logs.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-lg)' }}>
                No activities logged yet.
              </div>
            )}
          </div>
        </div>

        {/* Manage Students */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', maxHeight: '250px' }}>
          <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 800, borderBottom: '2px solid var(--bg-cream)', paddingBottom: 'var(--space-sm)' }}>
            👥 Manage Students ({Object.keys(players).length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', overflowY: 'auto', flex: 1 }}>
            {Object.entries(players).map(([id, p]) => (
              <div key={id} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px var(--space-sm)',
                background: 'var(--bg-cream)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-xs)'
              }}>
                <div>
                  <strong>{p.name}</strong> 
                  <span style={{ color: 'var(--text-secondary)', marginLeft: 'var(--space-xs)' }}>
                    ({p.animal ? p.animal.toUpperCase() : 'NO ROLE'})
                  </span>
                </div>
                <button
                  onClick={() => {
                    if (window.confirm(`Are you sure you want to remove ${p.name} from the game?`)) {
                      kickPlayer(id, p, groups);
                      addToast(`${p.name} has been kicked.`, 'info');
                    }
                  }}
                  className="btn btn--small btn--danger animate-scaleIn"
                  style={{ padding: '2px 6px', fontSize: '10px', minHeight: '20px' }}
                >
                  Kick
                </button>
              </div>
            ))}
            {Object.keys(players).length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-md)' }}>
                No students joined.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Extra import helper for onValue inside local file
import { onValue, set } from 'firebase/database';
