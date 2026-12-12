import { describe, expect, it } from 'vitest';
import {
  extractContoursFromImageData,
  simplifyClosedContour,
  smoothClosedContour,
} from '../../src/services/contourProcessor';

function createBlankImageData(width: number, height: number): ImageData {
  return {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
    colorSpace: 'srgb',
  };
}

function fillRect(
  img: ImageData,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rgba: [number, number, number, number]
) {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = (y * img.width + x) * 4;
      img.data[idx] = rgba[0];
      img.data[idx + 1] = rgba[1];
      img.data[idx + 2] = rgba[2];
      img.data[idx + 3] = rgba[3];
    }
  }
}

describe('contourProcessor', () => {
  it('extracts outer contour and dominant color from a solid rectangle', () => {
    const img = createBlankImageData(64, 64);
    fillRect(img, 10, 10, 50, 50, [34, 211, 238, 255]); // #22d3ee

    const contours = extractContoursFromImageData(img, {
      minRegionArea: 25,
      simplifyTolerance: 1.0,
      smoothIterations: 1,
    });

    expect(contours.length).toBe(1);
    expect(contours[0].outer.length).toBeGreaterThanOrEqual(4);
    expect(contours[0].holes.length).toBe(0);
    expect(contours[0].color).toBe('#22d3ee');
    expect(contours[0].area).toBeGreaterThan(900);
  });

  it('detects enclosed holes inside a drawn frame', () => {
    const img = createBlankImageData(80, 80);
    fillRect(img, 10, 10, 70, 70, [139, 92, 246, 255]);
    // Punch an enclosed transparent hole in the middle
    fillRect(img, 28, 28, 52, 52, [0, 0, 0, 0]);

    const contours = extractContoursFromImageData(img, {
      minRegionArea: 30,
      simplifyTolerance: 1.2,
      smoothIterations: 1,
    });

    expect(contours.length).toBe(1);
    expect(contours[0].holes.length).toBe(1);
    expect(contours[0].holes[0].length).toBeGreaterThanOrEqual(4);
  });

  it('filters out tiny noise regions below minRegionArea', () => {
    const img = createBlankImageData(64, 64);
    fillRect(img, 5, 5, 8, 8, [255, 255, 255, 255]); // 9px noise
    fillRect(img, 20, 20, 45, 45, [59, 130, 246, 255]); // 625px shape

    const contours = extractContoursFromImageData(img, { minRegionArea: 30 });
    expect(contours.length).toBe(1);
  });

  it('simplifies and smooths closed contours', () => {
    const square = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const simplified = simplifyClosedContour(square, 0.5);
    expect(simplified.length).toBeLessThanOrEqual(square.length);

    const smoothed = smoothClosedContour(simplified, 2);
    expect(smoothed.length).toBeGreaterThan(simplified.length);
  });
});
