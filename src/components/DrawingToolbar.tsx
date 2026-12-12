import React from 'react';
import {
  Eraser,
  Grid3X3,
  Highlighter,
  Paintbrush,
  Redo2,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { BrushTool, DrawingSettings, PRESET_COLORS } from '../types';

interface DrawingToolbarProps {
  settings: DrawingSettings;
  onChange: (patch: Partial<DrawingSettings>) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onRequestClear: () => void;
}

const TOOLS: { id: BrushTool; label: string; icon: React.ReactNode }[] = [
  { id: 'draw', label: 'Draw', icon: <Paintbrush className="w-4 h-4" /> },
  { id: 'spray', label: 'Spray', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'crayon', label: 'Crayon', icon: <Highlighter className="w-4 h-4" /> },
  { id: 'eraser', label: 'Eraser', icon: <Eraser className="w-4 h-4" /> },
];

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  settings,
  onChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onRequestClear,
}) => {
  return (
    <aside
      aria-label="Drawing toolbar"
      className="glass-panel rounded-2xl p-3 flex flex-row lg:flex-col gap-3 items-center lg:items-stretch overflow-x-auto lg:overflow-visible"
    >
      {/* Tools */}
      <div className="flex lg:grid lg:grid-cols-2 gap-1.5 shrink-0">
        {TOOLS.map((tool) => {
          const active = settings.tool === tool.id;
          return (
            <button
              key={tool.id}
              data-gesture-clickable="true"
              onClick={() => onChange({ tool: tool.id })}
              title={tool.label}
              className={`flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                active
                  ? 'bg-gradient-to-br from-cyan-500/25 to-blue-600/25 text-cyan-200 border border-cyan-400/40 shadow-sm shadow-cyan-500/20'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 border border-slate-800'
              }`}
            >
              {tool.icon}
              <span className="text-[11px]">{tool.label}</span>
            </button>
          );
        })}
      </div>

      <div className="w-px h-8 lg:w-full lg:h-px bg-slate-800 shrink-0" />

      {/* Color Palette */}
      <div className="flex lg:flex-col gap-2 items-center lg:items-stretch shrink-0">
        <span className="hidden lg:block text-[11px] uppercase tracking-wider text-slate-400 font-medium">
          Colors
        </span>
        <div className="flex lg:grid lg:grid-cols-4 gap-1.5">
          {PRESET_COLORS.map((color) => {
            const active = settings.color.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={color}
                data-gesture-clickable="true"
                onClick={() => onChange({ color, tool: settings.tool === 'eraser' ? 'draw' : settings.tool })}
                aria-label={`Select color ${color}`}
                className={`w-6 h-6 rounded-full transition-transform ${
                  active ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0d1324]' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: color }}
              />
            );
          })}
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-900/60 border border-slate-800 rounded-lg px-2 py-1.5 hover:border-slate-700">
          <input
            type="color"
            value={settings.color}
            onChange={(e) =>
              onChange({
                color: e.target.value,
                tool: settings.tool === 'eraser' ? 'draw' : settings.tool,
              })
            }
            className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
          />
          <span className="hidden lg:inline font-mono text-[11px] uppercase">{settings.color}</span>
        </label>
      </div>

      <div className="w-px h-8 lg:w-full lg:h-px bg-slate-800 shrink-0" />

      {/* Brush Size */}
      <div
        data-gesture-slider="brushSize"
        className="flex lg:flex-col gap-1 min-w-[110px] lg:min-w-0 shrink-0 rounded-lg p-1"
      >
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Size</span>
          <span className="font-mono text-cyan-300">{settings.brushSize}px</span>
        </div>
        <input
          type="range"
          min={2}
          max={40}
          value={settings.brushSize}
          onChange={(e) => onChange({ brushSize: Number(e.target.value) })}
          className="w-full cursor-pointer pointer-events-auto"
        />
      </div>

      <div className="w-px h-8 lg:w-full lg:h-px bg-slate-800 shrink-0" />

      {/* History & Canvas Actions */}
      <div className="flex lg:grid lg:grid-cols-2 gap-1.5 shrink-0">
        <button
          data-gesture-clickable="true"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo"
          className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium bg-slate-900/60 border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
        >
          <Undo2 className="w-4 h-4" />
          <span className="hidden lg:inline">Undo</span>
        </button>
        <button
          data-gesture-clickable="true"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo"
          className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium bg-slate-900/60 border border-slate-800 text-slate-300 hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
        >
          <Redo2 className="w-4 h-4" />
          <span className="hidden lg:inline">Redo</span>
        </button>
        <button
          data-gesture-clickable="true"
          onClick={() => onChange({ showGrid: !settings.showGrid })}
          title="Toggle Grid"
          className={`flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
            settings.showGrid
              ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200'
              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Grid3X3 className="w-4 h-4" />
          <span className="hidden lg:inline">Grid</span>
        </button>
        <button
          data-gesture-clickable="true"
          onClick={onRequestClear}
          title="Clear Canvas"
          className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium bg-rose-500/10 border border-rose-500/25 text-rose-300 hover:bg-rose-500/20 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          <span className="hidden lg:inline">Clear</span>
        </button>
      </div>
    </aside>
  );
};
