import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { db, ref, update, set, kickPlayer } from '../../config/firebase.js';
import { distributeAnimals, createAssignmentArray } from '../../utils/distribution.js';
import { useToast } from '../../components/Toast.jsx';

export default function Lobby({ players, gameState }) {
  const addToast = useToast();
  const [showConfirm, setShowConfirm] = useState(false);
  const [starting, setStarting] = useState(false);
  const [distBreakdown, setDistBreakdown] = useState(null);
  const [assignments, setAssignments] = useState([]);

  const playerList = Object.entries(players).map(([id, p]) => ({ id, ...p }));
  const count = playerList.length;
  const joinUrl = window.location.origin;

  const handleToggleTestMode = async () => {
    try {
      const newTestMode = !gameState?.testMode;
      await update(ref(db, 'game'), { testMode: newTestMode });
    } catch (err) {
      console.error(err);
      addToast('Failed to toggle Test Mode', 'error');
    }
  };

  const handleAddMockPlayers = async () => {
    if (!gameState?.testMode) {
      addToast('Please enable Test Mode first', 'error');
      return;
    }
    const mockNames = [
      'Bot Chicken A',
      'Bot Chicken B',
      'Bot Cow',
      'Bot Rabbit',
      'Bot Dog',
      'Bot Cat',
      'Bot Bird'
    ];
    try {
      const updates = {};
      mockNames.forEach((name, idx) => {
        const id = `bot-${idx}-${Date.now().toString(36)}`;
        updates[`players/${id}`] = {
          name,
          score: 0,
          penalties: 0,
          groupId: null,
          joinedAt: Date.now() + idx,
          isBot: true
        };
      });
      await update(ref(db), updates);
    } catch (err) {
      console.error(err);
      addToast('Failed to add bot players', 'error');
    }
  };

  const handlePrepareStart = () => {
    const isTestMode = gameState?.testMode;
    if (count < 8 && !isTestMode) {
      addToast('Need at least 8 players to start the game', 'error');
      return;
    }

    try {
      const dist = distributeAnimals(count, isTestMode);
      const assign = createAssignmentArray(dist);
      setDistBreakdown(dist);
      setAssignments(assign);
      setShowConfirm(true);
    } catch (err) {
      console.error(err);
      addToast(err.message, 'error');
    }
  };

  const handleConfirmStart = async () => {
    setStarting(true);
    try {
      const updates = {};
      
      // Clear groups and pending scores from any previous games
      updates['groups'] = null;
      updates['pendingScores'] = null;

      // Assign animal role to each player
      playerList.forEach((player, index) => {
        const assignedAnimal = assignments[index];
        updates[`players/${player.id}/animal`] = assignedAnimal;
        updates[`players/${player.id}/score`] = 0;
        updates[`players/${player.id}/groupId`] = null;
        updates[`players/${player.id}/roundScores`] = null;
      });

      // Update game state, preserving testMode
      updates['game'] = {
        state: 'round',
        currentRound: 1,
        timerRunning: false,
        timerEnd: 0,
        timerRemaining: 0,
        challengeRevealed: false,
        leaderboardVisible: false,
        animalsRevealed: false,
        testMode: gameState?.testMode || false
      };

      await update(ref(db), updates);
    } catch (err) {
      console.error(err);
      addToast('Failed to start game', 'error');
    } finally {
      setStarting(false);
      setShowConfirm(false);
    }
  };

  return (
    <div className="page page--wide animate-fadeIn" style={{ gap: 'var(--space-lg)', paddingBottom: 'var(--space-2xl)' }}>
      <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 900, textAlign: 'center', width: '100%' }}>
        Classroom Lobby
      </h1>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 'var(--space-lg)',
        width: '100%'
      }}>
        {/* Connection details */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-md)' }}>
          <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800 }}>Student Join QR</h2>
          <div style={{ background: '#FFF', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-sm)' }}>
            <QRCodeSVG value={joinUrl} size={200} />
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>Scan to join or visit:</p>
            <strong style={{ fontSize: 'var(--font-size-lg)', color: 'var(--accent-sky)' }}>{joinUrl}</strong>
          </div>
        </div>

        {/* Test Mode Controls */}
        <div className="card animate-fadeIn" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', justifyContent: 'center' }}>
          <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800 }}>Test Settings</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
            Enable Test Mode to start with fewer than 8 players and get testing shortcuts.
          </p>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-sm)', background: 'var(--bg-warm)', borderRadius: 'var(--radius-md)' }}>
            <span style={{ fontWeight: 700 }}>Enable Test Mode</span>
            <button 
              onClick={handleToggleTestMode} 
              className={`btn btn--small ${gameState?.testMode ? 'btn--success' : 'btn--secondary'}`}
              style={{ minWidth: '80px' }}
            >
              {gameState?.testMode ? 'ON' : 'OFF'}
            </button>
          </div>

          <button
            onClick={handleAddMockPlayers}
            disabled={!gameState?.testMode}
            className="btn btn--secondary btn--full"
          >
            Add 7 Bot Players
          </button>
        </div>

        {/* Players joined list */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--bg-cream)', paddingBottom: 'var(--space-sm)' }}>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800 }}>Joined Students</h2>
            <span className="badge badge--sky" style={{ fontSize: 'var(--font-size-sm)' }}>{count} Joined</span>
          </div>

          <div style={{ 
            maxHeight: '300px', 
            overflowY: 'auto',
            display: 'flex', 
            flexDirection: 'column', 
            gap: 'var(--space-sm)'
          }}>
            {playerList.map(p => (
              <div key={p.id} style={{ 
                padding: 'var(--space-sm) var(--space-md)', 
                background: 'var(--bg-warm)', 
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontWeight: 600
              }}>
                <span>{p.name}</span>
                <button
                  onClick={() => {
                    if (window.confirm(`Are you sure you want to remove ${p.name}?`)) {
                      kickPlayer(p.id, p, null);
                    }
                  }}
                  className="btn btn--small btn--danger animate-scaleIn"
                  style={{ padding: '4px 8px', fontSize: '11px', minHeight: '24px' }}
                >
                  Kick
                </button>
              </div>
            ))}
            {count === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-lg)' }}>
                Waiting for students to join...
              </div>
            )}
          </div>


          <button
            onClick={handlePrepareStart}
            disabled={(count < 8 && !gameState?.testMode) || starting}
            className="btn btn--primary btn--large btn--full"
            style={{ marginTop: 'auto' }}
          >
            {count < 8 && !gameState?.testMode ? 'Need at least 8 students' : 'Assign Roles & Start'}
          </button>
        </div>
      </div>

      {/* Confirmation Dialog Modal */}
      {showConfirm && distBreakdown && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 'var(--space-md)'
        }}>
          <div className="card animate-scaleIn" style={{ maxWidth: '480px', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 900 }}>Confirm Animal Role Assignment</h3>
            <p style={{ color: 'var(--text-secondary)' }}>
              Based on the {count} joined students, the following roles will be secretly distributed:
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 'var(--space-sm)',
              background: 'var(--bg-warm)',
              padding: 'var(--space-md)',
              borderRadius: 'var(--radius-md)'
            }}>
              <div style={{ display: 'flex', gap: '6px' }}>🐔 Chickens: <strong>{distBreakdown.chicken}</strong></div>
              <div style={{ display: 'flex', gap: '6px' }}>🐄 Cows: <strong>{distBreakdown.cow}</strong></div>
              <div style={{ display: 'flex', gap: '6px' }}>🐇 Rabbits: <strong>{distBreakdown.rabbit}</strong></div>
              <div style={{ display: 'flex', gap: '6px' }}>🐕 Dogs: <strong>{distBreakdown.dog}</strong></div>
              <div style={{ display: 'flex', gap: '6px' }}>🐱 Cats: <strong>{distBreakdown.cat}</strong></div>
              <div style={{ display: 'flex', gap: '6px' }}>🐦 Birds: <strong>{distBreakdown.bird}</strong></div>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-md)', marginTop: 'var(--space-sm)' }}>
              <button 
                onClick={() => setShowConfirm(false)} 
                disabled={starting}
                className="btn btn--secondary" 
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button 
                onClick={handleConfirmStart} 
                disabled={starting}
                className="btn btn--success" 
                style={{ flex: 1 }}
              >
                {starting ? 'Assigning...' : 'Let\'s Play!'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
