import { useState, useEffect, memo } from 'react';

const DURATION = 30 * 60; // 30 minutes in seconds

interface CountdownTimerProps {
  startedAt: number | null; // timestamp ms
  onExpire: () => void;
}

export default memo(function CountdownTimer({ startedAt, onExpire }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(DURATION);

  useEffect(() => {
    if (!startedAt) return;

    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const left = Math.max(0, DURATION - elapsed);
      setRemaining(left);
      if (left === 0) onExpire();
    };

    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [startedAt, onExpire]);

  const mins = Math.floor(remaining / 60).toString().padStart(2, '0');
  const secs = (remaining % 60).toString().padStart(2, '0');
  const pct  = (remaining / DURATION) * 100;

  const color = remaining > 600 ? '#00ff41'
              : remaining > 180 ? '#ffd60a'
              : '#ff006e';

  const isUrgent = remaining <= 180;

  return (
    <div className={`terminal-window p-3 ${isUrgent ? 'neon-border-pink' : 'neon-border'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs terminal-text orbitron font-bold" style={{ color }}>
          {isUrgent ? '⚠ TIME CRITICAL' : '⏱ TIME REMAINING'}
        </span>
        <span
          className={`orbitron text-xl font-black ${isUrgent ? 'glitch' : ''}`}
          style={{ color, textShadow: `0 0 10px ${color}` }}
        >
          {mins}:{secs}
        </span>
      </div>
      <div className="w-full bg-gray-900 rounded-full h-1">
        <div
          className="h-1 rounded-full transition-all duration-1000"
          style={{ width: `${pct}%`, background: color, boxShadow: `0 0 6px ${color}` }}
        />
      </div>
    </div>
  );
});
