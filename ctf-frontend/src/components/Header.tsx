import { useState, useEffect, memo } from 'react';

// Isolated clock — only this re-renders every second
const LiveClock = memo(function LiveClock() {
  const [time, setTime] = useState(() => new Date().toISOString().replace('T', ' ').slice(0, 19));
  useEffect(() => {
    const t = setInterval(() => {
      setTime(new Date().toISOString().replace('T', ' ').slice(0, 19));
    }, 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="text-green-500/40 text-xs terminal-text">{time} UTC</span>;
});

// Glitch title — isolated re-render
const GlitchTitle = memo(function GlitchTitle() {
  const [glitching, setGlitching] = useState(false);
  useEffect(() => {
    const t = setInterval(() => {
      setGlitching(true);
      setTimeout(() => setGlitching(false), 180);
    }, 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <h1
      className={`orbitron text-3xl font-black tracking-widest text-green-400 ${glitching ? 'glitch' : ''}`}
      style={{ textShadow: '0 0 20px rgba(0,255,65,0.5)' }}
    >
      HACKWAVE<span className="text-cyan-400">_</span>CTF
    </h1>
  );
});

interface HeaderProps {
  completedCount: number;
  totalStages: number;
}

const CATS = ['WEB', 'CRYPTO', 'FORENSICS', 'NETWORK', 'REVERSE', 'OSINT', 'LOGIC'];

export default memo(function Header({ completedCount, totalStages }: HeaderProps) {
  const progress = Math.round((completedCount / totalStages) * 100);

  return (
    <header className="border-b border-green-500/30 bg-[#0d1117] sticky top-0 z-50">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-green-500/10">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-400 pulse-glow" />
          <span className="text-green-500/60 text-xs terminal-text">SYSTEM ONLINE</span>
        </div>
        <LiveClock />
        <div className="flex items-center gap-4 text-xs terminal-text">
          <span className="text-green-500/60">
            STAGES: <span className="text-green-400">{completedCount}/{totalStages}</span>
          </span>
          <span className="text-green-500/60">
            PROGRESS: <span className="text-cyan-400">{progress}%</span>
          </span>
        </div>
      </div>

      {/* Main header */}
      <div className="px-6 py-5 flex items-center justify-between">
        <div>
          <GlitchTitle />
          <p className="text-green-500/50 text-xs terminal-text mt-1 tracking-widest">
            &gt; ADVANCED CAPTURE THE FLAG PLATFORM v2.4.1
          </p>
        </div>

        <div className="hidden md:flex flex-col items-end gap-2">
          <div className="flex gap-2 flex-wrap justify-end">
            {CATS.map((cat) => (
              <span key={cat} className="badge text-green-500/50 border border-green-500/20">
                {cat}
              </span>
            ))}
          </div>
          <div className="w-full bg-gray-900 rounded-full h-1 mt-1">
            <div className="progress-bar rounded-full" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* Terminal prompt bar */}
      <div className="px-6 py-2 bg-black/30 flex items-center gap-2 text-xs terminal-text">
        <span className="text-green-400">root@hackwave</span>
        <span className="text-white/40">:</span>
        <span className="text-cyan-400">~/ctf</span>
        <span className="text-white/40">$</span>
        <span className="text-green-300/70">./start_challenge.sh --mode=advanced --flag-format=HW&#123;...&#125;</span>
        <span className="blink text-green-400">▋</span>
      </div>
    </header>
  );
});
