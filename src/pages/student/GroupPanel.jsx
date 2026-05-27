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
