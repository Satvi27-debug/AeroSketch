export type AppPage = 'home' | 'workspace' | 'studio3d' | 'creations' | 'settings' | 'help';

export type BrushTool = 'draw' | 'eraser' | 'spray' | 'crayon';

export type GestureType =
  | 'NONE'
  | 'DRAW'          // Index finger raised
  | 'INTERACT'      // Index and middle fingers raised (stop drawing / toolbar interact)
  | 'PAUSE'         // Open palm (4-5 fingers)
  | 'ZOOM'          // Three fingers raised
  | 'CLEAR_FIST';   // Closed fist (requires deliberate hold/confirmation)

export interface Point2D {
  x: number;
  y: number;
}

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export interface HandTrackingState {
  isReady: boolean;
  isLoading: boolean;
  isHandDetected: boolean;
  gesture: GestureType;
  gestureConfidence: number;
  cursor: Point2D | null;       // Normalized 0..1 coordinates in canvas space
  rawCursor: Point2D | null;
  fistHoldProgress: number;     // 0..1 progress for deliberate fist clear
  zoomDelta: number;            // -1..1 delta when in ZOOM gesture
  error: string | null;
}

export interface DrawingSettings {
  tool: BrushTool;
  color: string;
  brushSize: number;
  showGrid: boolean;
  mirrorWebcam: boolean;
  gestureSensitivity: number; // 0.2 to 1.0 (affects smoothing & thresholds)
  smoothingFactor: number;    // 0.1 to 0.9
}

export type ThreeDStyle = 'solid' | 'neon' | 'wireframe' | 'layered' | 'relief';

export type MaterialPreset = 'standard' | 'metallic' | 'glass' | 'matte' | 'neon';

export interface ThreeDSettings {
  style: ThreeDStyle;
  materialPreset: MaterialPreset;
  color: string;
  useOriginalColors: boolean;
  extrusionDepth: number;
  bevelEnabled: boolean;
  bevelThickness: number;
  bevelSize: number;
  bevelSegments: number;
  roughness: number;
  metalness: number;
  lightingIntensity: number;
  backgroundColor: string;
  showGrid: boolean;
  showAxes: boolean;
  simplifyTolerance: number;
  smoothIterations: number;
  minRegionArea: number;
}

export interface ExtractedContour {
  outer: Point2D[];
  holes: Point2D[][];
  color: string;
  area: number;
}

export interface SavedCreation {
  id: string;
  name: string;
  type: '2D' | '3D';
  createdAt: string;
  updatedAt: string;
  thumbnailDataUrl: string;
  drawingDataUrl: string;
  threeDSettings?: ThreeDSettings;
  contourCount?: number;
}

export const DEFAULT_DRAWING_SETTINGS: DrawingSettings = {
  tool: 'draw',
  color: '#22d3ee',
  brushSize: 10,
  showGrid: true,
  mirrorWebcam: true,
  gestureSensitivity: 0.65,
  smoothingFactor: 0.45,
};

export const DEFAULT_3D_SETTINGS: ThreeDSettings = {
  style: 'solid',
  materialPreset: 'standard',
  color: '#38bdf8',
  useOriginalColors: true,
  extrusionDepth: 24,
  bevelEnabled: true,
  bevelThickness: 2.5,
  bevelSize: 2,
  bevelSegments: 4,
  roughness: 0.32,
  metalness: 0.25,
  lightingIntensity: 1.4,
  backgroundColor: '#070b16',
  showGrid: true,
  showAxes: false,
  simplifyTolerance: 1.8,
  smoothIterations: 2,
  minRegionArea: 40,
};

export const PRESET_COLORS = [
  '#22d3ee', // Cyan
  '#3b82f6', // Electric Blue
  '#8b5cf6', // Violet
  '#ec4899', // Neon Pink
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Crimson
  '#f8fafc', // Pure White
];
