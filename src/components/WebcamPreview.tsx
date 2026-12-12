import React, { useEffect, useRef } from 'react';
import { Camera, CameraOff, FlipHorizontal, Loader2, ShieldCheck } from 'lucide-react';
import { CameraDevice } from '../hooks/useCamera';
import { LiveTrackingFrame } from '../hooks/useHandTracking';

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

interface WebcamPreviewProps {
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  isActive: boolean;
  isStarting: boolean;
  error: string | null;
  devices: CameraDevice[];
  selectedDeviceId: string;
  mirrorWebcam: boolean;
  liveFrameRef: React.MutableRefObject<LiveTrackingFrame>;
  onStart: () => void;
  onStop: () => void;
  onSwitchCamera: (deviceId: string) => void;
  onToggleMirror: () => void;
}

export const WebcamPreview: React.FC<WebcamPreviewProps> = ({
  videoRef,
  isActive,
  isStarting,
  error,
  devices,
  selectedDeviceId,
  mirrorWebcam,
  liveFrameRef,
  onStart,
  onStop,
  onSwitchCamera,
  onToggleMirror,
}) => {
  const skeletonCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Draw 21 hand landmarks onto preview overlay at 60fps without React re-renders
  useEffect(() => {
    const canvas = skeletonCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!isActive) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    const draw = () => {
      const { landmarks, isHandDetected } = liveFrameRef.current;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isHandDetected && landmarks) {
        const w = canvas.width;
        const h = canvas.height;
        const mapX = (x: number) => (mirrorWebcam ? (1 - x) * w : x * w);
        const mapY = (y: number) => y * h;

        ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
        ctx.lineWidth = 2;
        for (const [a, b] of HAND_CONNECTIONS) {
          const pA = landmarks[a];
          const pB = landmarks[b];
          if (!pA || !pB) continue;
          ctx.beginPath();
          ctx.moveTo(mapX(pA.x), mapY(pA.y));
          ctx.lineTo(mapX(pB.x), mapY(pB.y));
          ctx.stroke();
        }

        for (let i = 0; i < landmarks.length; i++) {
          const lm = landmarks[i];
          const isIndexTip = i === 8;
          ctx.beginPath();
          ctx.arc(mapX(lm.x), mapY(lm.y), isIndexTip ? 5 : 2.8, 0, Math.PI * 2);
          ctx.fillStyle = isIndexTip ? '#f472b6' : '#38bdf8';
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isActive, liveFrameRef, mirrorWebcam]);

  return (
    <div className="glass-panel-subtle rounded-xl p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Webcam Feed
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleMirror}
            title="Mirror Webcam"
            className={`p-1.5 rounded-lg border text-xs transition-colors ${
              mirrorWebcam
                ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'
                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
          </button>
          {isActive ? (
            <button
              onClick={onStop}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/35 text-rose-200 text-xs font-medium transition-colors"
            >
              <CameraOff className="w-3.5 h-3.5" />
              Stop
            </button>
          ) : (
            <button
              onClick={onStart}
              disabled={isStarting}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-medium shadow-sm shadow-cyan-500/25 disabled:opacity-60 transition-all"
            >
              {isStarting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
              {isStarting ? 'Starting...' : 'Start Camera'}
            </button>
          )}
        </div>
      </div>

      {/* Video Container */}
      <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-[#060913] border border-slate-800">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${mirrorWebcam ? 'scale-x-[-1]' : ''} ${
            isActive ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <canvas
          ref={skeletonCanvasRef}
          width={320}
          height={240}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />

        {!isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <Camera className="w-8 h-8 text-slate-600 mb-2" />
            <p className="text-xs text-slate-400">
              Click <span className="text-cyan-300 font-medium">Start Camera</span> to enable air drawing.
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Mouse & touch drawing work anytime.
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-2.5 py-2 text-[11px] text-rose-200">
          {error}
        </div>
      )}

      {devices.length > 1 && (
        <select
          value={selectedDeviceId}
          onChange={(e) => onSwitchCamera(e.target.value)}
          className="w-full rounded-lg bg-slate-900/80 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/50"
        >
          {devices.map((d) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label}
            </option>
          ))}
        </select>
      )}

      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>Processed locally on your device. No video is stored or uploaded.</span>
      </div>
    </div>
  );
};
