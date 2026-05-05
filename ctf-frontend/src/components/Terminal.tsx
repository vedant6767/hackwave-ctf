import { useEffect, useRef, memo } from 'react';

export interface TerminalLine {
  type: 'command' | 'output' | 'error' | 'success' | 'info' | 'warning';
  content: string;
  timestamp?: string;
}

interface TerminalProps {
  lines: TerminalLine[];
  title?: string;
}

const typeColors: Record<TerminalLine['type'], string> = {
  command: 'text-cyan-400',
  output: 'text-green-400/80',
  error: 'text-red-400',
  success: 'text-green-400',
  info: 'text-yellow-400/80',
  warning: 'text-orange-400',
};

const typePrefixes: Record<TerminalLine['type'], string> = {
  command: '$ ',
  output: '  ',
  error: '✗ ',
  success: '✓ ',
  info: '→ ',
  warning: '⚠ ',
};

export default memo(function Terminal({ lines, title = 'terminal' }: TerminalProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  return (
    <div className="terminal-window neon-border">
      <div className="terminal-titlebar">
        <div className="terminal-dot bg-red-500" />
        <div className="terminal-dot bg-yellow-500" />
        <div className="terminal-dot bg-green-500" />
        <span className="ml-2 text-xs text-gray-400 terminal-text">{title}</span>
      </div>
      <div className="p-4 min-h-[200px] max-h-[500px] overflow-y-auto">
        {lines.length === 0 && (
          <div className="text-green-500/30 text-xs terminal-text">
            Awaiting input...
          </div>
        )}
        {lines.map((line, i) => (
          <div
            key={i}
            className={`text-xs terminal-text mb-1 fade-in ${typeColors[line.type]}`}
          >
            <span className="text-green-500/30 mr-2 select-none">
              {line.timestamp || ''}
            </span>
            <span className="text-green-500/50 select-none">{typePrefixes[line.type]}</span>
            <span className="whitespace-pre-wrap break-all">{line.content}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
});
