import React, { useState, useEffect } from 'react';
import { db, ref, onValue, update, push } from '../../config/firebase.js';
import { ANIMALS } from '../../config/animals.js';
import Timer from '../../components/Timer.jsx';
import { getNextGroupName } from '../../utils/helpers.js';
import { validateGroup } from '../../utils/scoring.js';

export default function AnimalProfile({ player, players = {}, groups = {}, gameState, currentRoundConfig }) {
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [cowAlertOpen, setCowAlertOpen] = useState(false);
  const [actionPending, setActionPending] = useState(null); // { type: 'create' | 'accept', id?: string, name?: string }
  const [myInvites, setMyInvites] = useState({});
  const [isTimeUp, setIsTimeUp] = useState(false);

  // Subscribe to real-time invitations for this player
  useEffect(() => {
    if (!player?.id) return;
    const invitesRef = ref(db, `invitations/${player.id}`);
    const unsubscribe = onValue(invitesRef, (snapshot) => {
      setMyInvites(snapshot.val() || {});
    }, (err) => {
      console.error("Failed to subscribe to invitations:", err);
    });
    return () => unsubscribe();
  }, [player?.id]);

  // Monitor timer end to block actions reactive to times up
  useEffect(() => {
    if (!gameState?.timerEnd) {
      setIsTimeUp(false);
      return;
    }

    const checkTime = () => {
      const expired = gameState.timerRunning 
        ? Date.now() >= gameState.timerEnd
        : gameState.timerRemaining === 0;
      setIsTimeUp(expired);
    };

    checkTime();
    const interval = setInterval(checkTime, 1000);
    return () => clearInterval(interval);
  }, [gameState?.timerEnd, gameState?.timerRunning, gameState?.timerRemaining]);

  if (!player || !player.animal) {
    return (
      <div className="page animate-fadeIn" style={{ justifyContent: 'center' }}>
        <span className="spinner" style={{ margin: '0 auto var(--space-md)' }}></span>
        <p>Loading your profile...</p>
      </div>
    );
  }

  const animal = ANIMALS[player.animal];
  if (!animal) return null;

  const currentRound = gameState?.currentRound || 1;
  const currentGroupId = player.groupId;
  const currentGroup = currentGroupId ? groups[currentGroupId] : null;

  // Whether the timer has been started at all this round (used to hide animal identity)
  const timerHasStarted = gameState?.timerEnd > 0 || gameState?.timerRunning || (gameState?.timerRemaining != null && gameState?.timerRemaining >= 0 && gameState?.challengeRevealed);
  const isCreator = currentGroup?.createdBy === player.id;

  // Initials generator for anonymous player display
  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  // ----------------------------------------------------
  // GROUP FORMATION ACTIONS
  // ----------------------------------------------------

  const handleCreateGroup = async () => {
    if (isTimeUp) { return; }
    setLoading(true);
    try {
      const groupRef = push(ref(db, 'groups'));
      const newGroupId = groupRef.key;
      const groupName = getNextGroupName();

      const updates = {};
      const groupMembers = { [player.id]: player.name };
      const isValid = validateGroup({ members: groupMembers }, players, currentRoundConfig);

      updates[`groups/${newGroupId}`] = {
        id: newGroupId,
        name: groupName,
        createdBy: player.id,
        round: currentRound,
        members: groupMembers,
        valid: isValid
      };
      updates[`players/${player.id}/groupId`] = newGroupId;

      const logRef = push(ref(db, 'logs'));
      updates[`logs/${logRef.key}`] = {
        text: `${player.name} created group ${groupName}`,
        timestamp: Date.now()
      };

      await update(ref(db), updates);
    } catch (err) {
      console.error("Failed to create group:", err);
    } finally {
      setLoading(false);
    }
  };

  const triggerCreateGroup = () => {
    if (isTimeUp) { return; }
    if (player.animal === 'cow') {
      setActionPending({ type: 'create' });
      setCowAlertOpen(true);
    } else {
      handleCreateGroup();
    }
  };

  const handleLeaveGroup = async () => {
    if (isTimeUp) return;
    if (!currentGroupId || !currentGroup) return;
    setLoading(true);
    try {
      const updates = {};
      const logRef = push(ref(db, 'logs'));

      if (isCreator) {
        // Disband: remove all members' groupId and delete the group
        Object.keys(currentGroup.members || {}).forEach(memberId => {
          updates[`players/${memberId}/groupId`] = null;
        });

        // Clean up outstanding invitations
        if (currentGroup.invited) {
          Object.keys(currentGroup.invited).forEach(invitedId => {
            updates[`invitations/${invitedId}/${currentGroupId}`] = null;
          });
        }

        updates[`groups/${currentGroupId}`] = null;
        updates[`logs/${logRef.key}`] = {
          text: `${player.name} disbanded group ${currentGroup.name}`,
          timestamp: Date.now()
        };
      } else {
        // Regular member leaving
        updates[`players/${player.id}/groupId`] = null;
        updates[`groups/${currentGroupId}/members/${player.id}`] = null;

        const remainingMembers = Object.keys(currentGroup.members || {}).filter(id => id !== player.id);
        const remObj = {};
        remainingMembers.forEach(id => { remObj[id] = currentGroup.members[id]; });

        updates[`groups/${currentGroupId}/valid`] = validateGroup({ members: remObj }, players, currentRoundConfig);
        updates[`logs/${logRef.key}`] = {
          text: `${player.name} left group ${currentGroup.name}`,
          timestamp: Date.now()
        };
      }

      await update(ref(db), updates);
    } catch (err) {
      console.error("Failed to leave group:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvite = async (invitedPlayerId) => {
    if (isTimeUp) return;
    if (!currentGroupId || !currentGroup) return;
    try {
      const updates = {};
      updates[`invitations/${invitedPlayerId}/${currentGroupId}`] = {
        groupId: currentGroupId,
        groupName: currentGroup.name,
        invitedBy: player.name,
        timestamp: Date.now()
      };
      updates[`groups/${currentGroupId}/invited/${invitedPlayerId}`] = true;
      await update(ref(db), updates);
    } catch (err) {
      console.error("Failed to send invite:", err);
    }
  };

  const handleAcceptInvite = async (inviteGroupId, inviteGroupName) => {
    if (isTimeUp) return;
    setLoading(true);
    try {
      const updates = {};
      const targetGroup = groups[inviteGroupId];
      if (!targetGroup) {
        // Clean up stale invite
        updates[`invitations/${player.id}/${inviteGroupId}`] = null;
        await update(ref(db), updates);
        return;
      }

      // If already in a group, leave it first
      if (player.groupId) {
        const oldGroup = groups[player.groupId];
        if (oldGroup) {
          const isOldCreator = oldGroup.createdBy === player.id;
          if (isOldCreator) {
            Object.keys(oldGroup.members || {}).forEach(memberId => {
              updates[`players/${memberId}/groupId`] = null;
            });
            if (oldGroup.invited) {
              Object.keys(oldGroup.invited).forEach(invitedId => {
                updates[`invitations/${invitedId}/${player.groupId}`] = null;
              });
            }
            updates[`groups/${player.groupId}`] = null;
          } else {
            updates[`groups/${player.groupId}/members/${player.id}`] = null;
            const remainingMembers = Object.keys(oldGroup.members || {}).filter(id => id !== player.id);
            const remObj = {};
            remainingMembers.forEach(id => { remObj[id] = oldGroup.members[id]; });
            updates[`groups/${player.groupId}/valid`] = validateGroup({ members: remObj }, players, currentRoundConfig);
          }
        }
      }

      // Join new group
      const newMembers = { ...targetGroup.members, [player.id]: player.name };
      updates[`groups/${inviteGroupId}/members/${player.id}`] = player.name;
      updates[`groups/${inviteGroupId}/valid`] = validateGroup({ members: newMembers }, players, currentRoundConfig);
      updates[`players/${player.id}/groupId`] = inviteGroupId;

      // Remove invite
      updates[`invitations/${player.id}/${inviteGroupId}`] = null;
      updates[`groups/${inviteGroupId}/invited/${player.id}`] = null;

      // Push log event
      const logRef = push(ref(db, 'logs'));
      updates[`logs/${logRef.key}`] = {
        text: `${player.name} joined group ${inviteGroupName} via invitation`,
        timestamp: Date.now()
      };

      await update(ref(db), updates);
    } catch (err) {
      console.error("Failed to accept invite:", err);
    } finally {
      setLoading(false);
    }
  };

  const triggerAcceptInvite = (inviteGroupId, inviteGroupName) => {
    if (isTimeUp) return;
    if (player.animal === 'cow') {
      setActionPending({ type: 'accept', id: inviteGroupId, name: inviteGroupName });
      setCowAlertOpen(true);
    } else {
      handleAcceptInvite(inviteGroupId, inviteGroupName);
    }
  };

  const handleDeclineInvite = async (inviteGroupId) => {
    try {
      const updates = {};
      updates[`invitations/${player.id}/${inviteGroupId}`] = null;
      updates[`groups/${inviteGroupId}/invited/${player.id}`] = null;
      await update(ref(db), updates);
    } catch (err) {
      console.error("Failed to decline invite:", err);
    }
  };

  // ----------------------------------------------------
  // SLOT CONFIGURATION
  // ----------------------------------------------------

  const memberEntries = currentGroup ? Object.entries(currentGroup.members || {}) : [];
  const maxSlots = currentRoundConfig?.groupSize?.min || 4;
  const slotCount = Math.max(maxSlots, memberEntries.length);
  const slots = Array.from({ length: slotCount });

  return (
    <div className="profile-page animate-fadeIn" style={{ paddingBottom: '32px' }}>

      {/* Header: avatar circle + name + points */}
      <div className="profile-header">
        <div className="profile-header__left">
          <div className="profile-avatar" style={{ background: timerHasStarted ? 'linear-gradient(135deg, #2D2016, #4A3728)' : animal.gradient }}>
            {timerHasStarted ? '🔒' : animal.emoji}
          </div>
          <div className="profile-identity">
            <span className="profile-name">{player.name}</span>
            <span className="profile-animal">{timerHasStarted ? 'Your Secret Role' : animal.name}</span>
          </div>
        </div>
        <div className="profile-points">
          {player.score || 0} <span className="profile-points__label">pts</span>
        </div>
      </div>

      {/* Timer inline if running or paused with time remaining */}
      {(gameState?.timerRunning || (gameState?.timerRemaining > 0)) && (
        <Timer 
          timerEnd={gameState.timerEnd} 
          timerRunning={gameState.timerRunning} 
          timerRemaining={gameState.timerRemaining}
          size="small" 
        />
      )}

      {/* Rules section: plain list, no boxes */}
      <div className="profile-rules">
        <div className="profile-rule">
          <span className="profile-rule__label">Movement</span>
          <span className="profile-rule__value">{animal.movement}</span>
        </div>
        <div className="profile-rule">
          <span className="profile-rule__label">Speech</span>
          <span className="profile-rule__value">{animal.speech}</span>
        </div>
        <div className="profile-rule">
          <span className="profile-rule__label">Group</span>
          <span className="profile-rule__value">{animal.groupRule}</span>
        </div>
        <div className="profile-rule">
          <span className="profile-rule__label">Points</span>
          <span className="profile-rule__value">{animal.pointRule}</span>
        </div>
        {animal.startBonus > 0 && (
          <div className="profile-rule profile-rule--bonus">
            <span className="profile-rule__label">Bonus</span>
            <span className="profile-rule__value">+{animal.startBonus} point{animal.startBonus > 1 ? 's' : ''} each round</span>
          </div>
        )}
      </div>

      {/* Challenge requirement inline (directly under rules list) */}
      {currentRoundConfig && (
        <div className="profile-challenge" style={{ marginTop: 'var(--space-lg)' }}>
          <div className="profile-challenge__header">
            <span className="profile-challenge__round">Round {currentRound}</span>
            <span className="profile-challenge__name">{currentRoundConfig.name}</span>
          </div>
          {!gameState?.challengeRevealed ? (
            <p className="profile-challenge__req" style={{ fontStyle: 'italic', color: 'var(--text-secondary)', margin: 0 }}>
              Challenge hidden. Waiting for teacher to reveal...
            </p>
          ) : (
            <>
              <p className="profile-challenge__req" style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, margin: 0 }}>
                {currentRoundConfig.requirement}
              </p>
              {currentRoundConfig.solidarityRule && (
                <p className="profile-challenge__solidarity">
                  Solidarity: {currentRoundConfig.solidarityDescription}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Time's Up Banner */}
      {isTimeUp && gameState?.state === 'round' && (
        <div style={{
          background: 'linear-gradient(135deg, var(--accent-coral), #FF5252)',
          color: 'white',
          padding: 'var(--space-md)',
          borderRadius: 'var(--radius-md)',
          textAlign: 'center',
          fontWeight: 800,
          fontSize: 'var(--font-size-lg)',
          marginTop: 'var(--space-md)',
          animation: 'pulse 2s ease-in-out infinite'
        }}>
          ⏰ Time's Up! Group formation is locked.
        </div>
      )}

      {/* Mini Group Formation Section (directly under the challenge requirement) */}
      {gameState?.state === 'round' && (
        <div className="group-section">
          <span className="group-section__title">Group Formation</span>
          
          {!currentGroup ? (
            // STATE: NOT IN A GROUP
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              {player.animal === 'chicken' || player.animal === 'rabbit' ? (
                <div style={{
                  background: 'var(--bg-warm)',
                  padding: 'var(--space-sm) var(--space-md)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  lineHeight: 1.4,
                  borderLeft: '4px solid var(--accent-coral)'
                }}>
                  {player.animal === 'chicken' ? '🐔' : '🐇'} <strong>{animal.name} Limit:</strong> You cannot initiate group formation. You must wait to be invited.
                </div>
              ) : (
                <button
                  onClick={triggerCreateGroup}
                  disabled={loading || isTimeUp}
                  className="btn btn--primary btn--full animate-bounceIn"
                  style={{ fontWeight: 800, opacity: isTimeUp ? 0.5 : 1 }}
                >
                  {isTimeUp ? '⏰ Time\'s Up' : 'Create New Group'}
                </button>
              )}

              {/* Pending Invites list */}
              {Object.keys(myInvites).length > 0 && (
                <div className="invites-section">
                  <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Invites Received ({Object.keys(myInvites).length})
                  </span>
                  {Object.entries(myInvites).map(([inviteGroupId, invite]) => (
                    <div key={inviteGroupId} className="invite-card">
                      <div className="invite-card__info">
                        <span className="invite-card__group">{invite.groupName}</span>
                        <span className="invite-card__sender">Invited by: {invite.invitedBy}</span>
                      </div>
                      <div className="invite-card__actions">
                        <button
                          onClick={() => triggerAcceptInvite(inviteGroupId, invite.groupName)}
                          disabled={loading || isTimeUp}
                          className="btn btn--success invite-card__btn"
                          style={{ fontWeight: 800, opacity: isTimeUp ? 0.5 : 1 }}
                        >
                          {isTimeUp ? '⏰ Locked' : 'Accept'}
                        </button>
                        <button
                          onClick={() => handleDeclineInvite(inviteGroupId)}
                          disabled={loading}
                          className="btn btn--secondary invite-card__btn"
                          style={{ fontWeight: 700 }}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            // STATE: IN A GROUP
            <div className="card" style={{ padding: 'var(--space-md) var(--space-md)', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 900 }}>
                  {currentGroup.name}
                </span>
                <span className={`badge ${currentGroup.valid ? 'badge--mint' : 'badge--coral'}`} style={{ fontSize: '10px', padding: '3px 8px' }}>
                  {currentGroup.valid ? '✓ Valid' : '✗ Invalid'}
                </span>
              </div>

              {/* Circular slots */}
              <div className="group-slots-grid">
                {slots.map((_, i) => {
                  if (i < memberEntries.length) {
                    const [memberId, memberName] = memberEntries[i];
                    const isMe = memberId === player.id;
                    const isMemberCreator = currentGroup.createdBy === memberId;
                    
                    return (
                      <div key={memberId} className="group-slot-wrapper">
                        <div className={`group-slot group-slot--filled ${isMe ? 'group-slot--me' : ''}`} style={!isMe ? { background: 'linear-gradient(135deg, var(--bg-warm-dark), var(--text-muted))' } : {}}>
                          {isMe ? (
                            <span className="group-slot__emoji">{animal.emoji}</span>
                          ) : (
                            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-inverse)' }}>
                              {getInitials(memberName)}
                            </span>
                          )}
                        </div>
                        <span className="group-slot__label">{memberName}</span>
                        <span className="group-slot__sublabel">
                          {isMe ? 'You' : isMemberCreator ? 'Leader' : ''}
                        </span>
                      </div>
                    );
                  } else {
                    return (
                      <div key={`empty-${i}`} className="group-slot-wrapper">
                        {isCreator && !isTimeUp ? (
                          <button
                            onClick={() => {
                              setSearchQuery('');
                              setIsInviteModalOpen(true);
                            }}
                            className="group-slot group-slot--empty animate-scaleIn"
                            title="Click to invite member"
                          >
                            ＋
                          </button>
                        ) : (
                          <div className="group-slot group-slot--empty-noncreator">
                            …
                          </div>
                        )}
                        <span className="group-slot__label" style={{ color: 'var(--text-muted)' }}>
                          Empty
                        </span>
                        <span className="group-slot__sublabel" style={{ color: 'var(--text-muted)' }}>
                          {isCreator ? 'Invite' : 'Open'}
                        </span>
                      </div>
                    );
                  }
                })}
              </div>

              {!isTimeUp && (
                <button
                  onClick={handleLeaveGroup}
                  disabled={loading}
                  className="btn btn--secondary btn--full btn--small"
                  style={{ fontWeight: 700, minHeight: '38px', marginTop: '4px' }}
                >
                  {isCreator ? 'Disband Group' : 'Leave Group'}
                </button>
              )}
            </div>
          )}


        </div>
      )}

      {/* SEARCH AND INVITE POPUP MODAL */}
      {isInviteModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsInviteModalOpen(false)}>
          <div className="modal-content animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Invite Group Members</h3>
              <button className="modal-close-btn" onClick={() => setIsInviteModalOpen(false)}>
                &times;
              </button>
            </div>
            
            <input
              type="text"
              placeholder="Search student by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input"
              style={{ padding: '10px 14px', fontSize: 'var(--font-size-sm)', minHeight: '38px' }}
              autoFocus
            />

            <div className="search-results-list">
              {Object.entries(players)
                .filter(([id, p]) => {
                  // Don't show ourselves
                  if (id === player.id) return false;
                  // Don't show if already a member of our group
                  if (currentGroup?.members?.[id]) return false;
                  // Filter by query name
                  return p.name.toLowerCase().includes(searchQuery.toLowerCase());
                })
                .map(([id, p]) => {
                  const isInvited = currentGroup?.invited?.[id];
                  
                  return (
                    <div key={id} className="search-result-item">
                      <span className="search-result-item__name">{p.name}</span>
                      <button
                        onClick={() => handleSendInvite(id)}
                        disabled={isInvited || loading || isTimeUp}
                        className={`btn btn--small ${isInvited ? 'btn--ghost' : 'btn--primary'}`}
                        style={{ padding: '6px 12px', minHeight: '32px', fontSize: 'var(--font-size-xs)', opacity: isTimeUp ? 0.5 : 1 }}
                      >
                        {isTimeUp ? '⏰ Locked' : isInvited ? 'Invited' : 'Invite'}
                      </button>
                    </div>
                  );
                })}
              {Object.entries(players).filter(([id, p]) => {
                if (id === player.id) return false;
                if (currentGroup?.members?.[id]) return false;
                return p.name.toLowerCase().includes(searchQuery.toLowerCase());
              }).length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-md)', fontSize: 'var(--font-size-xs)' }}>
                  No eligible students found.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COW RESTRICTION WARNING ALERT MODAL */}
      {cowAlertOpen && (
        <div className="modal-backdrop">
          <div className="modal-content animate-scaleIn" style={{ maxWidth: '340px', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: 'var(--space-sm)' }}>🐄</div>
            <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800, marginBottom: 'var(--space-sm)' }}>
              Cow Restriction Reminder
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-md)', fontSize: 'var(--font-size-sm)', lineHeight: 1.5 }}>
              "Remember: you must stay touching your desk/table at all times while playing."
            </p>
            <button
              onClick={() => {
                setCowAlertOpen(false);
                if (actionPending) {
                  if (actionPending.type === 'create') {
                    handleCreateGroup();
                  } else if (actionPending.type === 'accept') {
                    handleAcceptInvite(actionPending.id, actionPending.name);
                  }
                }
                setActionPending(null);
              }}
              className="btn btn--primary btn--full"
            >
              I Understand & Obey
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
