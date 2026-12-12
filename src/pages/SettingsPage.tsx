import React from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import {
  DEFAULT_3D_SETTINGS,
  DEFAULT_DRAWING_SETTINGS,
  DrawingSettings,
  ThreeDSettings,
} from '../types';

interface SettingsPageProps {
  drawingSettings: DrawingSettings;
  onDrawingSettingsChange: (patch: Partial<DrawingSettings>) => void;
  threeDSettings: ThreeDSettings;
  onThreeDSettingsChange: (patch: Partial<ThreeDSettings>) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  drawingSettings,
  onDrawingSettingsChange,
  threeDSettings,
  onThreeDSettingsChange,
}) => {
  const handleResetAll = () => {
    onDrawingSettingsChange(DEFAULT_DRAWING_SETTINGS);
    onThreeDSettingsChange(DEFAULT_3D_SETTINGS);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Sliders className="w-6 h-6 text-cyan-400" />
            Studio Settings
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Calibrate hand tracking sensitivity, cursor smoothing, and 2D-to-3D contour processing.
          </p>
        </div>
        <button
          onClick={handleResetAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display font-semibold text-base text-slate-100">
            Hand Tracking & Canvas
          </h2>

          <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
            <span>Mirror Webcam Feed</span>
            <input
              type="checkbox"
              checked={drawingSettings.mirrorWebcam}
              onChange={(e) => onDrawingSettingsChange({ mirrorWebcam: e.target.checked })}
              className="rounded accent-cyan-400"
            />
          </label>

          <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
            <span>Show Canvas Grid</span>
            <input
              type="checkbox"
              checked={drawingSettings.showGrid}
              onChange={(e) => onDrawingSettingsChange({ showGrid: e.target.checked })}
              className="rounded accent-cyan-400"
            />
          </label>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Gesture Sensitivity</span>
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
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Cursor Smoothing</span>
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
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-display font-semibold text-base text-slate-100">
            2D-to-3D Contour Pipeline
          </h2>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Simplify Tolerance (RDP)</span>
              <span className="font-mono text-cyan-300">{threeDSettings.simplifyTolerance}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.1}
              value={threeDSettings.simplifyTolerance}
              onChange={(e) =>
                onThreeDSettingsChange({ simplifyTolerance: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Curve Smoothing Passes</span>
              <span className="font-mono text-cyan-300">{threeDSettings.smoothIterations}</span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={1}
              value={threeDSettings.smoothIterations}
              onChange={(e) =>
                onThreeDSettingsChange({ smoothIterations: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300">Noise Filter (Min Area px)</span>
              <span className="font-mono text-cyan-300">{threeDSettings.minRegionArea}</span>
            </div>
            <input
              type="range"
              min={15}
              max={200}
              step={5}
              value={threeDSettings.minRegionArea}
              onChange={(e) =>
                onThreeDSettingsChange({ minRegionArea: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
