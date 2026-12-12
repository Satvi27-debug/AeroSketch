import * as THREE from 'three';
import { ExtractedContour, ThreeDSettings } from '../types';

/**
 * Ensures consistent winding order for Three.js ShapeUtils:
 * Outer shapes should be CCW (positive signed area), holes should be CW (negative).
 */
function ensureWinding(points: { x: number; y: number }[], ccw: boolean): { x: number; y: number }[] {
  let signedArea = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    signedArea += points[i].x * points[j].y - points[j].x * points[i].y;
  }
  const isCCW = signedArea > 0;
  return isCCW === ccw ? points : [...points].reverse();
}

function createMaterial(colorHex: string, settings: ThreeDSettings): THREE.Material {
  const baseColor = new THREE.Color(colorHex);

  if (settings.style === 'wireframe') {
    return new THREE.MeshStandardMaterial({
      color: baseColor,
      wireframe: true,
      roughness: 0.3,
      metalness: 0.4,
      emissive: baseColor,
      emissiveIntensity: 0.25,
    });
  }

  if (settings.style === 'neon' || settings.materialPreset === 'neon') {
    return new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.15,
    });
  }

  if (settings.materialPreset === 'glass') {
    return new THREE.MeshPhysicalMaterial({
      color: baseColor,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.65,
      transparent: true,
      opacity: 0.88,
      ior: 1.5,
      thickness: 0.8,
    });
  }

  if (settings.materialPreset === 'metallic') {
    return new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: Math.min(0.35, settings.roughness),
      metalness: Math.max(0.75, settings.metalness),
    });
  }

  if (settings.materialPreset === 'matte') {
    return new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: Math.max(0.75, settings.roughness),
      metalness: 0.05,
    });
  }

  return new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: settings.roughness,
    metalness: settings.metalness,
  });
}

/**
 * Converts extracted 2D contours into a centered, normalized Three.js Group.
 */
export function generate3DModelFromContours(
  contours: ExtractedContour[],
  settings: ThreeDSettings
): THREE.Group {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'AeroSketch3DModel';

  if (contours.length === 0) {
    return rootGroup;
  }

  // Compute global 2D bounding box so we can normalize before extrusion
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const c of contours) {
    for (const p of c.outer) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const maxSpan = Math.max(spanX, spanY);
  const targetSize = 4.2; // World units
  const normScale = targetSize / maxSpan;
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const toWorldPoint = (p: { x: number; y: number }) => ({
    x: (p.x - centerX) * normScale,
    y: -(p.y - centerY) * normScale, // Flip Y for 3D up
  });

  // Normalize extrusion depth relative to targetSize
  const depthWorld = Math.max(0.05, (settings.extrusionDepth / 100) * 1.8);
  const bevelThickness = settings.bevelEnabled ? (settings.bevelThickness / 100) * 0.45 : 0;
  const bevelSize = settings.bevelEnabled ? (settings.bevelSize / 100) * 0.4 : 0;

  const buildMeshFromContour = (
    contour: ExtractedContour,
    depth: number,
    zOffset: number,
    colorOverride?: string
  ) => {
    const outerWorld = ensureWinding(contour.outer.map(toWorldPoint), true);
    if (outerWorld.length < 3) return null;

    const shape = new THREE.Shape();
    shape.moveTo(outerWorld[0].x, outerWorld[0].y);
    for (let i = 1; i < outerWorld.length; i++) {
      shape.lineTo(outerWorld[i].x, outerWorld[i].y);
    }
    shape.closePath();

    for (const hole of contour.holes) {
      const holeWorld = ensureWinding(hole.map(toWorldPoint), false);
      if (holeWorld.length >= 3) {
        const holePath = new THREE.Path();
        holePath.moveTo(holeWorld[0].x, holeWorld[0].y);
        for (let i = 1; i < holeWorld.length; i++) {
          holePath.lineTo(holeWorld[i].x, holeWorld[i].y);
        }
        holePath.closePath();
        shape.holes.push(holePath);
      }
    }

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: settings.bevelEnabled,
      bevelThickness,
      bevelSize,
      bevelSegments: settings.bevelSegments,
      curveSegments: 12,
    });
    geometry.computeVertexNormals();

    const meshColor =
      colorOverride ?? (settings.useOriginalColors ? contour.color : settings.color);
    const material = createMaterial(meshColor, settings);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.z = zOffset;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  for (let i = 0; i < contours.length; i++) {
    const contour = contours[i];

    if (settings.style === 'layered') {
      const layers = 3;
      for (let l = 0; l < layers; l++) {
        const layerDepth = depthWorld * ((layers - l) / layers) * 0.45;
        const zPos = l * (depthWorld * 0.25);
        const mesh = buildMeshFromContour(contour, layerDepth, zPos);
        if (mesh) {
          mesh.scale.setScalar(1 - l * 0.04);
          rootGroup.add(mesh);
        }
      }
    } else {
      const mesh = buildMeshFromContour(contour, depthWorld, -depthWorld / 2);
      if (mesh) {
        rootGroup.add(mesh);

        // Add glowing edge wireframe overlay for Neon style
        if (settings.style === 'neon') {
          const edges = new THREE.EdgesGeometry(mesh.geometry, 25);
          const lineMat = new THREE.LineBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.45,
          });
          const line = new THREE.LineSegments(edges, lineMat);
          line.position.copy(mesh.position);
          rootGroup.add(line);
        }
      }
    }
  }

  // Add sleek backing plaque for Relief style
  if (settings.style === 'relief') {
    const plaqueW = spanX * normScale + 0.7;
    const plaqueH = spanY * normScale + 0.7;
    const plaqueGeo = new THREE.BoxGeometry(plaqueW, plaqueH, 0.14);
    const plaqueMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.45,
      metalness: 0.6,
    });
    const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaque.position.z = -depthWorld / 2 - 0.08;
    plaque.receiveShadow = true;
    rootGroup.add(plaque);
  }

  // Final centering of the entire group at origin
  const box = new THREE.Box3().setFromObject(rootGroup);
  const center = box.getCenter(new THREE.Vector3());
  rootGroup.position.sub(center);

  return rootGroup;
}

/**
 * Recursively disposes geometries and materials in a Three.js Object3D.
 */
export function disposeThreeObject(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material.dispose();
      }
    }
  });
}
