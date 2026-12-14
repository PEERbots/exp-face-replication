// src/utils/vizijSceneUtils.ts
import * as THREE from 'three';

export interface RootBounds {
  center: { x: number; y: number; z: number };
  size: { x: number; y: number; z: number };
}

export const DEFAULT_ROOT_BOUNDS: RootBounds = {
  center: { x: 1.22, y: -0.2, z: 0.03 },
  size: { x: 4.2, y: 2.8, z: 2.0 },
};

/**
 * Calculates axis-aligned root bounds around the face elements in the 3D scene,
 * ignoring background geometry planes or light/camera helpers.
 */
export function computeAutoRootBoundsFromWorld(world: Record<string, any>): RootBounds | null {
  if (!world || Object.keys(world).length === 0) return null;

  const box = new THREE.Box3();
  let count = 0;

  Object.entries(world).forEach(([id, element]: [string, any]) => {
    const lowerId = id.toLowerCase();
    const lowerName = (element?.name || '').toLowerCase();

    // Exclude background planes, camera/light helpers, grid
    if (
      lowerId.includes('bg_geo') ||
      lowerName.includes('bg_geo') ||
      lowerId.includes('background') ||
      lowerName.includes('background') ||
      lowerId.includes('light') ||
      lowerId.includes('camera')
    ) {
      return;
    }

    if (element?.refs) {
      Object.values(element.refs).forEach((ref: any) => {
        if (ref?.current && ref.current.isObject3D) {
          try {
            ref.current.updateWorldMatrix?.(true, true);
            box.expandByObject(ref.current);
            count++;
          } catch {
            // Ignore detached node matrices
          }
        }
      });
    }
  });

  if (count === 0 || box.isEmpty()) return null;

  const centerVec = new THREE.Vector3();
  const sizeVec = new THREE.Vector3();
  box.getCenter(centerVec);
  box.getSize(sizeVec);

  const rawSizeX = Math.max(0.5, sizeVec.x);
  const rawSizeY = Math.max(0.5, sizeVec.y);
  const rawSizeZ = sizeVec.z < 0.01 ? 2.0 : Math.max(0.5, sizeVec.z);

  // Apply a 15% margin so face elements fit comfortably within the camera frame
  const margin = 1.15;

  return {
    center: {
      x: parseFloat(centerVec.x.toFixed(2)),
      y: parseFloat(centerVec.y.toFixed(2)),
      z: parseFloat(centerVec.z.toFixed(2)),
    },
    size: {
      x: parseFloat((rawSizeX * margin).toFixed(2)),
      y: parseFloat((rawSizeY * margin).toFixed(2)),
      z: parseFloat((rawSizeZ * margin).toFixed(2)),
    },
  };
}

/**
 * Resolves the root 3D object ID within the Vizij runtime store,
 * with fallbacks for namespace conventions and scene root hierarchies.
 */
export function resolveRuntimeRootId(
  runtimeRootId: string | null | undefined,
  world: Record<string, any>,
  namespace?: string
): string | undefined {
  if (!world || Object.keys(world).length === 0) return undefined;

  if (runtimeRootId && world[runtimeRootId]) return runtimeRootId;

  const fallbackRootCandidate = Object.keys(world).find((id) => {
    const entry = world[id];
    const candidateId = String(id ?? '');
    const candidateName = String(entry?.name ?? '').toLowerCase();
    return candidateId.endsWith('/root') || candidateId === 'root' || candidateName === 'scene' || candidateName === 'rig';
  });

  if (!namespace) return fallbackRootCandidate;

  const namespacedCandidates = Object.keys(world).filter((id) => {
    const candidateId = String(id ?? '');
    const entry = world[id];
    if (!entry) return false;

    const candidateName = String(entry.name ?? '');
    return (
      candidateId === namespace ||
      candidateId === `${namespace}/root` ||
      candidateId.startsWith(`${namespace}/`) ||
      candidateId.endsWith(`/${namespace}`) ||
      candidateName === namespace ||
      candidateName.startsWith(`${namespace}/`) ||
      candidateId.endsWith(`/${namespace}/root`)
    );
  });

  const exactNamespaceRoot = namespacedCandidates.find((id) => id === `${namespace}/root` || id === `${namespace}/Scene` || id === `${namespace}/scene`);
  if (exactNamespaceRoot) return exactNamespaceRoot;

  const sceneGroup = namespacedCandidates.find((id) => {
    const entry = world[id];
    const lowerName = String(entry?.name ?? '').toLowerCase();
    const lowerId = String(id ?? '').toLowerCase();
    return lowerName === 'scene' || lowerName === 'rig' || lowerId === 'scene' || lowerId === 'rig' || lowerId.endsWith('/root');
  });

  if (sceneGroup) return sceneGroup;

  return namespacedCandidates[namespacedCandidates.length - 1] ?? fallbackRootCandidate;
}
