import { useState, useEffect } from 'react';
import { db, ref, onValue } from '../config/firebase.js';

/**
 * Subscribe to all players in Firebase
 * Used by teacher dashboard and leaderboard
 */
export function usePlayers() {
  const [players, setPlayers] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const playersRef = ref(db, 'players');
    const unsubscribe = onValue(playersRef, (snapshot) => {
      setPlayers(snapshot.val() || {});
      setLoading(false);
    }, (error) => {
      console.error('Failed to subscribe to players:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { players, loading };
}
