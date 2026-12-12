import React, { useEffect, useRef, useState } from 'react';
import { Box, Download, Save, ShieldCheck, Sliders, X } from 'lucide-react';
import { DrawingCanvas, DrawingCanvasHandle } from '../components/DrawingCanvas';
import { DrawingToolbar } from '../components/DrawingToolbar';
import { GestureStatus } from '../components/GestureStatus';
import { CameraDevice } from '../hooks/useCamera';
import { LiveTrackingFrame } from '../hooks/useHandTracking';
import { extractContoursFromCanvas } from '../services/contourProcessor';
import { downloadDataUrl, sanitizeFilename } from '../services/modelExporter';
import {
  DrawingSettings,
  ExtractedContour,
  HandTrackingState,
  ThreeDSettings,
} from '../types';

interface WorkspaceProps {
  drawingSettings: DrawingSettings;
  onDrawingSettingsChange: (patch: Partial<DrawingSettings>) => void;
  threeDSettings: ThreeDSettings;
  onThreeDSettingsChange: (patch: Partial<ThreeDSettings>) => void;
  camera: {
    videoRef: React.MutableRefObject<HTMLVideoElement | null>;
    stream: MediaStream | null;
    isActive: boolean;
    isStarting: boolean;
    error: string | null;
    devices: CameraDevice[];
    selectedDeviceId: string;
    startCamera: () => void;
    stopCamera: () => void;
    switchCamera: (deviceId: string) => void;
  };
  trackingStatus: HandTrackingState;
  liveFrameRef: React.MutableRefObject<LiveTrackingFrame>;
  pendingDataUrl: string | null;
  onConsumedPendingDataUrl: () => void;
  onConvertTo3D: (contours: ExtractedContour[], drawingDataUrl: string) => void;
  onSave2D: (name: string, drawingDataUrl: string) => Promise<void>;
}

export const Workspace: React.FC<WorkspaceProps> = ({
  drawingSettings,
  onDrawingSettingsChange,
  threeDSettings,
  onThreeDSettingsChange,
  camera,
  trackingStatus,
  liveFrameRef,
  pendingDataUrl,
  onConsumedPendingDataUrl,
  onConvertTo3D,
  onSave2D,
}) => {
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<DrawingCanvasHandle | null>(null);
  const thumbCursorRef = useRef<HTMLDivElement | null>(null);
  const thumbArcRef = useRef<SVGCircleElement | null>(null);

  const onDrawingSettingsChangeRef = useRef(onDrawingSettingsChange);
  onDrawingSettingsChangeRef.current = onDrawingSettingsChange;

  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const [showClearModal, setShowClearModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [projectName, setProjectName] = useState('Air Sketch');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);

  useEffect(() => {
    if (pendingDataUrl && canvasRef.current) {
      canvasRef.current.loadDataUrl(pendingDataUrl).then(() => {
        onConsumedPendingDataUrl();
      });
    }
  }, [pendingDataUrl, onConsumedPendingDataUrl]);

  // Thumb-only (INTERACT) floating cursor + dwell-click for left toolbar buttons & brush size slider
  useEffect(() => {
    if (!camera.isActive) {
      if (thumbCursorRef.current) {
        thumbCursorRef.current.style.opacity = '0';
      }
      return;
    }

    let rafId = 0;
    let hoveredEl: HTMLElement | null = null;
    let hoverStart = 0;
    let lastClickTime = 0;
    const dwellMs = 550;
    const circumference = 2 * Math.PI * 16;

    const loop = () => {
      const frame = liveFrameRef.current;
      const cursorEl = thumbCursorRef.current;
      const arcEl = thumbArcRef.current;
      const wsEl = workspaceRef.current;

      if (frame.isHandDetected && frame.gesture === 'INTERACT' && frame.cursor && cursorEl && wsEl) {
        const wsRect = wsEl.getBoundingClientRect();
        const clientX = wsRect.left + frame.cursor.x * wsRect.width;
        const clientY = wsRect.top + frame.cursor.y * wsRect.height;

        cursorEl.style.opacity = '1';
        cursorEl.style.transform = `translate3d(${clientX - 20}px, ${clientY - 20}px, 0)`;

        const hit = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
        const sliderEl = hit?.closest('[data-gesture-slider="brushSize"]') as HTMLElement | null;
        const clickableEl = hit?.closest('[data-gesture-clickable="true"]') as HTMLElement | null;

        if (sliderEl) {
          const rect = sliderEl.getBoundingClientRect();
          const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
          const nextSize = Math.round(2 + ratio * 38);
          onDrawingSettingsChangeRef.current({ brushSize: nextSize });
          hoveredEl = null;
          if (arcEl) arcEl.style.strokeDashoffset = `${circumference}`;
        } else if (clickableEl) {
          const now = performance.now();
          if (hoveredEl !== clickableEl) {
            hoveredEl = clickableEl;
            hoverStart = now;
          }
          const progress = Math.min(1, (now - hoverStart) / dwellMs);
          if (arcEl) {
            arcEl.style.strokeDashoffset = `${circumference * (1 - progress)}`;
          }
          if (progress >= 1 && now - lastClickTime > 750) {
            lastClickTime = now;
            hoverStart = now;
            clickableEl.click();
          }
        } else {
          hoveredEl = null;
          if (arcEl) arcEl.style.strokeDashoffset = `${circumference}`;
        }
      } else {
        if (cursorEl) cursorEl.style.opacity = '0';
        hoveredEl = null;
        if (arcEl) arcEl.style.strokeDashoffset = `${circumference}`;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [camera.isActive, liveFrameRef]);

  const handleConvert = () => {
    setStatusError(null);
    const canvas = canvasRef.current?.getCanvas();
    if (!canvas || canvasRef.current?.isEmpty()) {
      setStatusError('Draw something on the canvas before converting to 3D.');
      return;
    }

    setIsConverting(true);
    try {
      const contours = extractContoursFromCanvas(canvas, {
        minRegionArea: threeDSettings.minRegionArea,
        simplifyTolerance: threeDSettings.simplifyTolerance,
        smoothIterations: threeDSettings.smoothIterations,
      });

      if (contours.length === 0) {
        setStatusError(
          'No closed or sufficiently large drawn regions were detected. Try drawing thicker or larger strokes.'
        );
        return;
      }

      const dataUrl = canvasRef.current?.exportPNG() ?? '';
      onConvertTo3D(contours, dataUrl);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to convert drawing to 3D.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleExportPNG = () => {
    setStatusError(null);
    if (canvasRef.current?.isEmpty()) {
      setStatusError('Canvas is empty. Draw something before exporting.');
      return;
    }
    const dataUrl = canvasRef.current?.exportPNG();
    if (dataUrl) {
      downloadDataUrl(dataUrl, `${sanitizeFilename(projectName)}.png`);
    }
  };

  const handleConfirmSave2D = async () => {
    const dataUrl = canvasRef.current?.exportPNG();
    if (!dataUrl) return;
    await onSave2D(projectName.trim() || 'Air Sketch', dataUrl);
    setShowSaveModal(false);
  };

  return (
    <div
      ref={workspaceRef}
      className="max-w-[1680px] mx-auto px-3 sm:px-5 py-3 flex flex-col lg:flex-row gap-3 lg:h-[calc(100vh-66px)] lg:overflow-hidden"
    >
      {/* Hidden video element used as MediaPipe source while live feed renders inside main canvas */}
      <video ref={camera.videoRef} autoPlay playsInline muted className="hidden" />

      {/* Floating Thumb Selection Cursor (visible during INTERACT gesture) */}
      <div
        ref={thumbCursorRef}
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 z-50 pointer-events-none transition-opacity duration-100"
      >
        <svg width="40" height="40" viewBox="0 0 40 40" className="-rotate-90 drop-shadow-[0_0_8px_rgba(167,139,250,0.9)]">
          <circle cx="20" cy="20" r="16" fill="rgba(167,139,250,0.18)" stroke="rgba(167,139,250,0.45)" strokeWidth="2" />
          <circle
            ref={thumbArcRef}
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="3"
            strokeDasharray={2 * Math.PI * 16}
            strokeDashoffset={2 * Math.PI * 16}
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Left Toolbar */}
      <DrawingToolbar
        settings={drawingSettings}
        onChange={onDrawingSettingsChange}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={() => canvasRef.current?.undo()}
        onRedo={() => canvasRef.current?.redo()}
        onRequestClear={() => setShowClearModal(true)}
      />

      {/* Center Drawing Canvas + Bottom Action Strip */}
      <div className="flex-1 flex flex-col gap-2.5 min-w-0 min-h-0">
        {statusError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-4 py-2 text-xs text-rose-200 flex items-center justify-between shrink-0">
            <span>{statusError}</span>
            <button onClick={() => setStatusError(null)} className="text-rose-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <DrawingCanvas
          ref={canvasRef}
          settings={drawingSettings}
          liveFrameRef={liveFrameRef}
          isCameraActive={camera.isActive}
          isCameraStarting={camera.isStarting}
          cameraError={camera.error}
          cameraDevices={camera.devices}
          selectedDeviceId={camera.selectedDeviceId}
          videoRef={camera.videoRef}
          onStartCamera={camera.startCamera}
          onStopCamera={camera.stopCamera}
          onSwitchCamera={camera.switchCamera}
          onToggleMirror={() =>
            onDrawingSettingsChange({ mirrorWebcam: !drawingSettings.mirrorWebcam })
          }
          onHistoryChange={(u, r) => {
            setCanUndo(u);
            setCanRedo(r);
          }}
          onRequestClearByFist={() => setShowClearModal(true)}
        />

        {/* Bottom Action Strip */}
        <div className="glass-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (canvasRef.current?.isEmpty()) {
                  setStatusError('Draw something before saving.');
                  return;
                }
                setShowSaveModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 transition-colors"
            >
              <Save className="w-3.5 h-3.5 text-violet-300" />
              Save 2D
            </button>
            <button
              onClick={handleExportPNG}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-cyan-300" />
              Export PNG
            </button>
          </div>

          <button
            onClick={handleConvert}
            disabled={isConverting}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 text-white shadow-lg shadow-cyan-500/25 disabled:opacity-50 transition-all"
          >
            <Box className="w-4 h-4" />
            {isConverting ? 'Extruding...' : 'Convert to 3D'}
          </button>
        </div>
      </div>

      {/* Right Panel: Gesture Status & Quick Settings (No mini webcam box) */}
      <aside className="glass-panel rounded-2xl p-3 flex flex-col gap-3 w-full lg:w-[290px] shrink-0 overflow-y-auto">
        <GestureStatus status={trackingStatus} isCameraActive={camera.isActive} />

        {/* Drawing & 3D Conversion Settings */}
        <div className="glass-panel-subtle rounded-xl p-3 space-y-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-violet-400" />
            Tracking & 3D Settings
          </span>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Gesture Sensitivity</span>
              <span className="font-mono text-cyan-300">
                {Math.round(drawingSettings.gestureSensitivity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={drawingSettings.gestureSensitivity}
              onChange={(e) =>
                onDrawingSettingsChange({ gestureSensitivity: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Cursor Smoothing</span>
              <span className="font-mono text-cyan-300">
                {Math.round(drawingSettings.smoothingFactor * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.85}
              step={0.05}
              value={drawingSettings.smoothingFactor}
              onChange={(e) =>
                onDrawingSettingsChange({ smoothingFactor: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Extrusion Depth</span>
              <span className="font-mono text-cyan-300">{threeDSettings.extrusionDepth}</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              value={threeDSettings.extrusionDepth}
              onChange={(e) =>
                onThreeDSettingsChange({ extrusionDepth: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 px-1 mt-auto">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Processed locally on your device. No video is stored.</span>
        </div>
      </aside>

      {/* Clear Confirmation Modal */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-2xl p-6 max-w-sm w-full space-y-4 border border-slate-700">
            <h3 className="font-display text-lg font-semibold text-white">Clear Canvas?</h3>
            <p className="text-xs text-slate-300">
              This will clear your current drawing on the canvas. You can still undo right after
              clearing.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  canvasRef.current?.clear();
                  setShowClearModal(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white"
              >
                Clear Canvas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save 2D Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-2xl p-6 max-w-sm w-full space-y-4 border border-slate-700">
            <h3 className="font-display text-lg font-semibold text-white">Save 2D Drawing</h3>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Project name"
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowSaveModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSave2D}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white"
              >
                Save to Creations
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
