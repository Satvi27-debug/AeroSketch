import { describe, expect, it } from 'vitest';
import { GestureRecognizer } from '../../src/services/gestureRecognition';
import { NormalizedLandmark } from '../../src/types';

function makeHandLandmarks(extended: {
  thumb?: boolean;
  index?: boolean;
  middle?: boolean;
  ring?: boolean;
  pinky?: boolean;
}): NormalizedLandmark[] {
  // Base wrist at (0.5, 0.8), middle MCP at (0.5, 0.55) -> palmSize = 0.25
  const lm: NormalizedLandmark[] = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.6, z: 0 }));
  lm[0] = { x: 0.5, y: 0.85, z: 0 };

  // Thumb (1..4)
  lm[1] = { x: 0.44, y: 0.78, z: 0 };
  lm[2] = { x: 0.4, y: 0.72, z: 0 };
  lm[3] = { x: 0.37, y: 0.66, z: 0 };
  lm[4] = extended.thumb ? { x: 0.25, y: 0.58, z: 0 } : { x: 0.46, y: 0.66, z: 0 };

  const setFinger = (mcp: number, pip: number, dip: number, tip: number, x: number, isUp?: boolean) => {
    lm[mcp] = { x, y: 0.58, z: 0 };
    if (isUp) {
      lm[pip] = { x, y: 0.44, z: 0 };
      lm[dip] = { x, y: 0.33, z: 0 };
      lm[tip] = { x, y: 0.22, z: 0 };
    } else {
      lm[pip] = { x, y: 0.52, z: 0 };
      lm[dip] = { x, y: 0.6, z: 0 };
      lm[tip] = { x, y: 0.66, z: 0 };
    }
  };

  setFinger(5, 6, 7, 8, 0.42, extended.index);
  setFinger(9, 10, 11, 12, 0.5, extended.middle);
  setFinger(13, 14, 15, 16, 0.58, extended.ring);
  setFinger(17, 18, 19, 20, 0.65, extended.pinky);

  return lm;
}

describe('GestureRecognizer', () => {
  const opts = { mirrorWebcam: true, sensitivity: 0.65, smoothingFactor: 0.4 };

  it('detects DRAW when any single non-thumb finger is raised after hysteresis', () => {
    const recognizer = new GestureRecognizer();
    const pose = makeHandLandmarks({ middle: true });

    let result = recognizer.processLandmarks(pose, { ...opts, nowMs: 100 });
    result = recognizer.processLandmarks(pose, { ...opts, nowMs: 116 });
    result = recognizer.processLandmarks(pose, { ...opts, nowMs: 132 });

    expect(result.gesture).toBe('DRAW');
    expect(result.smoothedCursor.x).toBeGreaterThan(0);
    expect(result.smoothedCursor.y).toBeGreaterThan(0);
  });

  it('detects INTERACT when only thumb is singly lifted', () => {
    const recognizer = new GestureRecognizer();
    const pose = makeHandLandmarks({ thumb: true });

    let result = recognizer.processLandmarks(pose, { ...opts, nowMs: 100 });
    result = recognizer.processLandmarks(pose, { ...opts, nowMs: 116 });
    result = recognizer.processLandmarks(pose, { ...opts, nowMs: 132 });

    expect(result.gesture).toBe('INTERACT');
  });

  it('detects ZOOM when three fingers are raised', () => {
    const recognizer = new GestureRecognizer();
    const pose = makeHandLandmarks({ index: true, middle: true, ring: true });

    let result = recognizer.processLandmarks(pose, { ...opts, nowMs: 100 });
    result = recognizer.processLandmarks(pose, { ...opts, nowMs: 116 });
    result = recognizer.processLandmarks(pose, { ...opts, nowMs: 132 });

    expect(result.gesture).toBe('ZOOM');
  });

  it('detects PAUSE on open palm', () => {
    const recognizer = new GestureRecognizer();
    const pose = makeHandLandmarks({
      thumb: true,
      index: true,
      middle: true,
      ring: true,
      pinky: true,
    });

    recognizer.processLandmarks(pose, { ...opts, nowMs: 100 });
    const result = recognizer.processLandmarks(pose, { ...opts, nowMs: 116 });
    expect(result.gesture).toBe('PAUSE');
  });

  it('tracks deliberate fist hold progress for CLEAR_FIST', () => {
    const recognizer = new GestureRecognizer();
    const fist = makeHandLandmarks({});

    recognizer.processLandmarks(fist, { ...opts, nowMs: 0 });
    recognizer.processLandmarks(fist, { ...opts, nowMs: 20 });
    const start = recognizer.processLandmarks(fist, { ...opts, nowMs: 40 });
    expect(start.gesture).toBe('CLEAR_FIST');
    expect(start.fistHoldProgress).toBe(0);

    const mid = recognizer.processLandmarks(fist, { ...opts, nowMs: 640 });
    expect(mid.fistHoldProgress).toBeCloseTo(0.5, 1);

    const done = recognizer.processLandmarks(fist, { ...opts, nowMs: 1300 });
    expect(done.fistHoldProgress).toBe(1);
  });
});
