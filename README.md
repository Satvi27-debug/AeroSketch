# AeroSketch 3D

![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.170-000000?logo=three.js&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Tasks%20Vision-009688?logo=google&logoColor=white)

**AeroSketch 3D** is a browser-based air-drawing and 3D extrusion studio. Track your hand in real time through your webcam using **MediaPipe Tasks Vision** (or draw with mouse and touch), sketch directly over your live camera feed, and convert 2D drawings into customizable, exportable 3D models powered by **Three.js**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Privacy & Limitations](#privacy--limitations)
- [Contributing](#contributing)

---

## Features

- **Live Camera Canvas & Hand Tracking**
  - Draws your webcam feed directly behind a transparent drawing canvas for 1:1 fingertip alignment.
  - Processes 21 hand landmarks locally on your device via `@mediapipe/tasks-vision` with adaptive cursor smoothing and temporal hysteresis to prevent jitter and accidental strokes.
  - Supports camera switching, horizontal mirroring, and graceful fallback to mouse/touch when no camera is available.

- **Gesture Controls**
  | Gesture | Action |
  |---|---|
  | **Any Single Finger Lifted** *(Index / Middle / Ring / Pinky)* | Draw using that fingertip |
  | **Thumb Only Lifted** | Hover over the left toolbar to select tools, colors, brush size, undo, redo, grid, or clear |
  | **Open Palm** or **Two Fingers** | Pause drawing safely |
  | **Three Fingers Lifted** | Zoom canvas in / out |
  | **Closed Fist** *(Hold 1.2s)* | Trigger Clear Canvas confirmation prompt |

- **2D Drawing Engine**
  - Smooth quadratic Bezier freehand ink, Spray airbrush, Crayon texture, and Eraser.
  - Preset color swatches, custom color picker, adjustable brush size, optional alignment grid, and 30-step Undo/Redo history.
  - Export 2D artwork as PNG or save locally.

- **Geometry-Based 2D-to-3D Conversion**
  - Extracts connected regions and enclosed holes from canvas pixel data.
  - Filters noise, simplifies vertices with Ramer-Douglas-Peucker (RDP), and smooths curves with Chaikin corner-cutting.
  - Generates centered, normalized `THREE.ExtrudeGeometry` meshes with configurable depth and bevels.

- **3D Object Studio & Export**
  - Interactive `OrbitControls` viewport with Reset Camera, Center Object, Grid, and Axes helpers.
  - Five 3D styles (**Solid**, **Neon**, **Wireframe**, **Layered**, **Relief**) and five material presets (**Standard**, **Metallic**, **Glass**, **Matte**, **Emissive**).
  - Adjustable roughness, metalness, lighting intensity, and viewport background.
  - Real `.glb` and `.gltf` model downloads via `GLTFExporter`.

- **My Creations Gallery**
  - Local project persistence via IndexedDB (with `localStorage` fallback).
  - Reopen saved 2D sketches or 3D models, rename, duplicate, export PNG, or delete with confirmation.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS v4
- **Computer Vision:** MediaPipe Tasks Vision (`@mediapipe/tasks-vision`)
- **3D Graphics & Export:** Three.js (`OrbitControls`, `GLTFExporter`)
- **Storage:** IndexedDB (`localStorage` fallback)
- **Testing:** Vitest, Testing Library, Playwright

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Modern Chromium-based browser (Chrome or Edge recommended for WebGL + MediaPipe GPU acceleration)

### Installation & Development

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

### Build & Tests

```bash
# Type-check and build for production
npm run build

# Run unit tests (Vitest)
npm test

# Install Chromium for Playwright (first time only)
npx playwright install chromium

# Run end-to-end tests (Playwright)
npm run test:e2e
```

---

## Project Structure

```text
AeroSketch/
├── src/
│   ├── components/         # UI, Canvas, Toolbar, ThreeDViewer, Gallery
│   ├── hooks/              # useCamera, useHandTracking
│   ├── pages/              # Home, Workspace, ThreeDStudio, MyCreations, Settings, Help
│   ├── services/           # Hand tracking, gesture recognition, drawing, contour/3D/export, storage
│   └── types/              # Shared TypeScript interfaces and defaults
├── tests/
│   ├── unit/               # Gesture, contour, and geometry unit tests
│   └── e2e/                # Playwright end-to-end tests
├── package.json
├── tsconfig.json
├── vite.config.ts
└── playwright.config.ts
```

---

## Privacy & Limitations

- **Privacy:** Webcam frames are processed locally in the browser. No video or image data is ever uploaded or stored on any server.
- **Extrusion Pipeline:** 2D-to-3D conversion uses deterministic contour extraction and planar extrusion rather than AI single-view 3D reconstruction.
- **First-Time Model Load:** MediaPipe loads its WASM runtime and hand landmark model from CDN on initial camera activation.

---

## Contributing

Contributions are welcome! To get started:

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Make your changes and verify them with `npm run build` and `npm test`.
3. Commit using [Conventional Commits](https://www.conventionalcommits.org/) (e.g. `feat: add new brush tool`).
4. Push your branch and open a pull request describing your changes.
