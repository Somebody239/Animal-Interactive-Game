import React, { useState } from 'react';
import { db, ref, update, push, remove } from '../../config/firebase.js';
import { getNextGroupName } from '../../utils/helpers.js';
import { useToast } from '../../components/Toast.jsx';
import { validateGroup } from '../../utils/scoring.js';
import { ROUNDS } from '../../config/rounds.js';

export default function GroupPanel({ player, players, groups, currentRound, gameState }) {
  const addToast = useToast();
  const [loading, setLoading] = useState(false);
  const [cowAlertOpen, setCowAlertOpen] = useState(false);
  const [actionPending, setActionPending] = useState(null); // { type: 'join' | 'create', id?: string }

  const currentGroupId = player?.groupId;
  const currentGroup = currentGroupId ? groups[currentGroupId] : null;

  const handleToggleMember = async (otherId, otherName, inGroup) => {
    if (!currentGroupId) return;
    setLoading(true);
    try {
      const updates = {};
      const currentMembers = { ...currentGroup.members };
      
      if (inGroup) {
        delete currentMembers[otherId];
        const remainingKeys = Object.keys(currentMembers);
        if (remainingKeys.length === 0) {
          updates[`groups/${currentGroupId}`] = null;
        } else {
          updates[`groups/${currentGroupId}/members/${otherId}`] = null;
          updates[`groups/${currentGroupId}/valid`] = validateGroup({ members: currentMembers }, players, ROUNDS[currentRound - 1]);
        }
        updates[`players/${otherId}/groupId`] = null;
      } else {
        const otherPlayer = players[otherId];
        if (otherPlayer?.groupId) {
          const oldGroup = groups[otherPlayer.groupId];
          if (oldGroup) {
            const rem = Object.keys(oldGroup.members || {}).filter(id => id !== otherId);
            if (rem.length === 0) {
              updates[`groups/${otherPlayer.groupId}`] = null;
            } else {
              updates[`groups/${otherPlayer.groupId}/members/${otherId}`] = null;
              const remObj = {};
              rem.forEach(id => { remObj[id] = oldGroup.members[id]; });
              updates[`groups/${otherPlayer.groupId}/valid`] = validateGroup({ members: remObj }, players, ROUNDS[currentRound - 1]);
            }
          }
        }
        currentMembers[otherId] = otherName;
        updates[`groups/${currentGroupId}/members/${otherId}`] = otherName;
        updates[`groups/${currentGroupId}/valid`] = validateGroup({ members: currentMembers }, players, ROUNDS[currentRound - 1]);
        updates[`players/${otherId}/groupId`] = currentGroupId;
      }
      await update(ref(db), updates);
      addToast(inGroup ? 'Removed member' : 'Added member', 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to modify group membership', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAutoCreateTestGroup = async () => {
    setLoading(true);
    try {
      let groupId = currentGroupId;
      const updates = {};
      
      // 1. Create group if needed
      if (!groupId) {
        const groupRef = push(ref(db, 'groups'));
        groupId = groupRef.key;
        const groupName = getNextGroupName();
        updates[`groups/${groupId}`] = {
          id: groupId,
          name: groupName,
          createdBy: player.id,
          round: currentRound,
          members: { [player.id]: player.name },
          valid: false
        };
        updates[`players/${player.id}/groupId`] = groupId;
      }

      // 2. Identify existing players/bots we can use
      const allOtherPlayers = Object.entries(players)
        .filter(([id]) => id !== player.id)
        .map(([id, p]) => ({ id, ...p }));
      
      let requiredOtherCount = 3;
      if (currentRound === 1) requiredOtherCount = 3;
      else if (currentRound === 2) requiredOtherCount = 4;
      else if (currentRound === 3) requiredOtherCount = 3;
      else if (currentRound === 4) requiredOtherCount = 4;

      const recruitedPlayers = [...allOtherPlayers];
      const neededNewBots = requiredOtherCount - recruitedPlayers.length;
      for (let i = 0; i < neededNewBots; i++) {
        const botId = `bot-auto-${i}-${Date.now().toString(36)}`;
        const botName = `Auto Bot ${String.fromCharCode(65 + i)}`;
        const newBot = {
          name: botName,
          score: 0,
          penalties: 0,
          groupId: groupId,
          joinedAt: Date.now() + i,
          isBot: true
        };
        updates[`players/${botId}`] = newBot;
        recruitedPlayers.push({ id: botId, ...newBot });
      }

      // Clean up group members first
      updates[`groups/${groupId}/members`] = { [player.id]: player.name };

      const targetRecruits = recruitedPlayers.slice(0, requiredOtherCount);
      
      if (currentRound === 1) {
        targetRecruits.forEach((p, idx) => {
          let role = 'dog';
          if (idx === 0) role = 'cow';
          else if (idx === 1) role = 'chicken';
          updates[`players/${p.id}/animal`] = role;
          updates[`players/${p.id}/groupId`] = groupId;
          updates[`groups/${groupId}/members/${p.id}`] = p.name;
        });
      } else if (currentRound === 2) {
        targetRecruits.forEach((p, idx) => {
          let role = 'dog';
          if (idx === 0) role = 'rabbit';
          else if (idx === 1) role = 'cat';
          updates[`players/${p.id}/animal`] = role;
          updates[`players/${p.id}/groupId`] = groupId;
          updates[`groups/${groupId}/members/${p.id}`] = p.name;
        });
      } else if (currentRound === 3) {
        targetRecruits.forEach((p, idx) => {
          let role = 'cat';
          if (idx === 0) role = 'cat';
          else if (idx === 1) role = 'bird';
          else if (idx === 2) role = 'dog';
          updates[`players/${p.id}/animal`] = role;
          updates[`players/${p.id}/groupId`] = groupId;
          updates[`groups/${groupId}/members/${p.id}`] = p.name;
        });
      } else if (currentRound === 4) {
        targetRecruits.forEach((p, idx) => {
          let role = 'dog';
          if (idx === 0) role = 'rabbit';
          else if (idx === 1) role = 'chicken';
          updates[`players/${p.id}/animal`] = role;
          updates[`players/${p.id}/groupId`] = groupId;
          updates[`groups/${groupId}/members/${p.id}`] = p.name;
        });
      }

      // Remove recruited players from old groups
      targetRecruits.forEach(p => {
        if (p.groupId && p.groupId !== groupId) {
          updates[`groups/${p.groupId}/members/${p.id}`] = null;
          const oldGroup = groups[p.groupId];
          if (oldGroup) {
            const rem = Object.keys(oldGroup.members || {}).filter(id => id !== p.id && !targetRecruits.some(tr => tr.id === id));
            if (rem.length === 0) {
              updates[`groups/${p.groupId}`] = null;
            } else {
              updates[`groups/${p.groupId}/members/${p.id}`] = null;
              const remObj = {};
              rem.forEach(id => { remObj[id] = oldGroup.members[id]; });
              updates[`groups/${p.groupId}/valid`] = validateGroup({ members: remObj }, players, ROUNDS[currentRound - 1]);
            }
          }
        }
      });

      updates[`groups/${groupId}/valid`] = true; // Auto-created test groups are guaranteed valid

      await update(ref(db), updates);
      addToast('Auto-created a valid test group!', 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to auto-create test group', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Cow check: show reminder
  const handleActionWithCowCheck = (type, targetId) => {
    if (player.animal === 'cow') {
      setActionPending({ type, id: targetId });
      setCowAlertOpen(true);
    } else {
      executeAction(type, targetId);
    }
  };

  const executeAction = async (type, targetId) => {
    setLoading(true);
    try {
      if (type === 'create') {
        const groupRef = push(ref(db, 'groups'));
        const groupId = groupRef.key;
        const groupName = getNextGroupName();

        const updates = {};
        const groupMembers = { [player.id]: player.name };
        const isValid = validateGroup({ members: groupMembers }, players, ROUNDS[currentRound - 1]);

        updates[`groups/${groupId}`] = {
          id: groupId,
          name: groupName,
          createdBy: player.id,
          round: currentRound,
          members: groupMembers,
          valid: isValid
        };
        updates[`players/${player.id}/groupId`] = groupId;

        const logRef = push(ref(db, 'logs'));
        updates[`logs/${logRef.key}`] = {
          text: `${player.name} created a group`,
          timestamp: Date.now()
        };

        await update(ref(db), updates);
        addToast(`Created and joined ${groupName}!`, 'success');
      } else if (type === 'join') {
        const targetGroup = groups[targetId];
        if (!targetGroup) {
          addToast('Group no longer exists', 'error');
          return;
        }

        const updates = {};
        const groupMembers = { ...targetGroup.members, [player.id]: player.name };
        const isValid = validateGroup({ members: groupMembers }, players, ROUNDS[currentRound - 1]);

        updates[`groups/${targetId}/members/${player.id}`] = player.name;
        updates[`groups/${targetId}/valid`] = isValid;
        updates[`players/${player.id}/groupId`] = targetId;

        const logRef = push(ref(db, 'logs'));
        updates[`logs/${logRef.key}`] = {
          text: `${player.name} joined a group`,
          timestamp: Date.now()
        };

        await update(ref(db), updates);
        addToast(`Joined ${targetGroup.name}!`, 'success');
      } else if (type === 'leave') {
        if (!currentGroupId) return;

        const updates = {};
        updates[`players/${player.id}/groupId`] = null;

        // If leaving makes the group empty, remove the group
        const remainingMembers = Object.keys(currentGroup.members || {}).filter(id => id !== player.id);
        if (remainingMembers.length === 0) {
          updates[`groups/${currentGroupId}`] = null;
        } else {
          updates[`groups/${currentGroupId}/members/${player.id}`] = null;
          const remObj = {};
          remainingMembers.forEach(id => { remObj[id] = currentGroup.members[id]; });
          const isValid = validateGroup({ members: remObj }, players, ROUNDS[currentRound - 1]);
          updates[`groups/${currentGroupId}/valid`] = isValid;
        }

        const logRef = push(ref(db, 'logs'));
        updates[`logs/${logRef.key}`] = {
          text: `${player.name} left group`,
          timestamp: Date.now()
        };

        await update(ref(db), updates);
        addToast(`Left group`, 'info');
      }
    } catch (err) {
      console.error(err);
      addToast('Group action failed. Try again.', 'error');
    } finally {
      setLoading(false);
      setActionPending(null);
    }
  };

  // Filter groups active in the current round
  const activeGroups = Object.values(groups).filter(g => g.round === currentRound);

  return (
    <div className="page animate-fadeIn has-tab-bar" style={{ gap: 'var(--space-md)' }}>
      <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, alignSelf: 'flex-start' }}>
        Group Formation
      </h2>

      {/* Cow Alert Modal */}
      {cowAlertOpen && (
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
          <div className="card animate-scaleIn" style={{ maxWidth: '360px', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: 'var(--space-sm)' }}>🐄</div>
            <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800, marginBottom: 'var(--space-sm)' }}>
              Cow Restriction Reminder
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)', fontSize: 'var(--font-size-sm)' }}>
              "Remember: you must stay touching your desk/table at all times while playing."
            </p>
            <button
              onClick={() => {
                setCowAlertOpen(false);
                if (actionPending) {
                  executeAction(actionPending.type, actionPending.id);
                }
              }}
              className="btn btn--primary btn--full"
            >
              I Understand & Obey
            </button>
          </div>
        </div>
      )}

      {/* Current Group section */}
      {currentGroup ? (
        <div className="card card--animal" style={{ '--animal-color': 'var(--accent-mint)', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 'var(--font-size-xl)', fontWeight: 900 }}>
              Your Group: {currentGroup.name}
            </span>
            <span className="badge badge--mint">Joined</span>
          </div>

          <div>
            <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)' }}>
              Group Members:
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-xs)' }}>
              {Object.entries(currentGroup.members || {}).map(([id, name]) => (
                <span key={id} className="group-card__member" style={{ background: id === player.id ? 'var(--accent-gold)' : 'var(--bg-warm-dark)' }}>
                  {name} {id === player.id && '(You)'}
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={() => handleActionWithCowCheck('leave')}
            disabled={loading}
            className="btn btn--secondary btn--full"
          >
            Leave Group
          </button>
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', borderStyle: 'dashed', border: '2px dashed var(--bg-warm-dark)', background: 'transparent' }}>
          <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800, marginTop: 'var(--space-sm)' }}>
            Not in a group yet
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-lg)' }}>
            Join an existing group below, or create your own.
          </p>

          {/* Chicken restriction: Chickens can't create groups */}
          {player.animal !== 'chicken' ? (
            <button
              onClick={() => handleActionWithCowCheck('create')}
              disabled={loading}
              className="btn btn--primary btn--full animate-bounceIn"
            >
              Create New Group
            </button>
          ) : (
            <div style={{
              background: 'var(--bg-warm)',
              padding: 'var(--space-sm) var(--space-md)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--font-size-xs)',
              color: 'var(--text-secondary)',
              fontWeight: 600
            }}>
              🐔 <strong>Farmed Chicken Limit:</strong> You cannot initiate group formation. You must browse and join/request to join an open group.
            </div>
          )}
        </div>
      )}

      {/* Dev/Testing Tools */}
      {gameState?.testMode && (
        <div className="card card--glass" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', borderLeft: '4px solid var(--accent-gold)', width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 800 }}>Test Mode: Group Builder</span>
            <span className="badge badge--gold">Dev Shortcuts</span>
          </div>

          <button 
            onClick={handleAutoCreateTestGroup} 
            disabled={loading}
            className="btn btn--primary btn--small"
            style={{ alignSelf: 'flex-start' }}
          >
            Auto-Create Valid Group for Round {currentRound}
          </button>

          {currentGroup && (
            <div style={{ marginTop: 'var(--space-sm)' }}>
              <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: 'var(--space-xs)' }}>
                Recruit/Dismiss Players (Bots & Others):
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                {Object.entries(players)
                  .filter(([id]) => id !== player.id)
                  .map(([id, p]) => {
                    const isMember = Object.keys(currentGroup.members || {}).includes(id);
                    return (
                      <div key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-warm)', padding: '6px 8px', borderRadius: 'var(--radius-sm)', fontSize: 'var(--font-size-xs)' }}>
                        <span>
                          <strong>{p.name}</strong> ({p.animal ? p.animal.toUpperCase() : 'NO ROLE'})
                        </span>
                        <button
                          onClick={() => handleToggleMember(id, p.name, isMember)}
                          disabled={loading}
                          className={`btn btn--small ${isMember ? 'btn--danger' : 'btn--success'}`}
                          style={{ padding: '2px 8px', minHeight: '20px', fontSize: '10px' }}
                        >
                          {isMember ? '− Remove' : '+ Add'}
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Browse Open Groups */}
      <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800, alignSelf: 'flex-start', marginTop: 'var(--space-md)' }}>
        Open Groups ({activeGroups.length})
      </h3>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        {activeGroups.map(group => {
          const isMember = Object.keys(group.members || {}).includes(player.id);
          const memberCount = Object.keys(group.members || {}).length;

          return (
            <div key={group.id} className="card card--glass" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 800, fontSize: 'var(--font-size-md)' }}>{group.name}</span>
                <span className="badge badge--sky">{memberCount} member{memberCount === 1 ? '' : 's'}</span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-xs)', marginBottom: 'var(--space-xs)' }}>
                {Object.values(group.members || {}).map((name, i) => (
                  <span key={i} className="group-card__member" style={{ fontSize: 'var(--font-size-xs)' }}>{name}</span>
                ))}
              </div>

              {!currentGroupId && !isMember && (
                <button
                  onClick={() => handleActionWithCowCheck('join', group.id)}
                  disabled={loading}
                  className="btn btn--secondary btn--small btn--full"
                >
                  Join Group
                </button>
              )}
            </div>
          );
        })}
        {activeGroups.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-lg)' }}>
            No groups formed yet this round.
          </div>
        )}
      </div>
    </div>
  );
}
