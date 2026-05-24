import React, { useState, useEffect } from 'react';
import { db, ref, update, set, push, kickPlayer } from '../../config/firebase.js';
import { useToast } from '../../components/Toast.jsx';
import { calculateRoundScores, coinFlip } from '../../utils/scoring.js';
import { ANIMALS } from '../../config/animals.js';
import { ROUNDS } from '../../config/rounds.js';
import { now } from '../../utils/helpers.js';

export default function ScorePublication({ gameState, players, groups }) {
  const addToast = useToast();
  
  // Scoring parameters state
  const [cowRolls, setCowRolls] = useState({}); // { playerId: boolean }
  const [dogRolls, setDogRolls] = useState({}); // { playerId: boolean }
  const [penalties, setPenalties] = useState({}); // { playerId: number }
  const [rabbitExampleGroups, setRabbitExampleGroups] = useState({}); // { groupId: boolean }
  const [solidarityForfeits, setSolidarityForfeits] = useState({}); // { playerId: boolean }
  
  // Custom manual adjustment overrides
  const [overrides, setOverrides] = useState({}); // { playerId: number }

  const [searchQuery, setSearchQuery] = useState('');
  const [publishing, setPublishing] = useState(false);

  const currentRound = gameState?.currentRound || 1;
  const activeGroups = Object.values(groups).filter(g => g.round === currentRound);

  // Initialize random event rolls
  useEffect(() => {
    const initialCowRolls = {};
    const initialDogRolls = {};
    
    Object.entries(players).forEach(([id, player]) => {
      if (player.animal === 'cow') {
        initialCowRolls[id] = coinFlip();
      }
      if (player.animal === 'dog') {
        initialDogRolls[id] = coinFlip();
      }
    });

    setCowRolls(initialCowRolls);
    setDogRolls(initialDogRolls);
  }, [players]);

  // Calculate scores
  const calculated = calculateRoundScores(
    players,
    groups,
    currentRound,
    cowRolls,
    dogRolls,
    penalties,
    rabbitExampleGroups,
    solidarityForfeits
  );

  // Perform a single roll again
  const handleRoll = (id, type) => {
    const result = coinFlip();
    if (type === 'cow') {
      setCowRolls(prev => ({ ...prev, [id]: result }));
      addToast(`Rolled Cow: ${result ? '🔴 Bad Luck (-1 to Group)' : '🟢 Safe (0)'}`, 'info');
    } else {
      setDogRolls(prev => ({ ...prev, [id]: result }));
      addToast(`Rolled Dog: ${result ? '🟢 Extra Point (+1)' : '⚪ No Bonus (0)'}`, 'info');
    }
  };

  const handleApplyPenalty = (playerId) => {
    setPenalties(prev => ({
      ...prev,
      [playerId]: (prev[playerId] || 0) + 1
    }));
    addToast(`Added -1 penalty warning for student`, 'warning');
  };

  const handleRemovePenalty = (playerId) => {
    setPenalties(prev => ({
      ...prev,
      [playerId]: Math.max(0, (prev[playerId] || 0) - 1)
    }));
  };

  const handleOverrideScore = (playerId, amount) => {
    setOverrides(prev => ({
      ...prev,
      [playerId]: amount
    }));
  };

  const handleToggleSolidarityForfeit = (playerId) => {
    setSolidarityForfeits(prev => ({
      ...prev,
      [playerId]: !prev[playerId]
    }));
  };

  const handleToggleRabbitExample = (groupId) => {
    setRabbitExampleGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId]
    }));
  };

  const handlePublishScores = async () => {
    setPublishing(true);
    try {
      const updates = {};

      Object.entries(players).forEach(([id, player]) => {
        const scoreData = calculated[id] || { startBonus: 0, completionBonus: 0, groupBonus: 0, penalty: 0, total: 0 };
        
        // Apply manual override if specified
        const finalRoundScore = overrides[id] !== undefined ? overrides[id] : scoreData.total;
        const newTotalScore = (player.score || 0) + finalRoundScore;

        updates[`players/${id}/roundScores/${currentRound}`] = {
          startBonus: scoreData.startBonus,
          completionBonus: scoreData.completionBonus,
          groupBonus: scoreData.groupBonus,
          penalty: scoreData.penalty,
          override: overrides[id] !== undefined ? overrides[id] : null,
          total: finalRoundScore
        };
        updates[`players/${id}/score`] = newTotalScore;
        updates[`players/${id}/groupId`] = null; // Clear groups for next round
      });

      // Clear all active groups
      updates['groups'] = null;

      // Mark that leaderboard can become visible starting round 2
      if (currentRound >= 2) {
        updates['game/leaderboardVisible'] = true;
      }

      await update(ref(db), updates);

      // Log event
      const logRef = push(ref(db, 'logs'));
      await set(logRef, {
        text: `Round ${currentRound} scores successfully published!`,
        timestamp: now(),
        icon: '📊'
      });

      addToast('Scores published to student devices!', 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to publish scores', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleNextRound = async () => {
    const next = currentRound + 1;
    const isGameOver = next > ROUNDS.length;

    try {
      const updates = {};
      if (isGameOver) {
        updates['game/state'] = 'endgame';
        updates['game/animalsRevealed'] = true;
      } else {
        updates['game/state'] = 'round';
        updates['game/currentRound'] = next;
        updates['game/timerEnd'] = 0;
        updates['game/timerRunning'] = false;
      }

      await update(ref(db), updates);
      addToast(isGameOver ? 'Game transitioned to End Game!' : `Round ${next} started!`, 'success');
    } catch (err) {
      console.error(err);
    }
  };

  // Search filtered players
  const filteredPlayers = Object.entries(players)
    .map(([id, p]) => ({ id, ...p }))
    .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="page page--full animate-fadeIn" style={{ gap: 'var(--space-md)', paddingBottom: 'var(--space-2xl)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', borderBottom: '2px solid var(--bg-warm-dark)', paddingBottom: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900 }}>
            📊 Score Calculator & Publication
          </h1>
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
            Review, resolve random rolls, apply penalties, and publish.
          </span>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
          <button
            onClick={handlePublishScores}
            disabled={publishing}
            className="btn btn--success"
          >
            {publishing ? 'Publishing...' : '📢 Publish Scores'}
          </button>
          <button
            onClick={handleNextRound}
            className="btn btn--primary"
          >
            {currentRound >= ROUNDS.length ? '🏁 Go to End Game' : '⏩ Start Next Round'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 'var(--space-lg)', width: '100%' }}>
        
        {/* Left Area: Scoring Review Table */}
        <div className="card" style={{ overflowX: 'auto', padding: 'var(--space-sm)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 'var(--font-size-sm)' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--bg-warm-dark)', fontWeight: 800 }}>
                <th style={{ padding: '12px' }}>Name</th>
                <th>Animal Role</th>
                <th>Group Status</th>
                <th>🎁 Start</th>
                <th>👥 Completion</th>
                <th>🎲 Rolls/Events</th>
                <th>⚠️ Penalty</th>
                <th style={{ paddingRight: '12px' }}>Round Score</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(players).map(([id, p]) => {
                const anim = ANIMALS[p.animal];
                const scoreData = calculated[id] || { startBonus: 0, completionBonus: 0, groupBonus: 0, penalty: 0, total: 0 };
                const playerGroup = p.groupId ? groups[p.groupId] : null;

                return (
                  <tr key={id} style={{ borderBottom: '1px solid var(--bg-warm)', fontWeight: 600 }}>
                    <td style={{ padding: '12px' }}>{p.name}</td>
                    <td>{anim ? `${anim.emoji} ${anim.name}` : 'Unknown'}</td>
                    <td>
                      {playerGroup ? (
                        <span style={{ color: playerGroup.valid ? 'var(--accent-mint-hover)' : 'var(--accent-coral)' }}>
                          {playerGroup.name} ({playerGroup.valid ? 'Valid' : 'Invalid'})
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Solo</span>
                      )}
                    </td>
                    <td>+{scoreData.startBonus}</td>
                    <td>+{scoreData.completionBonus}</td>
                    
                    {/* Rolls & Events resolver */}
                    <td>
                      {p.animal === 'cow' && (
                        <button onClick={() => handleRoll(id, 'cow')} className="btn btn--small btn--ghost" style={{ padding: '2px 6px', fontSize: '10px' }}>
                          🐄 {cowRolls[id] ? '🔴 Roll Fail' : '🟢 Roll OK'}
                        </button>
                      )}
                      {p.animal === 'dog' && (
                        <button onClick={() => handleRoll(id, 'dog')} className="btn btn--small btn--ghost" style={{ padding: '2px 6px', fontSize: '10px' }}>
                          🐕 {dogRolls[id] ? '🟢 Roll Bonus' : '⚪ Roll No'}
                        </button>
                      )}
                      {p.animal === 'rabbit' && playerGroup && (
                        <button onClick={() => handleToggleRabbitExample(p.groupId)} className="btn btn--small btn--ghost" style={{ padding: '2px 6px', fontSize: '10px' }}>
                          🐇 {rabbitExampleGroups[p.groupId] ? '🔴 Selected Example' : '⚪ Select Group'}
                        </button>
                      )}
                      {ROUNDS[currentRound - 1]?.solidarityRule && (anim?.key === 'cat' || anim?.key === 'bird') && (
                        <label style={{ fontSize: '10px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={!!solidarityForfeits[id]}
                            onChange={() => handleToggleSolidarityForfeit(id)}
                          />
                          Forfeit Bonus
                        </label>
                      )}
                      {p.animal !== 'cow' && p.animal !== 'dog' && p.animal !== 'rabbit' && !ROUNDS[currentRound - 1]?.solidarityRule && '-'}
                    </td>
                    
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <button onClick={() => handleRemovePenalty(id)} className="btn btn--small btn--ghost" style={{ padding: '0 4px', minWidth: '24px' }}>-</button>
                        <span>{scoreData.penalty}</span>
                        <button onClick={() => handleApplyPenalty(id)} className="btn btn--small btn--ghost" style={{ padding: '0 4px', minWidth: '24px' }}>+</button>
                      </div>
                    </td>
                    
                    <td style={{ paddingRight: '12px' }}>
                      <input
                        type="number"
                        value={overrides[id] !== undefined ? overrides[id] : scoreData.total}
                        onChange={(e) => handleOverrideScore(id, parseInt(e.target.value) || 0)}
                        style={{
                          width: '50px',
                          padding: '4px',
                          fontWeight: 'bold',
                          textAlign: 'center',
                          borderRadius: '4px',
                          border: overrides[id] !== undefined ? '2px solid var(--accent-gold)' : '1px solid var(--bg-warm-dark)'
                        }}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Right Area: Search, Penalty & Kick panel */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <h3 style={{ fontSize: 'var(--font-size-md)', fontWeight: 800 }}>👥 Manage Students</h3>
          
          <input
            type="text"
            className="input"
            placeholder="Search student..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ fontSize: 'var(--font-size-sm)', padding: '8px 12px' }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', maxHeight: '350px', overflowY: 'auto' }}>
            {filteredPlayers.map(p => (
              <div key={p.id} style={{
                padding: 'var(--space-sm)',
                background: 'var(--bg-cream)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <strong>{p.name}</strong>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block' }}>
                    {ANIMALS[p.animal]?.name || 'No Role'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    onClick={() => handleApplyPenalty(p.id)}
                    className="btn btn--small btn--secondary"
                    style={{ padding: '4px 8px', minHeight: '28px', fontSize: '11px' }}
                  >
                    ⚠️ Penalty
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to remove ${p.name} from the game?`)) {
                        kickPlayer(p.id, p, groups);
                        addToast(`${p.name} has been kicked.`, 'info');
                      }
                    }}
                    className="btn btn--small btn--danger animate-scaleIn"
                    style={{ padding: '4px 8px', minHeight: '28px', fontSize: '11px' }}
                  >
                    Kick
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
