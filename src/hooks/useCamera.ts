import { useCallback, useEffect, useRef, useState } from 'react';

export interface CameraDevice {
  deviceId: string;
  label: string;
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = all
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${idx + 1}`,
        }));
      setDevices(videoInputs);
      if (videoInputs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }
    } catch {
      // Ignore enumerate errors when permissions are not yet granted
    }
  }, [selectedDeviceId]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStream(null);
    setIsActive(false);
    setIsStarting(false);
  }, []);

  const startCamera = useCallback(
    async (deviceIdOverride?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Webcam API is not supported in this browser.');
        return;
      }

      stopCamera();
      setIsStarting(true);
      setError(null);

      const targetDeviceId = deviceIdOverride ?? selectedDeviceId;

      const tryGetStream = async (constraints: MediaStreamConstraints) => {
        return navigator.mediaDevices.getUserMedia(constraints);
      };

      try {
        let acquiredStream: MediaStream;
        const candidates: MediaStreamConstraints[] = [];

        if (targetDeviceId) {
          candidates.push({
            video: { deviceId: { ideal: targetDeviceId }, width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false,
          });
          candidates.push({
            video: { deviceId: { ideal: targetDeviceId } },
            audio: false,
          });
        } else {
          candidates.push({
            video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false,
          });
        }
        candidates.push({ video: true, audio: false });

        let lastErr: unknown = null;
        let acquired: MediaStream | null = null;
        for (const c of candidates) {
          try {
            acquired = await tryGetStream(c);
            break;
          } catch (e) {
            lastErr = e;
            const errName = e instanceof DOMException ? e.name : '';
            // If permission was explicitly denied, do not keep retrying
            if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
              throw e;
            }
          }
        }

        if (!acquired) {
          throw lastErr ?? new Error('Unable to access webcam');
        }
        acquiredStream = acquired;
        streamRef.current = acquiredStream;
        setStream(acquiredStream);

        if (videoRef.current) {
          videoRef.current.srcObject = acquiredStream;
          await videoRef.current.play().catch(() => {});
        }

        setIsActive(true);
        await refreshDevices();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('permission')) {
          setError('Camera permission denied. You can still draw using mouse or touch.');
        } else if (msg.toLowerCase().includes('notfound') || msg.toLowerCase().includes('device')) {
          setError('No webcam device found. Mouse and touch drawing remain available.');
        } else {
          setError(`Unable to start camera: ${msg}`);
        }
        setIsActive(false);
      } finally {
        setIsStarting(false);
      }
    },
    [refreshDevices, selectedDeviceId, stopCamera]
  );

  const switchCamera = useCallback(
    async (deviceId: string) => {
      setSelectedDeviceId(deviceId);
      if (isActive) {
        await startCamera(deviceId);
      }
    },
    [isActive, startCamera]
  );

  useEffect(() => {
    refreshDevices();
    return () => {
      stopCamera();
    };
  }, [refreshDevices, stopCamera]);

  return {
    videoRef,
    stream,
    isActive,
    isStarting,
    error,
    devices,
    selectedDeviceId,
    startCamera,
    stopCamera,
    switchCamera,
  };
}
