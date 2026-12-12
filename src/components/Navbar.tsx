import React from 'react';
import {
  Box,
  Compass,
  FolderOpen,
  HelpCircle,
  Home,
  PencilRuler,
  Settings,
  Video,
} from 'lucide-react';
import { AppPage } from '../types';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  isCameraActive: boolean;
  has3DModel: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  isCameraActive,
  has3DModel,
}) => {
  const navItems: { id: AppPage; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'workspace', label: 'Workspace', icon: <PencilRuler className="w-4 h-4" /> },
    {
      id: 'studio3d',
      label: '3D Studio',
      icon: <Box className="w-4 h-4" />,
      badge: has3DModel ? 'Ready' : undefined,
    },
    { id: 'creations', label: 'My Creations', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'help', label: 'Help', icon: <HelpCircle className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 glass-panel border-b border-slate-800/80 px-3 sm:px-6 py-2.5">
      <div className="max-w-[1680px] mx-auto flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 group text-left focus:outline-none"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-600 p-[1px] shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-400/40 transition-shadow">
            <div className="w-full h-full rounded-[11px] bg-[#080d1a] flex items-center justify-center">
              <Compass className="w-5 h-5 text-cyan-300 group-hover:rotate-12 transition-transform" />
            </div>
          </div>
          <div>
            <span className="font-display font-bold text-base sm:text-lg tracking-tight bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
              AeroSketch 3D
            </span>
            <span className="hidden md:block text-[10px] uppercase tracking-widest text-slate-400">
              Air-to-3D Studio
            </span>
          </div>
        </button>

        {/* Navigation Links */}
        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-all ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 text-cyan-200 border border-cyan-400/35 shadow-sm shadow-cyan-500/15'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
                {item.badge && (
                  <span className="hidden lg:inline-block px-1.5 py-0.2 text-[10px] rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Live Camera Status Indicator */}
        <div className="hidden sm:flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              isCameraActive
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-slate-800/70 text-slate-400 border-slate-700/60'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>{isCameraActive ? 'Camera On' : 'Camera Off'}</span>
            {isCameraActive && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
