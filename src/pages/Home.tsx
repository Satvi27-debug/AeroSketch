import React from 'react';
import {
  ArrowRight,
  Box,
  Camera,
  Download,
  Hand,
  Layers,
  Paintbrush,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AppPage } from '../types';

interface HomeProps {
  onNavigate: (page: AppPage) => void;
  creationCount: number;
}

export const Home: React.FC<HomeProps> = ({ onNavigate, creationCount }) => {
  const features = [
    {
      icon: <Hand className="w-5 h-5 text-cyan-300" />,
      title: 'Real-Time Hand Tracking',
      desc: 'MediaPipe Tasks Vision tracks 21 hand landmarks locally in your browser with adaptive cursor smoothing.',
    },
    {
      icon: <Paintbrush className="w-5 h-5 text-blue-300" />,
      title: 'Expressive 2D Studio',
      desc: 'Draw with air gestures, mouse, or touch using smooth Bezier ink, spray, crayon, eraser, and full undo/redo.',
    },
    {
      icon: <Layers className="w-5 h-5 text-violet-300" />,
      title: 'Geometry-Based 2D-to-3D',
      desc: 'Extracts outer contours and enclosed holes from your canvas, simplifies & smooths them, and extrudes real 3D meshes.',
    },
    {
      icon: <Download className="w-5 h-5 text-emerald-300" />,
      title: 'GLB, GLTF & PNG Export',
      desc: 'Customize PBR materials, bevels, and lighting in Three.js, then download standard .glb, .gltf, or .png files.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14 space-y-12">
      {/* Hero Section */}
      <section className="glass-panel rounded-3xl p-6 sm:p-10 md:p-12 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-violet-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            Futuristic Digital Air-to-3D Studio
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            Draw in the air.{' '}
            <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
              Extrude into 3D.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            AeroSketch 3D turns your webcam into a gesture-controlled canvas. Sketch freely with
            your index finger — or use mouse and touch anytime — then convert your artwork into
            customizable, exportable 3D geometry right in your browser.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => onNavigate('workspace')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-500/25 transition-all"
            >
              <Camera className="w-4 h-4" />
              Launch Workspace
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('creations')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 transition-colors"
            >
              <Box className="w-4 h-4 text-violet-300" />
              My Creations ({creationCount})
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 pt-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              100% client-side. Webcam frames are processed locally and never leave your device.
            </span>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {features.map((f) => (
          <div
            key={f.title}
            className="glass-panel-subtle rounded-2xl p-5 space-y-2.5 border border-slate-800/80 hover:border-cyan-500/30 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-center">
              {f.icon}
            </div>
            <h3 className="font-display font-semibold text-sm text-slate-100">{f.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
};
