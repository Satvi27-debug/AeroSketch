import React from 'react';
import { Box, Hand, HelpCircle, MousePointer, ShieldCheck } from 'lucide-react';

export const HelpPage: React.FC = () => {
  const gestures = [
    { gesture: '☝️ Index Finger Raised', action: 'Draw on the canvas in real time' },
    { gesture: '✌️ Index + Middle Fingers Raised', action: 'Lift pen / stop drawing' },
    { gesture: '🖐️ Open Palm', action: 'Pause drawing safely' },
    { gesture: '🤟 Three Fingers Raised', action: 'Zoom canvas in or out by moving hand up/down' },
    {
      gesture: '✊ Closed Fist (Hold 1.2s)',
      action: 'Opens Clear Canvas confirmation prompt',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
          <HelpCircle className="w-6 h-6 text-cyan-400" />
          AeroSketch 3D Guide
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Learn how to draw with air gestures, convert 2D sketches into 3D geometry, and export models.
        </p>
      </div>

      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-semibold text-base text-slate-100 flex items-center gap-2">
          <Hand className="w-4 h-4 text-cyan-400" />
          Hand Gesture Controls
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {gestures.map((g) => (
            <div
              key={g.gesture}
              className="glass-panel-subtle rounded-xl p-3.5 border border-slate-800/80"
            >
              <div className="text-sm font-semibold text-cyan-200">{g.gesture}</div>
              <div className="text-xs text-slate-400 mt-1">{g.action}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <h3 className="font-display font-semibold text-sm text-slate-100 flex items-center gap-2">
            <MousePointer className="w-4 h-4 text-blue-400" />
            Mouse & Touch Support
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            No webcam? No problem. Every drawing tool (Draw, Spray, Crayon, Eraser) works smoothly
            with mouse or touch input at any time.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <h3 className="font-display font-semibold text-sm text-slate-100 flex items-center gap-2">
            <Box className="w-4 h-4 text-violet-400" />
            How 2D-to-3D Extrusion Works
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            AeroSketch 3D uses geometry-based contour extraction: it isolates drawn regions, traces
            outer boundaries and enclosed holes, simplifies & smooths vertices, and extrudes them
            into Three.js meshes ready for GLB/GLTF export.
          </p>
        </div>
      </div>

      <div className="glass-panel-subtle rounded-xl p-4 flex items-center gap-3 text-xs text-slate-300">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
        <span>
          Privacy First: Your webcam stream is processed locally in your browser using MediaPipe
          WebAssembly/WebGL. No video frames are recorded or uploaded.
        </span>
      </div>
    </div>
  );
};
