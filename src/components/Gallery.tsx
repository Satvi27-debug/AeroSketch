import React, { useState } from 'react';
import {
  Box,
  Check,
  Copy,
  Download,
  Edit3,
  FolderOpen,
  Paintbrush,
  Trash2,
  X,
} from 'lucide-react';
import { SavedCreation } from '../types';
import { downloadDataUrl, sanitizeFilename } from '../services/modelExporter';

interface GalleryProps {
  creations: SavedCreation[];
  onOpen: (creation: SavedCreation) => void;
  onRename: (id: string, newName: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export const Gallery: React.FC<GalleryProps> = ({
  creations,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | '2D' | '3D'>('ALL');

  const filtered = creations.filter((c) => (filter === 'ALL' ? true : c.type === filter));

  const startEdit = (c: SavedCreation) => {
    setEditingId(c.id);
    setDraftName(c.name);
  };

  const commitEdit = (id: string) => {
    if (draftName.trim()) {
      onRename(id, draftName.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-900/70 p-1 rounded-xl border border-slate-800">
          {(['ALL', '2D', '3D'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === tab
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {tab === 'ALL' ? `All (${creations.length})` : tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center">
          <FolderOpen className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-200">
            No saved creations yet
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            Draw something in the Workspace and save your 2D sketch or convert it to 3D and save
            the model to see it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="glass-panel rounded-2xl overflow-hidden flex flex-col group border border-slate-800/80 hover:border-cyan-500/35 transition-all"
            >
              {/* Thumbnail */}
              <div className="relative aspect-[3/2] bg-[#070b16] overflow-hidden border-b border-slate-800/80">
                <img
                  src={item.thumbnailDataUrl || item.drawingDataUrl}
                  alt={item.name}
                  className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                />
                <span
                  className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border backdrop-blur-md ${
                    item.type === '3D'
                      ? 'bg-violet-500/25 text-violet-200 border-violet-400/40'
                      : 'bg-cyan-500/25 text-cyan-200 border-cyan-400/40'
                  }`}
                >
                  {item.type === '3D' ? (
                    <Box className="w-3 h-3" />
                  ) : (
                    <Paintbrush className="w-3 h-3" />
                  )}
                  {item.type}
                </span>
              </div>

              {/* Info & Actions */}
              <div className="p-3.5 flex flex-col gap-3 flex-1">
                <div>
                  {editingId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(item.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        className="flex-1 bg-slate-900 border border-cyan-500/50 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none"
                      />
                      <button
                        onClick={() => commitEdit(item.id)}
                        className="p-1 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1 rounded bg-slate-800 text-slate-400 hover:text-slate-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <h3 className="font-display font-semibold text-sm text-slate-100 truncate">
                      {item.name}
                    </h3>
                  )}
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(item.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                {confirmDeleteId === item.id ? (
                  <div className="mt-auto rounded-xl bg-rose-500/10 border border-rose-500/30 p-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-rose-200">Delete permanently?</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          onDelete(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-medium"
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-auto flex items-center gap-1.5">
                    <button
                      onClick={() => onOpen(item)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 border border-cyan-500/30 text-cyan-200 text-xs font-medium transition-colors"
                    >
                      Open
                    </button>
                    <button
                      onClick={() => startEdit(item)}
                      title="Rename"
                      className="p-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-400 hover:text-slate-100"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDuplicate(item.id)}
                      title="Duplicate"
                      className="p-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-400 hover:text-slate-100"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        downloadDataUrl(
                          item.thumbnailDataUrl || item.drawingDataUrl,
                          `${sanitizeFilename(item.name)}.png`
                        )
                      }
                      title="Export PNG"
                      className="p-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-400 hover:text-cyan-300"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(item.id)}
                      title="Delete"
                      className="p-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
