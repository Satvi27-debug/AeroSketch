import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'aerosketch-creation';
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function exportModelAsGLB(object: THREE.Object3D, baseName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          triggerBlobDownload(blob, `${sanitizeFilename(baseName)}.glb`);
          resolve();
        } else {
          reject(new Error('Expected binary ArrayBuffer for GLB export'));
        }
      },
      (error) => reject(error),
      { binary: true }
    );
  });
}

export function exportModelAsGLTF(object: THREE.Object3D, baseName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object,
      (result) => {
        if (!(result instanceof ArrayBuffer)) {
          const json = JSON.stringify(result, null, 2);
          const blob = new Blob([json], { type: 'model/gltf+json' });
          triggerBlobDownload(blob, `${sanitizeFilename(baseName)}.gltf`);
          resolve();
        } else {
          reject(new Error('Expected JSON object for GLTF export'));
        }
      },
      (error) => reject(error),
      { binary: false }
    );
  });
}
