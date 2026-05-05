import { memo } from 'react';
import type { Stage } from '../types';

interface StageCardProps {
  stage: Stage;
  isActive: boolean;
  onClick: () => void;
}

const categoryBorderMap: Record<string, string> = {
  'Web / Recon': 'neon-border-cyan',
  'Crypto': 'neon-border-yellow',
  'Forensics': 'neon-border-pink',
  'Networking': 'neon-border',
  'Reverse Engineering': 'neon-border-purple',
  'OSINT': '',
  'Logic / Encoding': 'neon-border',
  'Flag Submit': 'neon-border-pink',
};

export default memo(function StageCard({ stage, isActive, onClick }: StageCardProps) {
  const isLocked = stage.status === 'locked';
  const isCompleted = stage.status === 'completed';
  const borderClass = categoryBorderMap[stage.category] || 'neon-border';

  return (
    <div
      className={`stage-card relative terminal-window ${borderClass} ${isActive ? 'ring-2 ring-green-400/50' : ''} ${isLocked ? 'locked opacity-60' : ''}`}
      onClick={!isLocked ? onClick : undefined}
      style={{ cursor: isLocked ? 'not-allowed' : 'pointer' }}
    >
      {/* Title bar */}
      <div className="terminal-titlebar">
        <div className="terminal-dot bg-red-500" />
        <div className="terminal-dot bg-yellow-500" />
        <div className="terminal-dot bg-green-500" />
        <span className="ml-2 text-xs text-gray-400 terminal-text flex-1">
          stage_{String(stage.id).padStart(2, '0')}.sh
        </span>
        {isCompleted && (
          <span className="badge bg-green-500/20 text-green-400 border border-green-500/40">
            ✓ SOLVED
          </span>
        )}
        {isLocked && (
          <span className="badge bg-red-500/20 text-red-400 border border-red-500/40">
            🔒 LOCKED
          </span>
        )}
        {!isLocked && !isCompleted && (
          <span className="badge bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
            ACTIVE
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          <span className="text-2xl">{stage.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="badge border"
                style={{
                  color: stage.categoryColor,
                  borderColor: `${stage.categoryColor}40`,
                  backgroundColor: `${stage.categoryColor}10`,
                }}
              >
                {stage.category}
              </span>
            </div>
            <h3 className="orbitron text-sm font-bold text-white/90 mb-1">
              {stage.title}
            </h3>
            <p className="text-xs text-green-500/60 terminal-text leading-relaxed">
              {stage.description}
            </p>
          </div>
        </div>

        {/* Stage number */}
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-green-500/30 terminal-text">
            /api{stage.endpoint}
          </span>
          <span
            className="orbitron text-xs font-bold"
            style={{ color: stage.categoryColor }}
          >
            STAGE {stage.id}
          </span>
        </div>
      </div>

      {/* Locked overlay */}
      {isLocked && (
        <div className="locked-overlay rounded-none">
          <div className="text-center">
            <div className="text-4xl mb-2">🔒</div>
            <p className="text-red-400/70 text-xs terminal-text">
              Complete previous stage to unlock
            </p>
          </div>
        </div>
      )}
    </div>
  );
});
