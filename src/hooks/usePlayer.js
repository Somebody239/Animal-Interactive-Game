import { useState, useEffect } from 'react';
import { db, ref, onValue } from '../config/firebase.js';

/**
 * Subscribe to a specific player's data in Firebase
 */
export function usePlayer(playerId) {
  const [player, setPlayer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastPlayerId, setLastPlayerId] = useState(null);

  // If the playerId changes, immediately reset state to loading
  if (playerId !== lastPlayerId) {
    setLastPlayerId(playerId);
    setPlayer(null);
    setLoading(!!playerId);
  }

  useEffect(() => {
    if (!playerId) {
      return;
    }

    const playerRef = ref(db, `players/${playerId}`);
    const unsubscribe = onValue(playerRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setPlayer({ id: playerId, ...data });
      } else {
        setPlayer(null);
      }
      setLoading(false);
    }, (error) => {
      console.error('Failed to subscribe to player:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [playerId]);

  return { player, loading };
}

