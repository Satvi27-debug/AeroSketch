import React from 'react';
import {
  Axis3d,
  Download,
  Focus,
  Grid3X3,
  Layers,
  RotateCcw,
  Save,
  Sun,
} from 'lucide-react';
import { MaterialPreset, ThreeDSettings, ThreeDStyle } from '../types';

interface ObjectControlsProps {
  settings: ThreeDSettings;
  onChange: (patch: Partial<ThreeDSettings>) => void;
  onResetCamera: () => void;
  onCenterObject: () => void;
  onExportGLB: () => void;
  onExportGLTF: () => void;
  onSaveProject: () => void;
  isExporting: boolean;
  contourCount: number;
}

const STYLES: { id: ThreeDStyle; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'neon', label: 'Neon' },
  { id: 'wireframe', label: 'Wireframe' },
  { id: 'layered', label: 'Layered' },
  { id: 'relief', label: 'Relief' },
];

const MATERIALS: { id: MaterialPreset; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'metallic', label: 'Metallic' },
  { id: 'glass', label: 'Glass' },
  { id: 'matte', label: 'Matte' },
  { id: 'neon', label: 'Emissive' },
];

export const ObjectControls: React.FC<ObjectControlsProps> = ({
  settings,
  onChange,
  onResetCamera,
  onCenterObject,
  onExportGLB,
  onExportGLTF,
  onSaveProject,
  isExporting,
  contourCount,
}) => {
  return (
    <aside className="glass-panel rounded-2xl p-4 flex flex-col gap-4 w-full lg:w-[330px] shrink-0 max-h-[calc(100vh-120px)] overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-semibold text-sm text-slate-100">3D Object Studio</h2>
          <p className="text-[11px] text-slate-400">
            Geometry extrusion • {contourCount} {contourCount === 1 ? 'contour' : 'contours'}
          </p>
        </div>
      </div>

      {/* Viewport Quick Controls */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={onResetCamera}
          className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs bg-slate-900/70 border border-slate-800 text-slate-300 hover:bg-slate-800 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Camera
        </button>
        <button
          onClick={onCenterObject}
          className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs bg-slate-900/70 border border-slate-800 text-slate-300 hover:bg-slate-800 transition-colors"
        >
          <Focus className="w-3.5 h-3.5" />
          Center Object
        </button>
        <button
          onClick={() => onChange({ showGrid: !settings.showGrid })}
          className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs border transition-colors ${
            settings.showGrid
              ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200'
              : 'bg-slate-900/70 border-slate-800 text-slate-400'
          }`}
        >
          <Grid3X3 className="w-3.5 h-3.5" />
          Grid
        </button>
        <button
          onClick={() => onChange({ showAxes: !settings.showAxes })}
          className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs border transition-colors ${
            settings.showAxes
              ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200'
              : 'bg-slate-900/70 border-slate-800 text-slate-400'
          }`}
        >
          <Axis3d className="w-3.5 h-3.5" />
          Axes
        </button>
      </div>

      {/* 3D Styles */}
      <div className="space-y-1.5">
        <label className="text-[11px] uppercase tracking-wider text-slate-400 font-medium flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          3D Style
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {STYLES.map((s) => (
            <button
              key={s.id}
              onClick={() => onChange({ style: s.id })}
              className={`px-2 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                settings.style === s.id
                  ? 'bg-gradient-to-r from-cyan-500/25 to-violet-500/25 border-cyan-400/40 text-cyan-200'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Extrusion & Bevel */}
      <div className="glass-panel-subtle rounded-xl p-3 space-y-3">
        <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium block">
          Extrusion & Bevel
        </span>

        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300">Extrusion Depth</span>
            <span className="font-mono text-cyan-300">{settings.extrusionDepth}</span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            value={settings.extrusionDepth}
            onChange={(e) => onChange({ extrusionDepth: Number(e.target.value) })}
            className="w-full"
          />
        </div>

        <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
          <span>Enable Bevel</span>
          <input
            type="checkbox"
            checked={settings.bevelEnabled}
            onChange={(e) => onChange({ bevelEnabled: e.target.checked })}
            className="rounded accent-cyan-400"
          />
        </label>

        {settings.bevelEnabled && (
          <>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Bevel Thickness</span>
                <span className="font-mono text-cyan-300">{settings.bevelThickness}</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={settings.bevelThickness}
                onChange={(e) => onChange({ bevelThickness: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Bevel Size</span>
                <span className="font-mono text-cyan-300">{settings.bevelSize}</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={settings.bevelSize}
                onChange={(e) => onChange({ bevelSize: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </>
        )}
      </div>

      {/* Material & Surface */}
      <div className="glass-panel-subtle rounded-xl p-3 space-y-3">
        <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium block">
          Material & Color
        </span>

        <div className="grid grid-cols-3 gap-1.5">
          {MATERIALS.map((m) => (
            <button
              key={m.id}
              onClick={() => onChange({ materialPreset: m.id })}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border transition-all ${
                settings.materialPreset === m.id
                  ? 'bg-blue-500/25 border-blue-400/40 text-blue-200'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
          <span>Use Drawing Colors</span>
          <input
            type="checkbox"
            checked={settings.useOriginalColors}
            onChange={(e) => onChange({ useOriginalColors: e.target.checked })}
            className="rounded accent-cyan-400"
          />
        </label>

        {!settings.useOriginalColors && (
          <label className="flex items-center justify-between text-xs text-slate-300">
            <span>Object Color</span>
            <input
              type="color"
              value={settings.color}
              onChange={(e) => onChange({ color: e.target.value })}
              className="w-8 h-6 rounded bg-transparent cursor-pointer"
            />
          </label>
        )}

        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Roughness</span>
            <span className="font-mono text-cyan-300">{settings.roughness.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={settings.roughness}
            onChange={(e) => onChange({ roughness: Number(e.target.value) })}
            className="w-full"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Metalness</span>
            <span className="font-mono text-cyan-300">{settings.metalness.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={settings.metalness}
            onChange={(e) => onChange({ metalness: Number(e.target.value) })}
            className="w-full"
          />
        </div>
      </div>

      {/* Lighting & Environment */}
      <div className="glass-panel-subtle rounded-xl p-3 space-y-2.5">
        <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium flex items-center gap-1.5">
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          Lighting & Stage
        </span>
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Light Intensity</span>
            <span className="font-mono text-cyan-300">{settings.lightingIntensity.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={0.3}
            max={2.8}
            step={0.1}
            value={settings.lightingIntensity}
            onChange={(e) => onChange({ lightingIntensity: Number(e.target.value) })}
            className="w-full"
          />
        </div>
        <label className="flex items-center justify-between text-xs text-slate-300">
          <span>Viewport Background</span>
          <input
            type="color"
            value={settings.backgroundColor}
            onChange={(e) => onChange({ backgroundColor: e.target.value })}
            className="w-8 h-6 rounded bg-transparent cursor-pointer"
          />
        </label>
      </div>

      {/* Export & Save */}
      <div className="space-y-2 pt-1">
        <button
          onClick={onSaveProject}
          disabled={contourCount === 0}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white shadow-lg shadow-violet-500/20 disabled:opacity-40 transition-all"
        >
          <Save className="w-4 h-4" />
          Save 3D Creation
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onExportGLB}
            disabled={isExporting || contourCount === 0}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white disabled:opacity-40 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Export GLB
          </button>
          <button
            onClick={onExportGLTF}
            disabled={isExporting || contourCount === 0}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 disabled:opacity-40 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export GLTF
          </button>
        </div>
      </div>
    </aside>
  );
};
