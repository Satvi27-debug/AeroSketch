import { BrushTool, Point2D } from '../types';

export interface StrokeOptions {
  tool: BrushTool;
  color: string;
  brushSize: number;
}

export class DrawingEngine {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private history: ImageData[] = [];
  private historyIndex = -1;
  private readonly maxHistory = 30;

  private isDrawing = false;
  private lastPoint: Point2D | null = null;
  private midPoint: Point2D | null = null;

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.width = canvas.width;
    this.height = canvas.height;
    this.saveSnapshot();
  }

  public resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    const snapshot = this.ctx.getImageData(0, 0, this.width, this.height);
    this.ctx.canvas.width = width;
    this.ctx.canvas.height = height;
    this.width = width;
    this.height = height;
    this.ctx.putImageData(snapshot, 0, 0);
  }

  public beginStroke(point: Point2D, options: StrokeOptions): void {
    this.isDrawing = true;
    this.lastPoint = { ...point };
    this.midPoint = { ...point };
    this.drawSegment(point, point, options);
  }

  public continueStroke(point: Point2D, options: StrokeOptions): void {
    if (!this.isDrawing || !this.lastPoint || !this.midPoint) {
      this.beginStroke(point, options);
      return;
    }

    const newMid: Point2D = {
      x: (this.lastPoint.x + point.x) / 2,
      y: (this.lastPoint.y + point.y) / 2,
    };

    if (options.tool === 'draw' || options.tool === 'eraser') {
      this.ctx.save();
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      this.ctx.lineWidth = options.brushSize;

      if (options.tool === 'eraser') {
        this.ctx.globalCompositeOperation = 'destination-out';
        this.ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.strokeStyle = options.color;
      }

      this.ctx.beginPath();
      this.ctx.moveTo(this.midPoint.x, this.midPoint.y);
      this.ctx.quadraticCurveTo(this.lastPoint.x, this.lastPoint.y, newMid.x, newMid.y);
      this.ctx.stroke();
      this.ctx.restore();
    } else {
      this.drawInterpolatedParticles(this.lastPoint, point, options);
    }

    this.lastPoint = { ...point };
    this.midPoint = newMid;
  }

  public endStroke(): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    this.lastPoint = null;
    this.midPoint = null;
    this.saveSnapshot();
  }

  private drawSegment(from: Point2D, to: Point2D, options: StrokeOptions): void {
    if (options.tool === 'draw' || options.tool === 'eraser') {
      this.ctx.save();
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      this.ctx.lineWidth = options.brushSize;
      if (options.tool === 'eraser') {
        this.ctx.globalCompositeOperation = 'destination-out';
        this.ctx.fillStyle = 'rgba(0,0,0,1)';
      } else {
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.fillStyle = options.color;
      }
      this.ctx.beginPath();
      this.ctx.arc(to.x, to.y, options.brushSize / 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    } else {
      this.drawInterpolatedParticles(from, to, options);
    }
  }

  private drawInterpolatedParticles(from: Point2D, to: Point2D, options: StrokeOptions): void {
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(dist / 3));

    this.ctx.save();
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = options.color;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = from.x + (to.x - from.x) * t;
      const cy = from.y + (to.y - from.y) * t;

      if (options.tool === 'spray') {
        const radius = options.brushSize * 1.8;
        const density = Math.max(12, Math.floor(options.brushSize * 2.2));
        for (let p = 0; p < density; p++) {
          const angle = Math.random() * Math.PI * 2;
          // Quadratic bias toward center for realistic airbrush falloff
          const r = Math.random() * Math.random() * radius;
          const px = cx + Math.cos(angle) * r;
          const py = cy + Math.sin(angle) * r;
          const dotSize = 0.8 + Math.random() * 1.4;
          this.ctx.globalAlpha = 0.25 + Math.random() * 0.45;
          this.ctx.fillRect(px, py, dotSize, dotSize);
        }
      } else if (options.tool === 'crayon') {
        const radius = options.brushSize * 0.65;
        const grains = Math.max(10, Math.floor(options.brushSize * 1.6));
        for (let g = 0; g < grains; g++) {
          const angle = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * radius;
          const px = cx + Math.cos(angle) * r;
          const py = cy + Math.sin(angle) * r;
          const grainSize = 1.2 + Math.random() * 2.2;
          this.ctx.globalAlpha = 0.45 + Math.random() * 0.45;
          this.ctx.fillRect(px, py, grainSize, grainSize);
        }
      }
    }

    this.ctx.restore();
  }

  public clear(): void {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.saveSnapshot();
  }

  public saveSnapshot(): void {
    const snapshot = this.ctx.getImageData(0, 0, this.width, this.height);
    // Discard redo branch if we drew after undoing
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }
    this.history.push(snapshot);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    } else {
      this.historyIndex += 1;
    }
  }

  public canUndo(): boolean {
    return this.historyIndex > 0;
  }

  public canRedo(): boolean {
    return this.historyIndex < this.history.length - 1;
  }

  public undo(): boolean {
    if (!this.canUndo()) return false;
    this.historyIndex -= 1;
    this.ctx.putImageData(this.history[this.historyIndex], 0, 0);
    return true;
  }

  public redo(): boolean {
    if (!this.canRedo()) return false;
    this.historyIndex += 1;
    this.ctx.putImageData(this.history[this.historyIndex], 0, 0);
    return true;
  }

  public isEmpty(): boolean {
    const { data } = this.ctx.getImageData(0, 0, this.width, this.height);
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] > 10) return false;
    }
    return true;
  }

  public exportPNGDataUrl(backgroundColor?: string): string {
    if (!backgroundColor) {
      return this.ctx.canvas.toDataURL('image/png');
    }
    const temp = document.createElement('canvas');
    temp.width = this.width;
    temp.height = this.height;
    const tCtx = temp.getContext('2d');
    if (!tCtx) return this.ctx.canvas.toDataURL('image/png');
    tCtx.fillStyle = backgroundColor;
    tCtx.fillRect(0, 0, this.width, this.height);
    tCtx.drawImage(this.ctx.canvas, 0, 0);
    return temp.toDataURL('image/png');
  }

  public async loadDataUrl(dataUrl: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.ctx.drawImage(img, 0, 0, this.width, this.height);
        this.saveSnapshot();
        resolve();
      };
      img.onerror = () => reject(new Error('Failed to load drawing image'));
      img.src = dataUrl;
    });
  }
}
