import { useState, useEffect } from 'react';
import { db, ref, onValue } from '../config/firebase.js';

/**
 * Subscribe to all groups in Firebase
 */
export function useGroups() {
  const [groups, setGroups] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const groupsRef = ref(db, 'groups');
    const unsubscribe = onValue(groupsRef, (snapshot) => {
      setGroups(snapshot.val() || {});
      setLoading(false);
    }, (error) => {
      console.error('Failed to subscribe to groups:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { groups, loading };
}
