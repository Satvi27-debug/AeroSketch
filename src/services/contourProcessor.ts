import { ExtractedContour, Point2D } from '../types';

export interface ContourExtractionOptions {
  alphaThreshold?: number;
  minRegionArea?: number;
  simplifyTolerance?: number;
  smoothIterations?: number;
  maxWorkingSize?: number;
}

/**
 * Computes signed shoelace area of a 2D polygon.
 */
export function polygonArea(points: Point2D[]): number {
  if (points.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y - points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

/**
 * Ramer-Douglas-Peucker (RDP) polyline simplification for closed loops.
 */
export function simplifyClosedContour(points: Point2D[], tolerance: number): Point2D[] {
  if (points.length <= 4 || tolerance <= 0) return points;

  const sqTol = tolerance * tolerance;

  function sqSegDist(p: Point2D, a: Point2D, b: Point2D): number {
    let x = a.x;
    let y = a.y;
    let dx = b.x - x;
    let dy = b.y - y;

    if (dx !== 0 || dy !== 0) {
      const t = ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy);
      if (t > 1) {
        x = b.x;
        y = b.y;
      } else if (t > 0) {
        x += dx * t;
        y += dy * t;
      }
    }

    dx = p.x - x;
    dy = p.y - y;
    return dx * dx + dy * dy;
  }

  function rdpRange(start: number, end: number, keep: Uint8Array): void {
    let maxDist = 0;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const d = sqSegDist(points[i], points[start], points[end]);
      if (d > maxDist) {
        index = i;
        maxDist = d;
      }
    }
    if (maxDist > sqTol && index !== -1) {
      keep[index] = 1;
      rdpRange(start, index, keep);
      rdpRange(index, end, keep);
    }
  }

  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  rdpRange(0, points.length - 1, keep);

  const result: Point2D[] = [];
  for (let i = 0; i < points.length; i++) {
    if (keep[i]) result.push(points[i]);
  }
  return result.length >= 3 ? result : points;
}

/**
 * Chaikin's corner-cutting algorithm for closed 2D contours.
 * Produces smooth organic curves while preserving overall topology.
 */
export function smoothClosedContour(points: Point2D[], iterations: number): Point2D[] {
  if (points.length < 3 || iterations <= 0) return points;
  let current = points;

  for (let iter = 0; iter < iterations; iter++) {
    const next: Point2D[] = [];
    const n = current.length;
    for (let i = 0; i < n; i++) {
      const p0 = current[i];
      const p1 = current[(i + 1) % n];
      next.push({
        x: 0.75 * p0.x + 0.25 * p1.x,
        y: 0.75 * p0.y + 0.25 * p1.y,
      });
      next.push({
        x: 0.25 * p0.x + 0.75 * p1.x,
        y: 0.25 * p0.y + 0.75 * p1.y,
      });
    }
    current = next;
  }

  return current;
}

// 8-connected Moore neighborhood clockwise offsets starting from West (-1, 0)
const MOORE_DX = [-1, -1, 0, 1, 1, 1, 0, -1];
const MOORE_DY = [0, -1, -1, -1, 0, 1, 1, 1];

/**
 * Traces the outer boundary of a binary foreground region using Moore-Neighbor tracing.
 * Expects a padded grid where border pixels are 0.
 */
function traceMooreBoundary(
  grid: Uint8Array,
  width: number,
  height: number,
  startX: number,
  startY: number,
  targetValue: number
): Point2D[] {
  const boundary: Point2D[] = [];
  let cx = startX;
  let cy = startY;
  // Backtrack direction: since we scanned top-to-bottom, left-to-right, West (0) is outside
  let dir = 0;
  const maxSteps = width * height * 2;
  let steps = 0;

  do {
    boundary.push({ x: cx, y: cy });
    let foundNext = false;

    // Search clockwise starting from backtrack direction
    for (let i = 0; i < 8; i++) {
      const checkDir = (dir + i) % 8;
      const nx = cx + MOORE_DX[checkDir];
      const ny = cy + MOORE_DY[checkDir];
      if (nx >= 0 && nx < width && ny >= 0 && ny < height && grid[ny * width + nx] === targetValue) {
        // Next backtrack direction is opposite of entry direction + 1
        dir = (checkDir + 5) % 8;
        cx = nx;
        cy = ny;
        foundNext = true;
        break;
      }
    }

    if (!foundNext) break;
    steps++;
  } while ((cx !== startX || cy !== startY) && steps < maxSteps);

  return boundary;
}

/**
 * Extracts contours (including enclosed holes) and dominant colors from an HTMLCanvasElement.
 */
export function extractContoursFromCanvas(
  canvas: HTMLCanvasElement,
  options: ContourExtractionOptions = {}
): ExtractedContour[] {
  const maxWorkingSize = options.maxWorkingSize ?? 320;
  const scale = Math.min(1, maxWorkingSize / Math.max(canvas.width, canvas.height));
  const workW = Math.max(16, Math.round(canvas.width * scale));
  const workH = Math.max(16, Math.round(canvas.height * scale));

  const offscreen = document.createElement('canvas');
  offscreen.width = workW;
  offscreen.height = workH;
  const oCtx = offscreen.getContext('2d', { willReadFrequently: true });
  if (!oCtx) return [];

  oCtx.drawImage(canvas, 0, 0, workW, workH);
  const imageData = oCtx.getImageData(0, 0, workW, workH);
  const contours = extractContoursFromImageData(imageData, options);

  // Scale contour coordinates back to original canvas space
  const invScale = 1 / scale;
  return contours.map((c) => ({
    ...c,
    outer: c.outer.map((p) => ({ x: p.x * invScale, y: p.y * invScale })),
    holes: c.holes.map((h) => h.map((p) => ({ x: p.x * invScale, y: p.y * invScale }))),
    area: c.area * invScale * invScale,
  }));
}

/**
 * Pure ImageData contour extractor (testable in Node/Vitest without DOM canvas).
 */
export function extractContoursFromImageData(
  imageData: ImageData,
  options: ContourExtractionOptions = {}
): ExtractedContour[] {
  const alphaThreshold = options.alphaThreshold ?? 35;
  const minRegionArea = options.minRegionArea ?? 36;
  const simplifyTolerance = options.simplifyTolerance ?? 1.6;
  const smoothIterations = options.smoothIterations ?? 2;

  const { width, height, data } = imageData;
  // Pad by 1px on all sides so boundary shapes always have an exterior border
  const pw = width + 2;
  const ph = height + 2;
  const mask = new Uint8Array(pw * ph);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (data[idx + 3] >= alphaThreshold) {
        mask[(y + 1) * pw + (x + 1)] = 1;
      }
    }
  }

  // Connected component labeling (4-connected) on foreground pixels
  const labels = new Int32Array(pw * ph);
  let currentLabel = 0;
  const results: ExtractedContour[] = [];

  const queueX = new Int32Array(pw * ph);
  const queueY = new Int32Array(pw * ph);

  for (let y = 1; y < ph - 1; y++) {
    for (let x = 1; x < pw - 1; x++) {
      const pIdx = y * pw + x;
      if (mask[pIdx] !== 1 || labels[pIdx] !== 0) continue;

      currentLabel += 1;
      let head = 0;
      let tail = 0;
      queueX[tail] = x;
      queueY[tail] = y;
      tail++;
      labels[pIdx] = currentLabel;

      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let pixelCount = 0;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;

      while (head < tail) {
        const cx = queueX[head];
        const cy = queueY[head];
        head++;
        pixelCount++;

        const imgIdx = ((cy - 1) * width + (cx - 1)) * 4;
        rSum += data[imgIdx];
        gSum += data[imgIdx + 1];
        bSum += data[imgIdx + 2];

        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const neighbors = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (let k = 0; k < 4; k++) {
          const nx = neighbors[k][0];
          const ny = neighbors[k][1];
          const nIdx = ny * pw + nx;
          if (mask[nIdx] === 1 && labels[nIdx] === 0) {
            labels[nIdx] = currentLabel;
            queueX[tail] = nx;
            queueY[tail] = ny;
            tail++;
          }
        }
      }

      if (pixelCount < minRegionArea) continue;

      // Build isolated local grid for this component (+1px padding around its bounding box)
      const lw = maxX - minX + 3;
      const lh = maxY - minY + 3;
      const localGrid = new Uint8Array(lw * lh);
      let firstX = -1;
      let firstY = -1;

      for (let ly = 1; ly < lh - 1; ly++) {
        const gy = minY + ly - 1;
        for (let lx = 1; lx < lw - 1; lx++) {
          const gx = minX + lx - 1;
          if (labels[gy * pw + gx] === currentLabel) {
            localGrid[ly * lw + lx] = 1;
            if (firstX === -1) {
              firstX = lx;
              firstY = ly;
            }
          }
        }
      }

      if (firstX === -1) continue;

      // Trace outer boundary
      const rawOuter = traceMooreBoundary(localGrid, lw, lh, firstX, firstY, 1);
      if (rawOuter.length < 3) continue;

      const toImageCoords = (pts: Point2D[]): Point2D[] =>
        pts.map((p) => ({
          x: minX + p.x - 2,
          y: minY + p.y - 2,
        }));

      let outer = simplifyClosedContour(toImageCoords(rawOuter), simplifyTolerance);
      outer = smoothClosedContour(outer, smoothIterations);
      if (outer.length < 3) continue;

      // Find enclosed holes: flood-fill exterior background from (0,0) in localGrid
      const bgVisited = new Uint8Array(lw * lh);
      const bqX = new Int32Array(lw * lh);
      const bqY = new Int32Array(lw * lh);
      let bh = 0;
      let bt = 0;
      bqX[bt] = 0;
      bqY[bt] = 0;
      bt++;
      bgVisited[0] = 1;

      while (bh < bt) {
        const bx = bqX[bh];
        const by = bqY[bh];
        bh++;
        const n4 = [
          [bx + 1, by],
          [bx - 1, by],
          [bx, by + 1],
          [bx, by - 1],
        ];
        for (let k = 0; k < 4; k++) {
          const nx = n4[k][0];
          const ny = n4[k][1];
          if (nx >= 0 && nx < lw && ny >= 0 && ny < lh) {
            const nIdx = ny * lw + nx;
            if (localGrid[nIdx] === 0 && bgVisited[nIdx] === 0) {
              bgVisited[nIdx] = 1;
              bqX[bt] = nx;
              bqY[bt] = ny;
              bt++;
            }
          }
        }
      }

      // Any unvisited 0-pixel in localGrid is an enclosed hole
      const holes: Point2D[][] = [];
      for (let ly = 1; ly < lh - 1; ly++) {
        for (let lx = 1; lx < lw - 1; lx++) {
          const idx = ly * lw + lx;
          if (localGrid[idx] === 0 && bgVisited[idx] === 0) {
            // Flood fill this hole to measure area and mark visited
            const holeGrid = new Uint8Array(lw * lh);
            let hh = 0;
            let htail = 0;
            bqX[htail] = lx;
            bqY[htail] = ly;
            htail++;
            bgVisited[idx] = 1;
            holeGrid[idx] = 1;
            let holeArea = 0;

            while (hh < htail) {
              const hx = bqX[hh];
              const hy = bqY[hh];
              hh++;
              holeArea++;
              const n4 = [
                [hx + 1, hy],
                [hx - 1, hy],
                [hx, hy + 1],
                [hx, hy - 1],
              ];
              for (let k = 0; k < 4; k++) {
                const nx = n4[k][0];
                const ny = n4[k][1];
                if (nx >= 0 && nx < lw && ny >= 0 && ny < lh) {
                  const nIdx = ny * lw + nx;
                  if (localGrid[nIdx] === 0 && bgVisited[nIdx] === 0) {
                    bgVisited[nIdx] = 1;
                    holeGrid[nIdx] = 1;
                    bqX[htail] = nx;
                    bqY[htail] = ny;
                    htail++;
                  }
                }
              }
            }

            if (holeArea >= Math.max(12, minRegionArea * 0.35)) {
              const rawHole = traceMooreBoundary(holeGrid, lw, lh, lx, ly, 1);
              if (rawHole.length >= 3) {
                let holePts = simplifyClosedContour(toImageCoords(rawHole), simplifyTolerance);
                holePts = smoothClosedContour(holePts, smoothIterations);
                if (holePts.length >= 3) {
                  holes.push(holePts);
                }
              }
            }
          }
        }
      }

      const avgR = Math.round(rSum / pixelCount);
      const avgG = Math.round(gSum / pixelCount);
      const avgB = Math.round(bSum / pixelCount);
      const colorHex = `#${avgR.toString(16).padStart(2, '0')}${avgG
        .toString(16)
        .padStart(2, '0')}${avgB.toString(16).padStart(2, '0')}`;

      results.push({
        outer,
        holes,
        color: colorHex,
        area: polygonArea(outer),
      });
    }
  }

  // Sort largest contours first
  results.sort((a, b) => b.area - a.area);
  return results;
}
