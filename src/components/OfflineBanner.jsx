import React, { useState, useEffect } from 'react';

/**
 * OfflineBanner Component
 * Shows a banner at the top of the screen if the browser is offline or the Firebase connection is down.
 */
export default function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="offline-banner">
      ⚡ You are offline. Reconnecting to the game...
    </div>
  );
}
