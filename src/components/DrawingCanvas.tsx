import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Camera, CameraOff, Eye, EyeOff, FlipHorizontal, Loader2 } from 'lucide-react';
import { CameraDevice } from '../hooks/useCamera';
import { DrawingEngine } from '../services/drawingEngine';
import { DrawingSettings, GestureType, Point2D } from '../types';
import { LiveTrackingFrame } from '../hooks/useHandTracking';

export interface DrawingCanvasHandle {
  undo: () => void;
  redo: () => void;
  clear: () => void;
  isEmpty: () => boolean;
  getCanvas: () => HTMLCanvasElement | null;
  exportPNG: () => string;
  loadDataUrl: (dataUrl: string) => Promise<void>;
}

interface DrawingCanvasProps {
  settings: DrawingSettings;
  liveFrameRef: React.MutableRefObject<LiveTrackingFrame>;
  isCameraActive: boolean;
  isCameraStarting: boolean;
  cameraError: string | null;
  cameraDevices: CameraDevice[];
  selectedDeviceId: string;
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onSwitchCamera: (deviceId: string) => void;
  onToggleMirror: () => void;
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
  onRequestClearByFist: () => void;
}

export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 720;

const GESTURE_COLORS: Record<GestureType, string> = {
  NONE: '#64748b',
  DRAW: '#22d3ee',
  INTERACT: '#a78bfa',
  PAUSE: '#f59e0b',
  ZOOM: '#10b981',
  CLEAR_FIST: '#f43f5e',
};

export const DrawingCanvas = React.forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(
  (
    {
      settings,
      liveFrameRef,
      isCameraActive,
      isCameraStarting,
      cameraError,
      cameraDevices,
      selectedDeviceId,
      videoRef,
      onStartCamera,
      onStopCamera,
      onSwitchCamera,
      onToggleMirror,
      onHistoryChange,
      onRequestClearByFist,
    },
    ref
  ) => {
    const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<DrawingEngine | null>(null);

    const [showCameraBg, setShowCameraBg] = useState(true);
    const showCameraBgRef = useRef(showCameraBg);
    showCameraBgRef.current = showCameraBg;

    const settingsRef = useRef(settings);
    settingsRef.current = settings;

    const onHistoryChangeRef = useRef(onHistoryChange);
    onHistoryChangeRef.current = onHistoryChange;

    const onRequestClearByFistRef = useRef(onRequestClearByFist);
    onRequestClearByFistRef.current = onRequestClearByFist;

    const [zoom, setZoom] = useState(1);
    const pointerDrawingRef = useRef(false);
    const gestureDrawingRef = useRef(false);
    const fistTriggeredRef = useRef(false);

    const syncHistory = () => {
      const eng = engineRef.current;
      if (eng) {
        onHistoryChangeRef.current(eng.canUndo(), eng.canRedo());
      }
    };

    useEffect(() => {
      const canvas = drawCanvasRef.current;
      if (!canvas) return;
      canvas.width = LOGICAL_WIDTH;
      canvas.height = LOGICAL_HEIGHT;
      engineRef.current = new DrawingEngine(canvas);
      syncHistory();

      if (bgCanvasRef.current) {
        bgCanvasRef.current.width = LOGICAL_WIDTH;
        bgCanvasRef.current.height = LOGICAL_HEIGHT;
      }

      if (overlayCanvasRef.current) {
        overlayCanvasRef.current.width = LOGICAL_WIDTH;
        overlayCanvasRef.current.height = LOGICAL_HEIGHT;
      }
    }, []);

    useImperativeHandle(ref, () => ({
      undo: () => {
        engineRef.current?.undo();
        syncHistory();
      },
      redo: () => {
        engineRef.current?.redo();
        syncHistory();
      },
      clear: () => {
        engineRef.current?.clear();
        syncHistory();
      },
      isEmpty: () => engineRef.current?.isEmpty() ?? true,
      getCanvas: () => drawCanvasRef.current,
      exportPNG: () => engineRef.current?.exportPNGDataUrl('#070b16') ?? '',
      loadDataUrl: async (dataUrl: string) => {
        if (!engineRef.current) return;
        await engineRef.current.loadDataUrl(dataUrl);
        syncHistory();
      },
    }));

    // Real-time hand cursor & gesture drawing loop
    useEffect(() => {
      if (!isCameraActive) {
        if (gestureDrawingRef.current) {
          engineRef.current?.endStroke();
          gestureDrawingRef.current = false;
          syncHistory();
        }
        const oCtx = overlayCanvasRef.current?.getContext('2d');
        oCtx?.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        const bgCtx = bgCanvasRef.current?.getContext('2d');
        bgCtx?.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        return;
      }

      let rafId = 0;

      const renderLoop = () => {
        const frame = liveFrameRef.current;
        const overlay = overlayCanvasRef.current;
        const oCtx = overlay?.getContext('2d');
        const bgCtx = bgCanvasRef.current?.getContext('2d');
        const engine = engineRef.current;
        const curSettings = settingsRef.current;

        // Render live webcam frame directly behind the transparent drawing canvas
        if (bgCtx) {
          bgCtx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
          const video = videoRef.current;
          if (showCameraBgRef.current && video && video.readyState >= 2 && video.videoWidth > 0) {
            bgCtx.save();
            if (curSettings.mirrorWebcam) {
              bgCtx.translate(LOGICAL_WIDTH, 0);
              bgCtx.scale(-1, 1);
            }
            bgCtx.drawImage(video, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
            bgCtx.restore();
          }
        }

        if (oCtx) {
          oCtx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        }

        if (frame.isHandDetected && frame.cursor && engine) {
          const cx = frame.cursor.x * LOGICAL_WIDTH;
          const cy = frame.cursor.y * LOGICAL_HEIGHT;

          // Handle drawing strokes on DRAW gesture
          if (frame.gesture === 'DRAW') {
            if (!gestureDrawingRef.current) {
              engine.beginStroke(
                { x: cx, y: cy },
                {
                  tool: curSettings.tool,
                  color: curSettings.color,
                  brushSize: curSettings.brushSize,
                }
              );
              gestureDrawingRef.current = true;
            } else {
              engine.continueStroke(
                { x: cx, y: cy },
                {
                  tool: curSettings.tool,
                  color: curSettings.color,
                  brushSize: curSettings.brushSize,
                }
              );
            }
          } else if (gestureDrawingRef.current) {
            engine.endStroke();
            gestureDrawingRef.current = false;
            syncHistory();
          }

          // Handle ZOOM gesture
          if (frame.gesture === 'ZOOM' && frame.zoomDelta !== 0) {
            setZoom((z) => Math.max(0.6, Math.min(2.2, Number((z + frame.zoomDelta).toFixed(3)))));
          }

          // Handle deliberate fist hold for Clear confirmation
          if (frame.gesture === 'CLEAR_FIST' && frame.fistHoldProgress >= 1) {
            if (!fistTriggeredRef.current) {
              fistTriggeredRef.current = true;
              onRequestClearByFistRef.current();
            }
          } else if (frame.gesture !== 'CLEAR_FIST') {
            fistTriggeredRef.current = false;
          }

          // Draw real-time cursor indicator on overlay canvas
          if (oCtx) {
            const accent = GESTURE_COLORS[frame.gesture];
            const radius = Math.max(6, curSettings.brushSize / 2);

            oCtx.save();
            // Outer glow ring
            oCtx.beginPath();
            oCtx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
            oCtx.strokeStyle = accent;
            oCtx.lineWidth = 2.5;
            oCtx.shadowColor = accent;
            oCtx.shadowBlur = 12;
            oCtx.stroke();

            // Inner dot
            oCtx.beginPath();
            oCtx.arc(cx, cy, 3.5, 0, Math.PI * 2);
            oCtx.fillStyle = frame.gesture === 'DRAW' ? curSettings.color : accent;
            oCtx.fill();

            // Fist hold progress arc
            if (frame.gesture === 'CLEAR_FIST' && frame.fistHoldProgress > 0) {
              oCtx.beginPath();
              oCtx.arc(
                cx,
                cy,
                radius + 10,
                -Math.PI / 2,
                -Math.PI / 2 + Math.PI * 2 * frame.fistHoldProgress
              );
              oCtx.strokeStyle = '#f43f5e';
              oCtx.lineWidth = 3.5;
              oCtx.stroke();
            }

            // Mode label next to cursor
            oCtx.font = '600 11px Inter, sans-serif';
            oCtx.fillStyle = accent;
            oCtx.shadowBlur = 0;
            oCtx.fillText(frame.gesture, cx + radius + 10, cy + 4);
            oCtx.restore();
          }
        } else if (gestureDrawingRef.current && engine) {
          engine.endStroke();
          gestureDrawingRef.current = false;
          syncHistory();
        }

        rafId = requestAnimationFrame(renderLoop);
      };

      rafId = requestAnimationFrame(renderLoop);
      return () => cancelAnimationFrame(rafId);
    }, [isCameraActive, liveFrameRef]);

    const getCanvasPoint = (clientX: number, clientY: number): Point2D | null => {
      const canvas = drawCanvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        x: ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
        y: ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
      };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const pt = getCanvasPoint(e.clientX, e.clientY);
      if (!pt || !engineRef.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pointerDrawingRef.current = true;
      engineRef.current.beginStroke(pt, {
        tool: settings.tool,
        color: settings.color,
        brushSize: settings.brushSize,
      });
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!pointerDrawingRef.current) return;
      const pt = getCanvasPoint(e.clientX, e.clientY);
      if (!pt || !engineRef.current) return;
      engineRef.current.continueStroke(pt, {
        tool: settings.tool,
        color: settings.color,
        brushSize: settings.brushSize,
      });
    };

    const handlePointerUp = () => {
      if (!pointerDrawingRef.current) return;
      pointerDrawingRef.current = false;
      engineRef.current?.endStroke();
      syncHistory();
    };

    return (
      <div className="relative flex-1 min-h-0 flex flex-col glass-panel rounded-2xl p-2 sm:p-3 overflow-hidden">
        {/* Top canvas & camera bar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-2 px-1 shrink-0">
          <div className="flex items-center gap-2">
            {isCameraActive ? (
              <button
                onClick={onStopCamera}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/35 text-rose-200 text-xs font-medium transition-colors"
              >
                <CameraOff className="w-3.5 h-3.5" />
                Stop Camera
              </button>
            ) : (
              <button
                onClick={onStartCamera}
                disabled={isCameraStarting}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold shadow-sm shadow-cyan-500/25 disabled:opacity-60 transition-all"
              >
                {isCameraStarting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                {isCameraStarting ? 'Starting...' : 'Start Camera'}
              </button>
            )}

            <button
              onClick={onToggleMirror}
              title="Mirror Camera"
              className={`p-1.5 rounded-lg border text-xs transition-colors ${
                settings.mirrorWebcam
                  ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
            </button>

            {cameraDevices.length > 1 && (
              <select
                value={selectedDeviceId}
                onChange={(e) => onSwitchCamera(e.target.value)}
                className="max-w-[160px] rounded-lg bg-slate-900/80 border border-slate-800 px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-cyan-500/50"
              >
                {cameraDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))}
              </select>
            )}

            <span className="hidden sm:inline text-[11px] text-slate-400">
              {isCameraActive && showCameraBg
                ? '• Live Camera Canvas'
                : `• ${LOGICAL_WIDTH}×${LOGICAL_HEIGHT}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isCameraActive && (
              <button
                onClick={() => setShowCameraBg((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] border transition-colors ${
                  showCameraBg
                    ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {showCameraBg ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                Feed {showCameraBg ? 'On' : 'Off'}
              </button>
            )}
            <span className="font-mono text-slate-300">{Math.round(zoom * 100)}%</span>
            {zoom !== 1 && (
              <button
                onClick={() => setZoom(1)}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {cameraError && (
          <div className="w-full mb-2 rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 text-[11px] text-rose-200 shrink-0">
            {cameraError}
          </div>
        )}

        {/* Canvas Stage (4:3 matches webcam aspect ratio for 1:1 fingertip alignment) */}
        <div className="relative w-full flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-xl bg-[#070b16] border border-slate-800/90">
          <div
            className={`relative h-full max-h-full max-w-full aspect-[4/3] transition-transform duration-100 ease-out ${
              settings.showGrid ? 'canvas-grid-bg' : ''
            }`}
            style={{ transform: `scale(${zoom})` }}
          >
            {/* Live Camera Feed rendered directly behind the drawing canvas */}
            <canvas
              ref={bgCanvasRef}
              className="absolute inset-0 w-full h-full block pointer-events-none rounded-xl"
            />
            <canvas
              ref={drawCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative z-10 w-full h-full block touch-none cursor-crosshair rounded-xl"
            />
            <canvas
              ref={overlayCanvasRef}
              className="z-20 w-full h-full block pointer-events-none absolute inset-0 rounded-xl"
            />
          </div>
        </div>
      </div>
    );
  }
);

DrawingCanvas.displayName = 'DrawingCanvas';
