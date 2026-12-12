import { GestureType, NormalizedLandmark, Point2D } from '../types';

/**
 * MediaPipe Hand Landmark Indices:
 * 0: WRIST
 * 1-4: THUMB (CMC, MCP, IP, TIP)
 * 5-8: INDEX (MCP, PIP, DIP, TIP)
 * 9-12: MIDDLE (MCP, PIP, DIP, TIP)
 * 13-16: RING (MCP, PIP, DIP, TIP)
 * 17-20: PINKY (MCP, PIP, DIP, TIP)
 */

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/**
 * Determines whether a non-thumb finger is extended using both:
 * 1. Distance from wrist (tip must be significantly farther from wrist than PIP joint)
 * 2. Bone alignment angle / extension ratio relative to palm scale
 * This is invariant to hand distance from camera and moderate hand rotation.
 */
function isFingerExtended(
  landmarks: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  dipIdx: number,
  tipIdx: number,
  palmSize: number,
  sensitivity: number
): boolean {
  const wrist = landmarks[0];
  const mcp = landmarks[mcpIdx];
  const pip = landmarks[pipIdx];
  const dip = landmarks[dipIdx];
  const tip = landmarks[tipIdx];

  const wristToTip = dist2D(wrist, tip);
  const wristToPip = dist2D(wrist, pip);
  const wristToMcp = dist2D(wrist, mcp);

  // Threshold scales with sensitivity: higher sensitivity = easier to trigger extension
  const margin = (1.15 - sensitivity * 0.25) * palmSize * 0.15;
  const tipBeyondPip = wristToTip > wristToPip + margin;
  const tipBeyondMcp = wristToTip > wristToMcp + palmSize * 0.25;

  // Check straightness via dot product of (pip - mcp) and (tip - dip)
  const v1x = pip.x - mcp.x;
  const v1y = pip.y - mcp.y;
  const v2x = tip.x - dip.x;
  const v2y = tip.y - dip.y;
  const len1 = Math.hypot(v1x, v1y) || 1e-6;
  const len2 = Math.hypot(v2x, v2y) || 1e-6;
  const cosAngle = (v1x * v2x + v1y * v2y) / (len1 * len2);

  return tipBeyondPip && tipBeyondMcp && cosAngle > 0.35;
}

/**
 * Checks if thumb is extended away from palm center (index MCP / pinky MCP).
 */
function isThumbExtended(
  landmarks: NormalizedLandmark[],
  palmSize: number,
  sensitivity: number
): boolean {
  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const indexMcp = landmarks[5];
  const pinkyMcp = landmarks[17];

  const tipToIndexMcp = dist2D(thumbTip, indexMcp);
  const ipToIndexMcp = dist2D(thumbIp, indexMcp);
  const tipToPinkyMcp = dist2D(thumbTip, pinkyMcp);

  const threshold = palmSize * (0.58 - sensitivity * 0.14);
  return tipToIndexMcp > threshold && tipToPinkyMcp > palmSize * 0.65 && tipToIndexMcp > ipToIndexMcp * 0.95;
}

export interface GestureRecognitionResult {
  gesture: GestureType;
  confidence: number;
  rawCursor: Point2D;
  smoothedCursor: Point2D;
  fistHoldProgress: number;
  zoomDelta: number;
}

/**
 * Stateful gesture recognizer with adaptive cursor smoothing,
 * temporal hysteresis (debounce) to avoid accidental strokes,
 * and deliberate fist hold tracking.
 */
export class GestureRecognizer {
  private smoothedCursor: Point2D | null = null;
  private candidateGesture: GestureType = 'NONE';
  private candidateFrames = 0;
  private activeGesture: GestureType = 'NONE';
  private fistStartTime: number | null = null;
  private lastZoomY: number | null = null;

  public reset(): void {
    this.smoothedCursor = null;
    this.candidateGesture = 'NONE';
    this.candidateFrames = 0;
    this.activeGesture = 'NONE';
    this.fistStartTime = null;
    this.lastZoomY = null;
  }

  public processLandmarks(
    landmarks: NormalizedLandmark[],
    options: {
      mirrorWebcam: boolean;
      sensitivity: number;
      smoothingFactor: number;
      nowMs?: number;
    }
  ): GestureRecognitionResult {
    const now = options.nowMs ?? performance.now();
    const sensitivity = Math.min(1, Math.max(0.1, options.sensitivity));
    const wrist = landmarks[0];
    const middleMcp = landmarks[9];
    const palmSize = Math.max(0.05, dist2D(wrist, middleMcp));

    const thumb = isThumbExtended(landmarks, palmSize, sensitivity);
    const index = isFingerExtended(landmarks, 5, 6, 7, 8, palmSize, sensitivity);
    const middle = isFingerExtended(landmarks, 9, 10, 11, 12, palmSize, sensitivity);
    const ring = isFingerExtended(landmarks, 13, 14, 15, 16, palmSize, sensitivity);
    const pinky = isFingerExtended(landmarks, 17, 18, 19, 20, palmSize, sensitivity);

    const extendedCount = [index, middle, ring, pinky].filter(Boolean).length;

    let detected: GestureType = 'PAUSE';
    let confidence = 0.75;
    // Default cursor landmark is index fingertip (8)
    let cursorLandmarkIdx = 8;

    if (extendedCount === 1 && !thumb) {
      // Any single non-thumb finger lifted -> Draw with that finger's tip
      detected = 'DRAW';
      confidence = 0.94;
      if (index) cursorLandmarkIdx = 8;
      else if (middle) cursorLandmarkIdx = 12;
      else if (ring) cursorLandmarkIdx = 16;
      else if (pinky) cursorLandmarkIdx = 20;
    } else if (thumb && extendedCount === 0) {
      // Thumb singly lifted -> Interact / Select options on left toolbar
      detected = 'INTERACT';
      confidence = 0.92;
      cursorLandmarkIdx = 4;
    } else if (extendedCount === 3) {
      // Three fingers raised -> Zoom control
      detected = 'ZOOM';
      confidence = 0.9;
      cursorLandmarkIdx = 8;
    } else if (extendedCount >= 4 || extendedCount === 2) {
      // Open palm or two fingers -> Pause drawing safely
      detected = 'PAUSE';
      confidence = 0.9;
      cursorLandmarkIdx = 8;
    } else if (extendedCount === 0 && !thumb) {
      // Closed fist -> Clear drawing (requires deliberate hold + confirmation)
      detected = 'CLEAR_FIST';
      confidence = 0.88;
      cursorLandmarkIdx = 9;
    } else {
      // Ambiguous transition state: default safely to PAUSE so no accidental strokes happen
      detected = 'PAUSE';
      confidence = 0.6;
    }

    // Temporal hysteresis: require 3 consecutive frames (or 2 for PAUSE safety) to switch
    const requiredFrames = detected === 'PAUSE' ? 2 : 3;
    if (detected === this.candidateGesture) {
      this.candidateFrames += 1;
    } else {
      this.candidateGesture = detected;
      this.candidateFrames = 1;
    }

    if (this.candidateFrames >= requiredFrames) {
      this.activeGesture = detected;
    }

    // Map active landmark 1:1 to normalized space [0..1]
    const activeLm = landmarks[cursorLandmarkIdx] ?? landmarks[8];
    const rawXNorm = options.mirrorWebcam ? 1 - activeLm.x : activeLm.x;
    const rawYNorm = activeLm.y;
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    const rawCursor: Point2D = {
      x: clamp01(rawXNorm),
      y: clamp01(rawYNorm),
    };

    // Adaptive Exponential Moving Average (EMA) smoothing:
    // Smooths jitter heavily when moving slowly, responds faster on quick strokes.
    if (!this.smoothedCursor) {
      this.smoothedCursor = { ...rawCursor };
    } else {
      const dist = Math.hypot(
        rawCursor.x - this.smoothedCursor.x,
        rawCursor.y - this.smoothedCursor.y
      );
      const baseAlpha = 1 - Math.min(0.92, Math.max(0.1, options.smoothingFactor));
      const adaptiveAlpha = Math.min(0.85, baseAlpha + dist * 2.2);
      this.smoothedCursor = {
        x: this.smoothedCursor.x + (rawCursor.x - this.smoothedCursor.x) * adaptiveAlpha,
        y: this.smoothedCursor.y + (rawCursor.y - this.smoothedCursor.y) * adaptiveAlpha,
      };
    }

    // Deliberate fist hold progress (1.2 seconds)
    let fistHoldProgress = 0;
    if (this.activeGesture === 'CLEAR_FIST') {
      if (this.fistStartTime === null) {
        this.fistStartTime = now;
      }
      fistHoldProgress = Math.min(1, (now - this.fistStartTime) / 1200);
    } else {
      this.fistStartTime = null;
    }

    // Zoom delta when ZOOM gesture is active
    let zoomDelta = 0;
    if (this.activeGesture === 'ZOOM') {
      if (this.lastZoomY !== null) {
        const dy = this.lastZoomY - rawCursor.y;
        if (Math.abs(dy) > 0.004) {
          zoomDelta = Math.max(-0.2, Math.min(0.2, dy * 3.5));
        }
      }
      this.lastZoomY = rawCursor.y;
    } else {
      this.lastZoomY = null;
    }

    return {
      gesture: this.activeGesture,
      confidence,
      rawCursor,
      smoothedCursor: { ...this.smoothedCursor },
      fistHoldProgress,
      zoomDelta,
    };
  }
}
