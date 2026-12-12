import React, { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { useCamera } from './hooks/useCamera';
import { useHandTracking } from './hooks/useHandTracking';
import { HelpPage } from './pages/HelpPage';
import { Home } from './pages/Home';
import { MyCreations } from './pages/MyCreations';
import { SettingsPage } from './pages/SettingsPage';
import { ThreeDStudio } from './pages/ThreeDStudio';
import { Workspace } from './pages/Workspace';
import { extractContoursFromCanvas } from './services/contourProcessor';
import { storageService } from './services/storageService';
import {
  AppPage,
  DEFAULT_3D_SETTINGS,
  DEFAULT_DRAWING_SETTINGS,
  DrawingSettings,
  ExtractedContour,
  SavedCreation,
  ThreeDSettings,
} from './types';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [drawingSettings, setDrawingSettings] = useState<DrawingSettings>(DEFAULT_DRAWING_SETTINGS);
  const [threeDSettings, setThreeDSettings] = useState<ThreeDSettings>(DEFAULT_3D_SETTINGS);

  const [contours, setContours] = useState<ExtractedContour[]>([]);
  const [lastDrawingDataUrl, setLastDrawingDataUrl] = useState<string>('');
  const [pendingDrawingDataUrl, setPendingDrawingDataUrl] = useState<string | null>(null);
  const [creations, setCreations] = useState<SavedCreation[]>([]);

  const camera = useCamera();
  const { status: trackingStatus, liveFrameRef } = useHandTracking({
    videoRef: camera.videoRef,
    isCameraActive: camera.isActive,
    settings: drawingSettings,
  });

  const refreshCreations = useCallback(async () => {
    const list = await storageService.listCreations();
    setCreations(list);
  }, []);

  useEffect(() => {
    refreshCreations();
  }, [refreshCreations]);

  const handleDrawingSettingsChange = useCallback((patch: Partial<DrawingSettings>) => {
    setDrawingSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleThreeDSettingsChange = useCallback((patch: Partial<ThreeDSettings>) => {
    setThreeDSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleConvertTo3D = useCallback(
    (extracted: ExtractedContour[], drawingDataUrl: string) => {
      setContours(extracted);
      setLastDrawingDataUrl(drawingDataUrl);
      setCurrentPage('studio3d');
    },
    []
  );

  const handleSave2D = useCallback(
    async (name: string, drawingDataUrl: string) => {
      const now = new Date().toISOString();
      const creation: SavedCreation = {
        id: `creation-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        type: '2D',
        createdAt: now,
        updatedAt: now,
        thumbnailDataUrl: drawingDataUrl,
        drawingDataUrl,
      };
      await storageService.saveCreation(creation);
      await refreshCreations();
    },
    [refreshCreations]
  );

  const handleSave3D = useCallback(
    async (name: string, thumbnailDataUrl: string) => {
      const now = new Date().toISOString();
      const creation: SavedCreation = {
        id: `creation-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        type: '3D',
        createdAt: now,
        updatedAt: now,
        thumbnailDataUrl: thumbnailDataUrl || lastDrawingDataUrl,
        drawingDataUrl: lastDrawingDataUrl,
        threeDSettings,
        contourCount: contours.length,
      };
      await storageService.saveCreation(creation);
      await refreshCreations();
    },
    [contours.length, lastDrawingDataUrl, refreshCreations, threeDSettings]
  );

  const handleOpenCreation = useCallback(async (creation: SavedCreation) => {
    if (creation.type === '3D' && creation.drawingDataUrl) {
      if (creation.threeDSettings) {
        setThreeDSettings(creation.threeDSettings);
      }
      // Re-extract contours from saved 2D drawing data
      const img = new Image();
      img.onload = () => {
        const off = document.createElement('canvas');
        off.width = img.width || 960;
        off.height = img.height || 640;
        const ctx = off.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const s = creation.threeDSettings ?? DEFAULT_3D_SETTINGS;
          const extracted = extractContoursFromCanvas(off, {
            minRegionArea: s.minRegionArea,
            simplifyTolerance: s.simplifyTolerance,
            smoothIterations: s.smoothIterations,
          });
          setContours(extracted);
          setLastDrawingDataUrl(creation.drawingDataUrl);
          setCurrentPage('studio3d');
        }
      };
      img.src = creation.drawingDataUrl;
    } else {
      setPendingDrawingDataUrl(creation.drawingDataUrl);
      setCurrentPage('workspace');
    }
  }, []);

  const handleRenameCreation = useCallback(
    async (id: string, newName: string) => {
      await storageService.renameCreation(id, newName);
      await refreshCreations();
    },
    [refreshCreations]
  );

  const handleDuplicateCreation = useCallback(
    async (id: string) => {
      await storageService.duplicateCreation(id);
      await refreshCreations();
    },
    [refreshCreations]
  );

  const handleDeleteCreation = useCallback(
    async (id: string) => {
      await storageService.deleteCreation(id);
      await refreshCreations();
    },
    [refreshCreations]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        isCameraActive={camera.isActive}
        has3DModel={contours.length > 0}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <Home onNavigate={setCurrentPage} creationCount={creations.length} />
        )}

        {currentPage === 'workspace' && (
          <Workspace
            drawingSettings={drawingSettings}
            onDrawingSettingsChange={handleDrawingSettingsChange}
            threeDSettings={threeDSettings}
            onThreeDSettingsChange={handleThreeDSettingsChange}
            camera={camera}
            trackingStatus={trackingStatus}
            liveFrameRef={liveFrameRef}
            pendingDataUrl={pendingDrawingDataUrl}
            onConsumedPendingDataUrl={() => setPendingDrawingDataUrl(null)}
            onConvertTo3D={handleConvertTo3D}
            onSave2D={handleSave2D}
          />
        )}

        {currentPage === 'studio3d' && (
          <ThreeDStudio
            contours={contours}
            settings={threeDSettings}
            onSettingsChange={handleThreeDSettingsChange}
            onBackToWorkspace={() => setCurrentPage('workspace')}
            onSave3D={handleSave3D}
          />
        )}

        {currentPage === 'creations' && (
          <MyCreations
            creations={creations}
            onOpen={handleOpenCreation}
            onRename={handleRenameCreation}
            onDuplicate={handleDuplicateCreation}
            onDelete={handleDeleteCreation}
            onNavigate={setCurrentPage}
          />
        )}

        {currentPage === 'settings' && (
          <SettingsPage
            drawingSettings={drawingSettings}
            onDrawingSettingsChange={handleDrawingSettingsChange}
            threeDSettings={threeDSettings}
            onThreeDSettingsChange={handleThreeDSettingsChange}
          />
        )}

        {currentPage === 'help' && <HelpPage />}
      </main>
    </div>
  );
};

export default App;
