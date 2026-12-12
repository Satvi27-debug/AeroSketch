import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  disposeThreeObject,
  generate3DModelFromContours,
} from '../../src/services/geometryGenerator';
import { DEFAULT_3D_SETTINGS, ExtractedContour } from '../../src/types';

describe('geometryGenerator', () => {
  const sampleContours: ExtractedContour[] = [
    {
      outer: [
        { x: 100, y: 100 },
        { x: 300, y: 100 },
        { x: 300, y: 300 },
        { x: 100, y: 300 },
      ],
      holes: [
        [
          { x: 160, y: 160 },
          { x: 240, y: 160 },
          { x: 240, y: 240 },
          { x: 160, y: 240 },
        ],
      ],
      color: '#22d3ee',
      area: 40000,
    },
  ];

  it('generates a centered Three.js Group with ExtrudeGeometry meshes', () => {
    const group = generate3DModelFromContours(sampleContours, DEFAULT_3D_SETTINGS);
    expect(group.children.length).toBeGreaterThan(0);

    const mesh = group.children[0] as THREE.Mesh;
    expect(mesh).toBeInstanceOf(THREE.Mesh);
    expect(mesh.geometry).toBeInstanceOf(THREE.ExtrudeGeometry);

    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    expect(Math.abs(center.x)).toBeLessThan(0.01);
    expect(Math.abs(center.y)).toBeLessThan(0.01);

    disposeThreeObject(group);
  });

  it('supports relief style by adding a backing plaque mesh', () => {
    const group = generate3DModelFromContours(sampleContours, {
      ...DEFAULT_3D_SETTINGS,
      style: 'relief',
    });
    expect(group.children.length).toBe(2);
    disposeThreeObject(group);
  });

  it('supports layered style with multiple stacked meshes', () => {
    const group = generate3DModelFromContours(sampleContours, {
      ...DEFAULT_3D_SETTINGS,
      style: 'layered',
    });
    expect(group.children.length).toBe(3);
    disposeThreeObject(group);
  });
});
