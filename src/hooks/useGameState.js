import { useState, useEffect } from 'react';
import { db, ref, onValue } from '../config/firebase.js';

/**
 * Subscribe to /game state in Firebase
 * Returns the full game object: { state, currentRound, timerRunning, timerEnd, leaderboardVisible, animalsRevealed }
 */
export function useGameState() {
  const [gameState, setGameState] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const gameRef = ref(db, 'game');
    const unsubscribe = onValue(gameRef, (snapshot) => {
      setGameState(snapshot.val());
      setLoading(false);
    }, (error) => {
      console.error('Failed to subscribe to game state:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { gameState, loading };
}
