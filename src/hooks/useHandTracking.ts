import { useEffect, useRef, useState } from 'react';
import { handTrackingService } from '../services/handTracking';
import { GestureRecognizer } from '../services/gestureRecognition';
import { DrawingSettings, GestureType, HandTrackingState, NormalizedLandmark } from '../types';

export interface LiveTrackingFrame {
  isHandDetected: boolean;
  gesture: GestureType;
  cursor: { x: number; y: number } | null;
  landmarks: NormalizedLandmark[] | null;
  fistHoldProgress: number;
  zoomDelta: number;
}

interface UseHandTrackingOptions {
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  isCameraActive: boolean;
  settings: DrawingSettings;
  onFrame?: (frame: LiveTrackingFrame) => void;
}

export function useHandTracking({
  videoRef,
  isCameraActive,
  settings,
  onFrame,
}: UseHandTrackingOptions): {
  status: HandTrackingState;
  liveFrameRef: React.MutableRefObject<LiveTrackingFrame>;
} {
  const recognizerRef = useRef(new GestureRecognizer());
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  const liveFrameRef = useRef<LiveTrackingFrame>({
    isHandDetected: false,
    gesture: 'NONE',
    cursor: null,
    landmarks: null,
    fistHoldProgress: 0,
    zoomDelta: 0,
  });

  const [status, setStatus] = useState<HandTrackingState>({
    isReady: false,
    isLoading: false,
    isHandDetected: false,
    gesture: 'NONE',
    gestureConfidence: 0,
    cursor: null,
    rawCursor: null,
    fistHoldProgress: 0,
    zoomDelta: 0,
    error: null,
  });

  useEffect(() => {
    if (!isCameraActive) {
      recognizerRef.current.reset();
      liveFrameRef.current = {
        isHandDetected: false,
        gesture: 'NONE',
        cursor: null,
        landmarks: null,
        fistHoldProgress: 0,
        zoomDelta: 0,
      };
      setStatus((prev) => ({
        ...prev,
        isHandDetected: false,
        gesture: 'NONE',
        cursor: null,
        fistHoldProgress: 0,
        zoomDelta: 0,
      }));
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastUiSync = 0;

    const run = async () => {
      setStatus((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        await handTrackingService.initialize();
        if (cancelled) return;
        setStatus((prev) => ({ ...prev, isReady: true, isLoading: false }));
      } catch (err) {
        if (cancelled) return;
        setStatus((prev) => ({
          ...prev,
          isReady: false,
          isLoading: false,
          error:
            err instanceof Error
              ? `Hand tracking model failed to load: ${err.message}`
              : 'Hand tracking model failed to load.',
        }));
        return;
      }

      const loop = () => {
        if (cancelled) return;
        const video = videoRef.current;
        const now = performance.now();

        if (video && video.readyState >= 2) {
          const result = handTrackingService.detectForVideo(video, now);
          const landmarks = result?.landmarks?.[0] ?? null;

          if (landmarks && landmarks.length >= 21) {
            const recognized = recognizerRef.current.processLandmarks(landmarks, {
              mirrorWebcam: settingsRef.current.mirrorWebcam,
              sensitivity: settingsRef.current.gestureSensitivity,
              smoothingFactor: settingsRef.current.smoothingFactor,
              nowMs: now,
            });

            const frame: LiveTrackingFrame = {
              isHandDetected: true,
              gesture: recognized.gesture,
              cursor: recognized.smoothedCursor,
              landmarks,
              fistHoldProgress: recognized.fistHoldProgress,
              zoomDelta: recognized.zoomDelta,
            };
            liveFrameRef.current = frame;
            onFrameRef.current?.(frame);

            // Throttle React UI state updates to ~12 Hz to avoid re-render overhead
            if (now - lastUiSync > 80) {
              lastUiSync = now;
              setStatus((prev) => ({
                ...prev,
                isHandDetected: true,
                gesture: recognized.gesture,
                gestureConfidence: recognized.confidence,
                cursor: recognized.smoothedCursor,
                rawCursor: recognized.rawCursor,
                fistHoldProgress: recognized.fistHoldProgress,
                zoomDelta: recognized.zoomDelta,
              }));
            }
          } else {
            recognizerRef.current.reset();
            const emptyFrame: LiveTrackingFrame = {
              isHandDetected: false,
              gesture: 'NONE',
              cursor: null,
              landmarks: null,
              fistHoldProgress: 0,
              zoomDelta: 0,
            };
            liveFrameRef.current = emptyFrame;
            onFrameRef.current?.(emptyFrame);

            if (now - lastUiSync > 120) {
              lastUiSync = now;
              setStatus((prev) => ({
                ...prev,
                isHandDetected: false,
                gesture: 'NONE',
                gestureConfidence: 0,
                cursor: null,
                rawCursor: null,
                fistHoldProgress: 0,
                zoomDelta: 0,
              }));
            }
          }
        }

        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
    };

    run();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isCameraActive, videoRef]);

  return { status, liveFrameRef };
}
