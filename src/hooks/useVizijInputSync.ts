import { useEffect, useRef } from 'react';
import { useVizijRuntime } from '@vizij/runtime-react';

export function applyVizijInputs(runtime: any, adjustments: Record<string, number> = {}) {
  if (!runtime || !runtime.ready) return;

  const hasCustomAdjustments = Object.keys(adjustments).length > 0;

  for (const [inputPath, value] of Object.entries(adjustments)) {
    try {
      runtime.setInput(inputPath, { float: value });
    } catch {
      // Ignore unmapped input paths or dead runtime handles
    }
  }

  // If the engine is already running in self-paced mode (via autostart / device.run),
  // do NOT call step(0): concurrent manual steps while run() is active violate the
  // Arora engine contract and cause WebAssembly unreachable traps.
  const isSelfPaced = Boolean(runtime.running || runtime.selfPaced);
  if (!isSelfPaced) {
    try {
      runtime.step(0);
      if (!hasCustomAdjustments) {
        runtime.step(0);
      }
    } catch {
      // Safely ignore step errors on non-standard or disposed runtimes
    }
  }
}

/**
 * Syncs custom face adjustments (like eye color or eyebrow position)
 * directly into the 3D Vizij engine whenever they change or when the 3D world loads.
 */
export function useVizijInputSync(adjustments: Record<string, number> = {}) {
  const runtime = useVizijRuntime();
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    // 1. Wait until the 3D engine is fully loaded and ready
    if (!runtime?.ready) return;

    const applyInputs = () => {
      if (!isMountedRef.current) return;
      applyVizijInputs(runtime, adjustments);
    };

    // Apply inputs immediately
    applyInputs();

    // Schedule microtask and animation frame to guarantee inputs apply after GLB scene construction
    const timer = setTimeout(applyInputs, 50);
    const raf = requestAnimationFrame(applyInputs);

    return () => {
      isMountedRef.current = false;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
    // `world` is intentionally excluded: it gets a new reference on every
    // runtime frame tick, and re-running this effect calls runtime.step(0)
    // again, which changes `world` again — an infinite re-render loop that
    // keeps resetting the animation clock and leaves baseline (no explicit
    // setInput overrides) stuck on a blank/unsettled pose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adjustments, runtime, runtime?.ready]);
}
