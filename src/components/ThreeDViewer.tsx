import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ExtractedContour, ThreeDSettings } from '../types';
import { disposeThreeObject, generate3DModelFromContours } from '../services/geometryGenerator';

export interface ThreeDViewerHandle {
  resetCamera: () => void;
  centerObject: () => void;
  getModelGroup: () => THREE.Group | null;
  captureScreenshot: () => string;
}

interface ThreeDViewerProps {
  contours: ExtractedContour[];
  settings: ThreeDSettings;
}

export const ThreeDViewer = React.forwardRef<ThreeDViewerHandle, ThreeDViewerProps>(
  ({ contours, settings }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const modelGroupRef = useRef<THREE.Group | null>(null);
    const gridRef = useRef<THREE.GridHelper | null>(null);
    const axesRef = useRef<THREE.AxesHelper | null>(null);
    const lightsRef = useRef<{
      ambient: THREE.AmbientLight;
      key: THREE.DirectionalLight;
      fill: THREE.DirectionalLight;
      rim: THREE.DirectionalLight;
    } | null>(null);

    const resetCamera = () => {
      if (!cameraRef.current || !controlsRef.current) return;
      cameraRef.current.position.set(0, 1.4, 6.2);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    };

    const centerObject = () => {
      if (!modelGroupRef.current || !controlsRef.current) return;
      const box = new THREE.Box3().setFromObject(modelGroupRef.current);
      const center = box.getCenter(new THREE.Vector3());
      modelGroupRef.current.position.sub(center);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    };

    useImperativeHandle(ref, () => ({
      resetCamera,
      centerObject,
      getModelGroup: () => modelGroupRef.current,
      captureScreenshot: () => {
        if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return '';
        rendererRef.current.render(sceneRef.current, cameraRef.current);
        return rendererRef.current.domElement.toDataURL('image/png');
      },
    }));

    // Initialize Three.js scene once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(settings.backgroundColor);
      sceneRef.current = scene;

      const width = container.clientWidth || 800;
      const height = container.clientHeight || 560;
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 1.4, 6.2);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.minDistance = 1.8;
      controls.maxDistance = 20;
      controlsRef.current = controls;

      // Studio lighting setup
      const ambient = new THREE.AmbientLight(0xffffff, 0.65);
      const key = new THREE.DirectionalLight(0xffffff, 1.4);
      key.position.set(5, 7, 6);
      key.castShadow = true;

      const fill = new THREE.DirectionalLight(0x38bdf8, 0.65);
      fill.position.set(-6, 3, 4);

      const rim = new THREE.DirectionalLight(0xa78bfa, 0.55);
      rim.position.set(0, -4, -6);

      scene.add(ambient, key, fill, rim);
      lightsRef.current = { ambient, key, fill, rim };

      const grid = new THREE.GridHelper(12, 24, 0x1e293b, 0x0f172a);
      grid.position.y = -2.4;
      scene.add(grid);
      gridRef.current = grid;

      const axes = new THREE.AxesHelper(2.5);
      scene.add(axes);
      axesRef.current = axes;

      let rafId = 0;
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width;
          const h = entry.contentRect.height;
          if (w > 0 && h > 0) {
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          }
        }
      });
      resizeObserver.observe(container);

      return () => {
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        controls.dispose();
        if (modelGroupRef.current) {
          scene.remove(modelGroupRef.current);
          disposeThreeObject(modelGroupRef.current);
          modelGroupRef.current = null;
        }
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    // Update scene helpers, lights, and background
    useEffect(() => {
      if (sceneRef.current) {
        sceneRef.current.background = new THREE.Color(settings.backgroundColor);
      }
      if (gridRef.current) {
        gridRef.current.visible = settings.showGrid;
      }
      if (axesRef.current) {
        axesRef.current.visible = settings.showAxes;
      }
      if (lightsRef.current) {
        lightsRef.current.ambient.intensity = 0.45 * settings.lightingIntensity;
        lightsRef.current.key.intensity = 1.15 * settings.lightingIntensity;
        lightsRef.current.fill.intensity = 0.55 * settings.lightingIntensity;
        lightsRef.current.rim.intensity = 0.45 * settings.lightingIntensity;
      }
    }, [
      settings.backgroundColor,
      settings.showGrid,
      settings.showAxes,
      settings.lightingIntensity,
    ]);

    // Rebuild 3D geometry when contours or extrusion/material settings change
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (modelGroupRef.current) {
        scene.remove(modelGroupRef.current);
        disposeThreeObject(modelGroupRef.current);
        modelGroupRef.current = null;
      }

      const group = generate3DModelFromContours(contours, settings);
      scene.add(group);
      modelGroupRef.current = group;
    }, [contours, settings]);

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full min-h-[420px] rounded-xl overflow-hidden border border-slate-800/90 bg-[#070b16]"
      >
        {contours.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="glass-panel rounded-xl px-5 py-4 text-center max-w-sm">
              <p className="text-sm font-medium text-slate-200">No 3D geometry yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Draw a shape in the Workspace and click <span className="text-cyan-300">Convert to 3D</span>.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);

ThreeDViewer.displayName = 'ThreeDViewer';
