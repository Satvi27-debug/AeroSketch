import React from 'react';
import { Activity, AlertTriangle, Hand, Loader2 } from 'lucide-react';
import { GestureType, HandTrackingState } from '../types';

interface GestureStatusProps {
  status: HandTrackingState;
  isCameraActive: boolean;
}

const GESTURE_META: Record<GestureType, { label: string; desc: string; colorClass: string }> = {
  NONE: {
    label: 'Waiting',
    desc: 'Show your hand to the camera',
    colorClass: 'bg-slate-800/80 text-slate-300 border-slate-700',
  },
  DRAW: {
    label: 'Drawing (1 Finger)',
    desc: 'Any single finger lifted — drawing active',
    colorClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
  },
  INTERACT: {
    label: 'Select Toolbar (Thumb Only)',
    desc: 'Hold thumb over any left toolbar option to select',
    colorClass: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
  },
  PAUSE: {
    label: 'Paused (Palm / 2 Fingers)',
    desc: 'Pen lifted — strokes paused',
    colorClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  },
  ZOOM: {
    label: 'Zoom (3 Fingers)',
    desc: 'Move hand up/down to zoom canvas',
    colorClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  },
  CLEAR_FIST: {
    label: 'Hold Fist to Clear',
    desc: 'Hold closed fist for 1.2s to trigger clear prompt',
    colorClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
  },
};

export const GestureStatus: React.FC<GestureStatusProps> = ({ status, isCameraActive }) => {
  const meta = GESTURE_META[status.gesture];

  return (
    <div className="glass-panel-subtle rounded-xl p-2.5 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          Hand Tracking
        </span>
        {isCameraActive && status.isLoading && (
          <span className="flex items-center gap-1 text-[11px] text-cyan-300">
            <Loader2 className="w-3 h-3 animate-spin" />
            Loading Model...
          </span>
        )}
        {isCameraActive && !status.isLoading && status.isReady && (
          <span
            className={`text-[11px] font-medium ${
              status.isHandDetected ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {status.isHandDetected ? 'Hand Detected' : 'No Hand Detected'}
          </span>
        )}
      </div>

      {status.error && (
        <div className="flex items-start gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 p-2 text-[11px] text-rose-200">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{status.error}</span>
        </div>
      )}

      {isCameraActive && !status.isLoading && !status.isHandDetected && !status.error && (
        <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 border border-amber-500/25 px-2.5 py-1.5 text-[11px] text-amber-200">
          <Hand className="w-3.5 h-3.5 shrink-0" />
          <span>No hand detected. Hold your hand in front of the camera.</span>
        </div>
      )}

      {/* Active Gesture Badge */}
      <div className={`rounded-lg border px-2.5 py-1.5 transition-colors ${meta.colorClass}`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">{meta.label}</span>
          {status.isHandDetected && (
            <span className="font-mono text-[10px] opacity-80">
              {Math.round(status.gestureConfidence * 100)}%
            </span>
          )}
        </div>
        <p className="text-[11px] opacity-80 mt-0.5">{meta.desc}</p>
        {status.gesture === 'CLEAR_FIST' && status.fistHoldProgress > 0 && (
          <div className="w-full h-1.5 bg-slate-900/70 rounded-full overflow-hidden mt-1.5">
            <div
              className="h-full bg-rose-400 transition-all duration-75"
              style={{ width: `${Math.round(status.fistHoldProgress * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Compact Gesture Legend */}
      <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-400">
        <div className="bg-slate-900/50 rounded px-2 py-1">☝️ 1 Finger: Draw</div>
        <div className="bg-slate-900/50 rounded px-2 py-1">👍 Thumb: Select Tool</div>
        <div className="bg-slate-900/50 rounded px-2 py-1">🖐️ Palm / ✌️: Pause</div>
        <div className="bg-slate-900/50 rounded px-2 py-1">🤟 3 Fingers: Zoom</div>
        <div className="col-span-2 bg-slate-900/50 rounded px-2 py-1">
          ✊ Hold Fist (1.2s): Clear (with confirmation)
        </div>
      </div>
    </div>
  );
};
