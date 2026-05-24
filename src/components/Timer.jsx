import { useState, useEffect } from 'react';
import { formatTime } from '../utils/helpers.js';

/**
 * Timer component — computes countdown from timerEnd timestamp
 * Works for both student (display only) and teacher (with controls)
 */
export default function Timer({ timerEnd, timerRunning, size = 'large' }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!timerRunning || !timerEnd) {
      setRemaining(0);
      return;
    }

    const tick = () => {
      const diff = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
      setRemaining(diff);
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [timerEnd, timerRunning]);

  const isUrgent = remaining > 0 && remaining <= 10;
  const isRunning = timerRunning && remaining > 0;

  const className = [
    'timer',
    isRunning ? 'timer--running' : '',
    isUrgent ? 'timer--urgent' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={className} style={size === 'small' ? { fontSize: 'var(--font-size-xl)', padding: '8px 16px' } : {}}>
      {timerRunning && remaining > 0 ? (
        <span>⏱ {formatTime(remaining)}</span>
      ) : timerRunning && remaining === 0 ? (
        <span style={{ color: 'var(--accent-coral)' }}>⏰ Time's Up!</span>
      ) : (
        <span style={{ color: 'var(--text-muted)' }}>⏱ {formatTime(0)}</span>
      )}
    </div>
  );
}
