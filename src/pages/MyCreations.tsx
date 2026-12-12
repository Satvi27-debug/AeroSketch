import React from 'react';
import { Plus } from 'lucide-react';
import { Gallery } from '../components/Gallery';
import { AppPage, SavedCreation } from '../types';

interface MyCreationsProps {
  creations: SavedCreation[];
  onOpen: (creation: SavedCreation) => void;
  onRename: (id: string, newName: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigate: (page: AppPage) => void;
}

export const MyCreations: React.FC<MyCreationsProps> = ({
  creations,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
  onNavigate,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">My Creations</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Saved locally in your browser via IndexedDB.
          </p>
        </div>
        <button
          onClick={() => onNavigate('workspace')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-md shadow-cyan-500/20"
        >
          <Plus className="w-4 h-4" />
          New Sketch
        </button>
      </div>

      <Gallery
        creations={creations}
        onOpen={onOpen}
        onRename={onRename}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
      />
    </div>
  );
};
