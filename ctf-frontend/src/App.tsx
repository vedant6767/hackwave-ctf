import { useState, useCallback, useRef } from 'react';
import Header from './components/Header';
import StageCard from './components/StageCard';
import StagePanel from './components/StagePanel';
import SubmitPanel from './components/SubmitPanel';
import MatrixRain from './components/MatrixRain';
import CountdownTimer from './components/CountdownTimer';
import { STAGES } from './stages';
import type { Stage, StageStatus } from './types';

export default function App() {
  const [stages, setStages]        = useState<Stage[]>(STAGES);
  const [activeStageId, setActive] = useState<number | null>(null);
  const [ctfComplete, setComplete] = useState(false);
  const [timerStart, setTimerStart] = useState<number | null>(null);
  const [timeUp, setTimeUp]        = useState(false);
  const timerStarted               = useRef(false);

  const completedCount = stages.filter(s => s.status === 'completed').length;

  const handleStageClick = useCallback((id: number) => {
    // Start timer on first stage interaction
    if (!timerStarted.current) {
      timerStarted.current = true;
      setTimerStart(Date.now());
    }
    setActive(id);
  }, []);

  const handleUnlock = useCallback((nextId: number) => {
    setStages(prev =>
      prev.map(s => s.id === nextId ? { ...s, status: 'available' as StageStatus } : s)
    );
  }, []);

  const handleSolved = useCallback((stageId: number) => {
    setStages(prev =>
      prev.map(s => s.id === stageId ? { ...s, status: 'completed' as StageStatus } : s)
    );
  }, []);

  const handleCtfSuccess = useCallback(() => {
    setComplete(true);
    setStages(prev => prev.map(s => ({ ...s, status: 'completed' as StageStatus })));
  }, []);

  const handleTimeUp = useCallback(() => {
    if (!ctfComplete) setTimeUp(true);
  }, [ctfComplete]);

  const activeStage = stages.find(s => s.id === activeStageId);

  return (
    <div className="min-h-screen bg-[#0a0a0f] relative">
      <MatrixRain />
      <div className="relative z-10">
        <Header completedCount={completedCount} totalStages={stages.length} />

        <main className="max-w-7xl mx-auto px-4 py-6">

          {/* Time's up overlay */}
          {timeUp && !ctfComplete && (
            <div
              className="terminal-window neon-border-pink mb-6 p-6 text-center fade-in"
              style={{ boxShadow: '0 0 40px rgba(255,0,110,0.6)' }}
            >
              <div className="orbitron text-3xl font-black text-red-400 mb-2 glitch">
                ⏰ TIME EXPIRED
              </div>
              <p className="text-red-400/60 terminal-text text-sm">
                30 minutes elapsed. The challenge is over. Better luck next time.
              </p>
            </div>
          )}

          {/* CTF complete banner */}
          {ctfComplete && (
            <div
              className="terminal-window neon-border mb-6 p-6 text-center fade-in"
              style={{ boxShadow: '0 0 40px rgba(0,255,65,0.4)' }}
            >
              <div
                className="orbitron text-3xl font-black text-green-400 mb-2"
                style={{ textShadow: '0 0 30px rgba(0,255,65,1)' }}
              >
                🏆 HACKWAVE CTF — COMPLETE
              </div>
              <p className="text-green-500/60 terminal-text text-sm">
                Elite Hacker status confirmed.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Left: stage list + timer */}
            <div className="lg:col-span-1 space-y-3">

              {/* Timer */}
              {timerStart && !ctfComplete && (
                <CountdownTimer startedAt={timerStart} onExpire={handleTimeUp} />
              )}
              {!timerStart && (
                <div className="terminal-window p-3 neon-border">
                  <p className="text-green-500/30 text-xs terminal-text orbitron">⏱ TIMER</p>
                  <p className="text-green-500/20 text-xs terminal-text mt-1">
                    Starts when you open Stage 1. 30 minutes.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="text-green-400 text-xs terminal-text orbitron font-bold tracking-widest">
                  CHALLENGE STAGES
                </span>
                <div className="flex-1 h-px bg-green-500/20" />
              </div>

              {stages.map(stage => (
                <StageCard
                  key={stage.id}
                  stage={stage}
                  isActive={activeStageId === stage.id}
                  onClick={() => handleStageClick(stage.id)}
                />
              ))}

              <div className="terminal-window p-3">
                <p className="text-green-500/30 text-xs terminal-text mb-2">LEGEND</p>
                <div className="space-y-1 text-xs terminal-text">
                  {[
                    ['ACTIVE',    'bg-cyan-500/20 text-cyan-400 border-cyan-500/40',   'Available'],
                    ['✓ SOLVED',  'bg-green-500/20 text-green-400 border-green-500/40','Completed'],
                    ['🔒 LOCKED', 'bg-red-500/20 text-red-400 border-red-500/40',      'Locked'],
                  ].map(([label, cls, desc]) => (
                    <div key={label} className="flex items-center gap-2">
                      <span className={`badge border ${cls}`}>{label}</span>
                      <span className="text-green-500/40">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: active panel */}
            <div className="lg:col-span-2">
              {!activeStage && (
                <div className="terminal-window neon-border min-h-[400px] flex items-center justify-center">
                  <div className="text-center space-y-3 p-8">
                    <div
                      className="orbitron text-4xl font-black text-green-400/20"
                      style={{ textShadow: '0 0 20px rgba(0,255,65,0.08)' }}
                    >
                      HACKWAVE
                    </div>
                    <p className="text-green-500/30 terminal-text text-sm">
                      Select a stage to begin. Timer starts on first click.
                    </p>
                    <p className="text-green-500/20 terminal-text text-xs">
                      No hints. No shortcuts. 30 minutes.
                    </p>
                    <span className="blink text-green-400 text-xl inline-block mt-2">▋</span>
                  </div>
                </div>
              )}

              {activeStage && activeStage.id !== 8 && (
                <StagePanel
                  key={activeStage.id}
                  stage={activeStage}
                  onUnlock={handleUnlock}
                  onSolved={handleSolved}
                  disabled={timeUp && !ctfComplete}
                />
              )}

              {activeStage && activeStage.id === 8 && (
                <SubmitPanel onSuccess={handleCtfSuccess} />
              )}
            </div>
          </div>

          <footer className="mt-12 border-t border-green-500/10 pt-4 text-center">
            <p className="text-green-500/15 text-xs terminal-text">
              HackWave CTF v2.4.1 — Hard Mode — 30 min — No hints — No shortcuts
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
