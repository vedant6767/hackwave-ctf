import { useState } from 'react';
import type { Stage, VerifyResult } from '../types';
import { fetchStage, verifyAnswer, initSession } from '../api';
import Terminal, { type TerminalLine } from './Terminal';

interface StagePanelProps {
  stage: Stage;
  onUnlock: (nextStageId: number) => void;
  onSolved: (stageId: number) => void;
  disabled?: boolean;
}

function ts() { return new Date().toTimeString().slice(0, 8); }
function fmt(obj: unknown) { return JSON.stringify(obj, null, 2); }

export default function StagePanel({ stage, onUnlock, onSolved, disabled = false }: StagePanelProps) {
  const [loading, setLoading]     = useState(false);
  const [response, setResponse]   = useState<unknown>(null);
  const [respHeaders, setRespHeaders] = useState<Record<string, string> | null>(null);
  const [answer, setAnswer]       = useState('');
  const [verifying, setVerifying] = useState(false);
  const [solved, setSolved]       = useState(false);
  const [locked, setLocked]       = useState(false);
  const [lines, setLines]         = useState<TerminalLine[]>([
    { type: 'info',    content: `[Stage ${stage.id}] ${stage.title}`, timestamp: ts() },
    { type: 'info',    content: `Category: ${stage.category}`,        timestamp: ts() },
    { type: 'command', content: `# Endpoint: GET /api${stage.endpoint}`, timestamp: ts() },
  ]);

  function add(line: TerminalLine) {
    setLines(p => [...p, { ...line, timestamp: ts() }]);
  }

  async function handleFetch() {
    setLoading(true);
    add({ type: 'command', content: `curl -i http://localhost:3001/api${stage.endpoint}` });

    try {
      if (stage.id === 1) {
        // Stage 1 uses initSession to capture headers
        const { headers } = await initSession();
        setRespHeaders(headers);
        add({ type: 'success', content: 'Response received. Check headers AND body.' });
        add({ type: 'warning', content: `${Object.keys(headers).length} response headers captured.` });
        // Show all headers in terminal (no decoding — player must do it)
        Object.entries(headers).forEach(([k, v]) => {
          add({ type: 'output', content: `  ${k}: ${v}` });
        });
      } else {
        const data = await fetchStage(stage.endpoint);
        setResponse(data);
        add({ type: 'success', content: 'Response received.' });
      }
    } catch (err) {
      add({ type: 'error', content: `Request failed: ${String(err)}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!answer.trim() || solved || locked) return;

    setVerifying(true);
    add({ type: 'command', content: `verify --stage=${stage.id} --answer="${answer.trim()}"` });

    try {
      const result = await verifyAnswer(stage.id, answer.trim()) as VerifyResult;

      if (result.verified) {
        setSolved(true);
        add({ type: 'success', content: `✓ Correct. Fragment accepted.` });
        if (result.unlocked) {
          add({ type: 'success', content: `Stage ${result.unlocked} unlocked.` });
          onUnlock(result.unlocked);
        }
        onSolved(stage.id);
      } else {
        add({ type: 'error', content: `✗ ${result.message}` });
        setAnswer('');
        // Handle lockout
        if (result.message?.includes('Locked')) {
          setLocked(true);
          const match = result.message.match(/(\d+)s/);
          const secs = match ? parseInt(match[1]) : 30;
          add({ type: 'warning', content: `⏳ Locked out for ${secs}s. Cooling down...` });
          setTimeout(() => {
            setLocked(false);
            add({ type: 'info', content: 'Lockout expired. You may try again.' });
          }, secs * 1000);
        }
      }
    } catch (err) {
      add({ type: 'error', content: `Verification error: ${String(err)}` });
    } finally {
      setVerifying(false);
    }
  }

  const hasData = response !== null || respHeaders !== null;

  return (
    <div className="space-y-4 fade-in">
      {/* Stage header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="text-3xl mt-1">{stage.icon}</span>
          <div>
            <h2 className="orbitron text-lg font-bold text-white leading-tight">
              {stage.title}
            </h2>
            <p className="text-green-500/60 text-xs terminal-text mt-1 max-w-lg leading-relaxed">
              {stage.description}
            </p>
          </div>
        </div>
        <span
          className="badge border shrink-0 mt-1"
          style={{
            color: stage.categoryColor,
            borderColor: `${stage.categoryColor}50`,
            backgroundColor: `${stage.categoryColor}10`,
          }}
        >
          {stage.category}
        </span>
      </div>

      {/* Fetch button */}
      <div className="flex gap-3">
        <button
          className="btn-cyber btn-cyber-cyan"
          onClick={handleFetch}
          disabled={loading || disabled}
        >
          {loading ? '⟳ FETCHING...' : `▶ FETCH /api${stage.endpoint}`}
        </button>
        {solved && (
          <span className="badge bg-green-500/20 text-green-400 border border-green-500/40 self-center px-4 py-2">
            ✓ STAGE SOLVED
          </span>
        )}
      </div>

      {/* Terminal */}
      <Terminal lines={lines} title={`stage_${stage.id}.sh`} />

      {/* Raw response — no helpers, no decoding */}
      {hasData && (
        <div className="terminal-window neon-border-cyan">
          <div className="terminal-titlebar">
            <div className="terminal-dot bg-red-500" />
            <div className="terminal-dot bg-yellow-500" />
            <div className="terminal-dot bg-green-500" />
            <span className="ml-2 text-xs text-gray-400 terminal-text">
              raw_response — /api{stage.endpoint}
            </span>
          </div>
          <div className="p-4 max-h-[420px] overflow-y-auto">
            {respHeaders && (
              <div className="mb-4">
                <p className="text-cyan-400/60 text-xs terminal-text mb-2">── HTTP RESPONSE HEADERS ──</p>
                <pre className="code-block text-cyan-300/80 text-xs">
                  {Object.entries(respHeaders).map(([k, v]) => `${k}: ${v}`).join('\n')}
                </pre>
              </div>
            )}
            {response !== null && (
              <div>
                <p className="text-cyan-400/60 text-xs terminal-text mb-2">── RESPONSE BODY ──</p>
                <pre className="code-block text-green-300/80 text-xs">
                  {fmt(response)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Answer submission — only shown after fetching */}
      {hasData && !solved && (
        <div className="terminal-window neon-border-yellow p-4">
          <p className="text-yellow-400/80 text-xs terminal-text mb-3 orbitron">
            ⚡ SUBMIT FRAGMENT — {stage.answerHint}
          </p>
          <form onSubmit={handleVerify} className="flex gap-3">
            <input
              type="text"
              className="cyber-input flex-1"
              placeholder="Enter decoded fragment..."
              value={answer}
              onChange={e => setAnswer(e.target.value)}
              disabled={verifying || solved || locked}
              spellCheck={false}
              autoComplete="off"
            />
            <button
              type="submit"
              className="btn-cyber whitespace-nowrap"
              disabled={verifying || !answer.trim() || solved || locked}
            >
              {locked ? '🔒 LOCKED' : verifying ? '⟳ CHECKING...' : '▶ VERIFY'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
