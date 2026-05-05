import { useState } from 'react';
import { submitFlag } from '../api';
import type { SubmitResult } from '../types';
import Terminal, { type TerminalLine } from './Terminal';

interface SubmitPanelProps {
  onSuccess: () => void;
}

function ts() { return new Date().toTimeString().slice(0, 8); }

export default function SubmitPanel({ onSuccess }: SubmitPanelProps) {
  const [flag, setFlag]       = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState<SubmitResult | null>(null);
  const [lines, setLines]     = useState<TerminalLine[]>([
    { type: 'info',    content: 'Stage 8: Final flag submission.',          timestamp: ts() },
    { type: 'info',    content: 'You have collected all four fragments.',    timestamp: ts() },
    { type: 'command', content: '# Assemble: HW{frag1_frag2_frag3_frag4}', timestamp: ts() },
  ]);

  function add(line: TerminalLine) {
    setLines(p => [...p, { ...line, timestamp: ts() }]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!flag.trim() || loading) return;

    setLoading(true);
    add({ type: 'command', content: `submit "${flag.trim()}"` });

    try {
      const data = await submitFlag(flag.trim()) as SubmitResult;
      setResult(data);

      if (data.success) {
        add({ type: 'success', content: '✓ FLAG ACCEPTED.' });
        add({ type: 'success', content: `Score: ${data.score} | Rank: ${data.rank}` });
        if (data.time_seconds) {
          add({ type: 'info', content: `Completion time: ${data.time_seconds}s` });
        }
        onSuccess();
      } else {
        add({ type: 'error', content: `✗ ${data.message}` });
        setFlag('');
      }
    } catch (err) {
      add({ type: 'error', content: `Error: ${String(err)}` });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 fade-in">
      <div className="flex items-center gap-3">
        <span className="text-3xl">🏁</span>
        <div>
          <h2 className="orbitron text-lg font-bold text-white">Zero Hour</h2>
          <p className="text-green-500/60 text-xs terminal-text">
            Assemble the four fragments in order. Submit the complete flag.
          </p>
        </div>
      </div>

      {/* Fragment tracker — no values shown, just slots */}
      <div className="terminal-window p-4 neon-border">
        <p className="text-green-500/40 text-xs terminal-text mb-3 orbitron">FRAGMENT TRACKER</p>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="code-block text-center">
              <p className="text-green-500/30 text-xs mb-1">FRAG {n}</p>
              <p className="text-green-400/50 text-xs">Stage {n === 1 ? 1 : n === 2 ? 2 : n === 3 ? 3 : 4}</p>
              <p className="text-yellow-400/40 text-xs mt-1">????</p>
            </div>
          ))}
        </div>
        <p className="text-green-500/30 text-xs terminal-text mt-3">
          Format: HW&#123;frag1_frag2_frag3_frag4&#125;
        </p>
      </div>

      <Terminal lines={lines} title="submit_terminal" />

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex gap-3">
          <input
            type="text"
            className="cyber-input flex-1"
            placeholder="HW{...}"
            value={flag}
            onChange={e => setFlag(e.target.value)}
            disabled={loading || result?.success}
            spellCheck={false}
            autoComplete="off"
          />
          <button
            type="submit"
            className="btn-cyber btn-cyber-pink whitespace-nowrap"
            disabled={loading || !flag.trim() || result?.success}
          >
            {loading ? '⟳ SUBMITTING...' : '▶ SUBMIT FLAG'}
          </button>
        </div>
      </form>

      {result?.success && (
        <div
          className="terminal-window neon-border p-6 text-center fade-in"
          style={{ boxShadow: '0 0 40px rgba(0,255,65,0.5)' }}
        >
          <div
            className="orbitron text-2xl font-black text-green-400 mb-3"
            style={{ textShadow: '0 0 20px rgba(0,255,65,0.8)' }}
          >
            🏆 CHALLENGE COMPLETE
          </div>
          <div className="flex justify-center gap-8 text-xs terminal-text">
            <span className="text-cyan-400">SCORE <span className="text-white font-bold text-base ml-1">{result.score}</span></span>
            <span className="text-yellow-400">RANK <span className="text-white font-bold text-base ml-1">{result.rank}</span></span>
            {result.time_seconds && (
              <span className="text-green-400">TIME <span className="text-white font-bold text-base ml-1">{result.time_seconds}s</span></span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
