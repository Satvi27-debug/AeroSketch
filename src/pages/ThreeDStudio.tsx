import React, { useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, X } from 'lucide-react';
import { ObjectControls } from '../components/ObjectControls';
import { ThreeDViewer, ThreeDViewerHandle } from '../components/ThreeDViewer';
import { exportModelAsGLB, exportModelAsGLTF } from '../services/modelExporter';
import { ExtractedContour, ThreeDSettings } from '../types';

interface ThreeDStudioProps {
  contours: ExtractedContour[];
  settings: ThreeDSettings;
  onSettingsChange: (patch: Partial<ThreeDSettings>) => void;
  onBackToWorkspace: () => void;
  onSave3D: (name: string, thumbnailDataUrl: string) => Promise<void>;
}

export const ThreeDStudio: React.FC<ThreeDStudioProps> = ({
  contours,
  settings,
  onSettingsChange,
  onBackToWorkspace,
  onSave3D,
}) => {
  const viewerRef = useRef<ThreeDViewerHandle | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [modelName, setModelName] = useState('AeroSketch 3D Model');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleExportGLB = async () => {
    const group = viewerRef.current?.getModelGroup();
    if (!group) return;
    setIsExporting(true);
    try {
      await exportModelAsGLB(group, modelName);
      notify('Exported GLB model successfully.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export GLB.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportGLTF = async () => {
    const group = viewerRef.current?.getModelGroup();
    if (!group) return;
    setIsExporting(true);
    try {
      await exportModelAsGLTF(group, modelName);
      notify('Exported GLTF model successfully.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export GLTF.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmSave = async () => {
    const thumb = viewerRef.current?.captureScreenshot() ?? '';
    await onSave3D(modelName.trim() || 'AeroSketch 3D Model', thumb);
    setShowSaveModal(false);
    notify('Saved 3D creation to My Creations.');
  };

  return (
    <div className="max-w-[1680px] mx-auto px-3 sm:px-6 py-4 flex flex-col gap-3 min-h-[calc(100vh-74px)]">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBackToWorkspace}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium glass-panel-subtle hover:bg-slate-800/80 text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-300" />
          Back to 2D Workspace
        </button>

        <div className="text-xs text-slate-400">
          Drag to rotate • Scroll to zoom • Right-drag to pan
        </div>
      </div>

      {toast && (
        <div className="glass-panel border border-cyan-500/40 rounded-xl px-4 py-2.5 text-xs text-cyan-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </span>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main 3D Viewport + Controls */}
      <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-[540px]">
        <div className="flex-1 flex flex-col glass-panel rounded-2xl p-2 sm:p-3 min-h-[460px]">
          <ThreeDViewer ref={viewerRef} contours={contours} settings={settings} />
        </div>

        <ObjectControls
          settings={settings}
          onChange={onSettingsChange}
          onResetCamera={() => viewerRef.current?.resetCamera()}
          onCenterObject={() => viewerRef.current?.centerObject()}
          onExportGLB={handleExportGLB}
          onExportGLTF={handleExportGLTF}
          onSaveProject={() => setShowSaveModal(true)}
          isExporting={isExporting}
          contourCount={contours.length}
        />
      </div>

      {/* Save 3D Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-2xl p-6 max-w-sm w-full space-y-4 border border-slate-700">
            <h3 className="font-display text-lg font-semibold text-white">Save 3D Creation</h3>
            <input
              type="text"
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              placeholder="Model name"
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
                onClick={handleConfirmSave}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-blue-600 text-white"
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
