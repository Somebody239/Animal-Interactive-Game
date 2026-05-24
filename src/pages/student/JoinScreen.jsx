import React, { useState } from 'react';
import { db, ref, set, get } from '../../config/firebase.js';
import { generatePlayerId, now } from '../../utils/helpers.js';
import { useToast } from '../../components/Toast.jsx';

export default function JoinScreen({ onJoinSuccess }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const addToast = useToast();

  const handleJoin = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      addToast('Please enter a name with at least 2 characters', 'error');
      return;
    }

    setLoading(true);
    try {
      // Check if name is already taken
      const playersSnapshot = await get(ref(db, 'players'));
      const playersData = playersSnapshot.val() || {};
      const nameExists = Object.values(playersData).some(
        p => p?.name?.toLowerCase() === trimmedName.toLowerCase()
      );

      if (nameExists) {
        addToast('That name is already in the game. Choose another.', 'error');
        return;
      }

      const playerId = generatePlayerId(trimmedName);
      
      const newPlayer = {
        name: trimmedName,
        score: 0,
        penalties: 0,
        groupId: null,
        joinedAt: now()
      };

      // Write to Firebase Realtime DB
      await set(ref(db, `players/${playerId}`), newPlayer);

      // Save to localStorage
      localStorage.setItem('animalGamePlayerId', playerId);
      localStorage.setItem('animalGamePlayerName', trimmedName);

      addToast(`Joined successfully as ${trimmedName}!`, 'success');
      onJoinSuccess(playerId);
    } catch (err) {
      console.error(err);
      addToast('Failed to join game. Try again.', 'error');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="page animate-fadeIn" style={{ justifyContent: 'center', minHeight: 'calc(100vh - 40px)' }}>
      <div className="card card--glass" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '4.5rem', marginBottom: 'var(--space-md)' }}>🐾</div>
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 900, marginBottom: 'var(--space-xs)' }}>
          Scramble for Safety
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-xl)' }}>
          A live multiplayer classroom simulation.
        </p>

        <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <input
            type="text"
            className="input"
            placeholder="Enter your first name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            maxLength={15}
            required
            autoFocus
          />
          <button 
            type="submit" 
            className="btn btn--primary btn--large btn--full" 
            disabled={loading || name.trim().length < 2}
          >
            {loading ? 'Joining...' : 'Join Game'}
          </button>
        </form>
      </div>
    </div>
  );
}
