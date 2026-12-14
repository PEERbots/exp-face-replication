// src/utils/vizijSceneUtils.test.ts
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  DEFAULT_ROOT_BOUNDS,
  computeAutoRootBoundsFromWorld,
  resolveRuntimeRootId,
} from './vizijSceneUtils';

describe('vizijSceneUtils', () => {
  describe('computeAutoRootBoundsFromWorld', () => {
    it('returns null for empty world', () => {
      expect(computeAutoRootBoundsFromWorld({})).toBeNull();
    });

    it('computes bounds ignoring background geometry and lights', () => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(2, 2, 2),
        new THREE.MeshBasicMaterial()
      );
      mesh.position.set(0, 1, 0);
      mesh.updateMatrixWorld(true);

      const world = {
        'bg_geo_plane': {
          name: 'bg_geo',
          refs: { root: { current: new THREE.Mesh(new THREE.PlaneGeometry(10, 10)) } },
        },
        'dir_light': {
          name: 'directional_light',
          refs: { root: { current: new THREE.DirectionalLight() } },
        },
        'face_mesh': {
          name: 'face',
          refs: { mesh: { current: mesh } },
        },
      };

      const bounds = computeAutoRootBoundsFromWorld(world);
      expect(bounds).not.toBeNull();
      expect(bounds?.center.y).toBeCloseTo(1, 1);
      expect(bounds?.size.x).toBeGreaterThan(2); // with margin
    });
  });

  describe('resolveRuntimeRootId', () => {
    it('returns runtimeRootId when present in world', () => {
      const world = { 'my-root': { name: 'root' } };
      expect(resolveRuntimeRootId('my-root', world)).toBe('my-root');
    });

    it('finds exact namespace root if runtimeRootId is not in world', () => {
      const world = {
        'vizij-robot/root': { name: 'root' },
        'other/node': { name: 'node' },
      };
      expect(resolveRuntimeRootId(undefined, world, 'vizij-robot')).toBe('vizij-robot/root');
    });

    it('falls back to any root/scene/rig entry if namespace does not match', () => {
      const world = {
        'avatar/rig': { name: 'rig' },
      };
      expect(resolveRuntimeRootId(undefined, world)).toBe('avatar/rig');
    });
  });

  describe('DEFAULT_ROOT_BOUNDS', () => {
    it('has standard fallback dimensions', () => {
      expect(DEFAULT_ROOT_BOUNDS.center).toEqual({ x: 1.22, y: -0.2, z: 0.03 });
      expect(DEFAULT_ROOT_BOUNDS.size.x).toBe(4.2);
    });
  });
});
