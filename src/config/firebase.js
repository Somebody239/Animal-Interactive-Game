import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, update, push, get, remove, onDisconnect } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

/**
 * Safely removes a player and cleans up their group membership atomically.
 */
export async function kickPlayer(playerId, playerObj, groupsObj) {
  const updates = {};
  updates[`players/${playerId}`] = null;

  if (playerObj?.groupId) {
    const groupId = playerObj.groupId;
    updates[`groups/${groupId}/members/${playerId}`] = null;

    const group = groupsObj?.[groupId];
    if (group?.members) {
      const remainingIds = Object.keys(group.members).filter(id => id !== playerId);
      if (remainingIds.length === 0) {
        updates[`groups/${groupId}`] = null;
      }
    }
  }

  // Push an event to log
  const logRef = push(ref(db, 'logs'));
  updates[`logs/${logRef.key}`] = {
    text: `Student ${playerObj?.name || 'Unknown'} was removed by the teacher.`,
    timestamp: Date.now(),
    icon: '🚫'
  };

  await update(ref(db), updates);
}

// Re-export everything components need
export { ref, onValue, set, update, push, get, remove, onDisconnect };

