import { useState, useMemo, memo, useRef, useEffect } from 'react';
import { useVizijStore, Vizij } from '@vizij/render';
import { VizijRuntimeProvider, useVizijRuntime } from '@vizij/runtime-react';
import { ALL_ANIMATIONS } from '../config/animations';
import { useVizijInputSync } from '../hooks/useVizijInputSync';
import { VizijErrorBoundary } from './VizijErrorBoundary';
import {
  DEFAULT_ROOT_BOUNDS,
  computeAutoRootBoundsFromWorld,
  resolveRuntimeRootId,
  type RootBounds,
} from '../utils/vizijSceneUtils';

export type { RootBounds };

export interface VizijSceneViewerProps {
  glbUrl: string;
  adjustments?: Record<string, number>;
  displayType?: 'circular' | 'rectangular' | 'paper_robot' | 'paper_robot_white' | 'none';
  bezelClassOverride?: string;
  overlayRadiusOverride?: string;
  defaultAnimationId?: string;
  stimulusId?: string;
  namespace?: string;
  rootBounds?: RootBounds;
  onAutoRootBounds?: (bounds: RootBounds) => void;
  autoBoundsTrigger?: number;
  canvasBgColor?: 'dark' | 'white';
}

/**
 * CustomRuntimeFace acts as a robust replacement for VizijRuntimeFace,
 * bypassing the null rootId bug in the package by finding the first
 * imported group ID from the store as a fallback.
 */
const CustomRuntimeFace = memo(function CustomRuntimeFace({ className }: { className?: string }) {
  const { namespace, rootId: runtimeRootId } = useVizijRuntime();
  const world = useVizijStore((state: any) => state.world);

  const rootId = useMemo(() => resolveRuntimeRootId(runtimeRootId, world, namespace), [runtimeRootId, world, namespace]);

  if (!rootId) {
    return null;
  }

  return (
    <Vizij
      className={className}
      rootId={rootId}
      namespace={namespace}
    />
  );
});

/**
 * Inner synchronizer component that connects face adjustments
 * to the VizijRuntimeContext provided by VizijRuntimeProvider.
 */
function FaceInputSync({
  adjustments,
  defaultAnimationId,
  onAutoRootBounds,
  autoBoundsTrigger,
  onStatusReady,
}: {
  adjustments?: Record<string, number>;
  defaultAnimationId?: string;
  onAutoRootBounds?: (bounds: RootBounds) => void;
  autoBoundsTrigger?: number;
  onStatusReady?: () => void;
}) {
  const runtime = useVizijRuntime();
  const runtimeRef = useRef(runtime);
  runtimeRef.current = runtime;
  const adjustmentsRef = useRef(adjustments);
  adjustmentsRef.current = adjustments;
  const world = useVizijStore((state: any) => state.world);
  const prevTriggerRef = useRef<number | undefined>(autoBoundsTrigger);

  // Drive the requested animation ourselves via setInput() every frame.
  // runtime.playAnimation() only writes clip output into the render store; it
  // never re-enters the rig graph as an input (that bridge only exists for
  // pose/control paths), so a clip driving plain rig channels never visibly
  // moves anything even though its transport clock advances correctly.
  // Sampling the clip and calling setInput() ourselves uses the same path
  // adjustments already use successfully.
  useEffect(() => {
    if (!runtime?.ready || !defaultAnimationId) return;
    const asset = ALL_ANIMATIONS.find((a) => a.id === defaultAnimationId) as any;
    const clipData = asset?.clip;
    const tracks = Array.isArray(clipData?.tracks) ? clipData.tracks : [];
    if (tracks.length === 0) return;

    const duration = Number(clipData.duration) || 0;
    const loopMode = asset?.setup?.player?.loop_mode ?? 'loop';
    const speed = Number(asset?.setup?.player?.speed) || 1;
    const startTime = performance.now();
    let rafId: number;

    const sampleTrack = (points: { stamp: number; value: number }[], t: number) => {
      if (points.length === 0) return 0;
      if (t <= points[0].stamp) return points[0].value;
      const last = points[points.length - 1];
      if (t >= last.stamp) return last.value;
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        if (t >= a.stamp && t <= b.stamp) {
          const span = b.stamp - a.stamp;
          const frac = span > 0 ? (t - a.stamp) / span : 0;
          return a.value + (b.value - a.value) * frac;
        }
      }
      return last.value;
    };

    const tick = () => {
      const elapsed = ((performance.now() - startTime) / 1000) * speed;
      const t = duration > 0
        ? (loopMode === 'loop' ? elapsed % duration : Math.min(elapsed, duration))
        : 0;
      const adjustments = adjustmentsRef.current;
      tracks.forEach((track: any) => {
        // A condition's own adjustment (e.g. close_eyes/far_eyes fixing eye
        // translation) takes priority over the embedded animation's track for
        // that same channel — otherwise the animation's natural gaze motion
        // fights the adjustment every frame and the eyes visibly drift back
        // toward the animation's neutral position.
        if (adjustments && Object.prototype.hasOwnProperty.call(adjustments, track.channel)) return;
        const points = Array.isArray(track.points) ? track.points : [];
        const value = sampleTrack(points, t);
        try {
          runtimeRef.current?.setInput(track.channel, { float: value });
        } catch {
          // Ignore unmapped channels
        }
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // Only restart the sampling loop when the animation id itself changes or
    // the runtime transitions to ready. `runtime` is deliberately excluded:
    // the context value is a fresh object most renders, and depending on it
    // would tear down and restart this effect (resetting startTime) far more
    // often than the animation or readiness actually change — the clip would
    // never advance past a few milliseconds of elapsed time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runtime?.ready, defaultAnimationId]);

  console.log('--- VIZIJ RUNTIME DEBUG ---');
  console.log('Runtime Status:', {
    ready: runtime?.ready,
    loading: runtime?.loading,
    error: runtime?.error,
    rootId: runtime?.rootId,
    namespace: runtime?.namespace,
  });
  console.log('World Keys:', Object.keys(world));
  console.log('World Objects:', world);

  useVizijInputSync(adjustments);

  // Notify parent component as soon as runtime or 3D world elements are ready
  useEffect(() => {
    if (runtime?.ready || (world && Object.keys(world).length > 0)) {
      onStatusReady?.();
    }
  }, [runtime?.ready, world, onStatusReady]);

  // Trigger auto rootbounds calculation ONLY when autoBoundsTrigger is explicitly clicked (> 0)
  useEffect(() => {
    if (
      autoBoundsTrigger !== undefined &&
      autoBoundsTrigger > 0 &&
      autoBoundsTrigger !== prevTriggerRef.current
    ) {
      prevTriggerRef.current = autoBoundsTrigger;
      if (onAutoRootBounds) {
        const bounds = computeAutoRootBoundsFromWorld(world);
        if (bounds) {
          onAutoRootBounds(bounds);
        }
      }
    }
  }, [autoBoundsTrigger, world, onAutoRootBounds]);

  return null;
}

/**
 * Displays a 3D Vizij robot face framed inside a robot companion head screen.
 */
export const VizijSceneViewer = memo(function VizijSceneViewer({
  glbUrl,
  adjustments = {},
  displayType = 'paper_robot',
  bezelClassOverride,
  overlayRadiusOverride,
  rootBounds,
  onAutoRootBounds,
  autoBoundsTrigger,
  defaultAnimationId,
  stimulusId,
  namespace,
  canvasBgColor = 'dark',
}: VizijSceneViewerProps) {
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const nextLoadStatusRef = useRef<'loading' | 'ready' | 'error'>('loading');

  const isWhiteCanvas = canvasBgColor === 'white' || displayType === 'paper_robot_white' || stimulusId === 'dynamic_white_face' || stimulusId?.includes('white');
  const canvasBgClass = isWhiteCanvas ? 'bg-white' : 'bg-slate-950';

  const instanceNamespace = useMemo(() => {
    if (namespace) return namespace;
    if (stimulusId) return `vizij-${stimulusId}`;
    return 'default';
  }, [namespace, stimulusId]);

  // Reset load status to loading whenever GLB URL changes, with a 6s timeout for real errors
  useEffect(() => {
    setLoadStatus('loading');
    const timer = setTimeout(() => {
      setLoadStatus((prev) => (prev === 'loading' ? 'error' : prev));
    }, 6000);
    return () => clearTimeout(timer);
  }, [glbUrl]);

  const cx = rootBounds?.center?.x;
  const cy = rootBounds?.center?.y;
  const cz = rootBounds?.center?.z;
  const sx = rootBounds?.size?.x;
  const sy = rootBounds?.size?.y;
  const sz = rootBounds?.size?.z;

  const activeRootBounds = useMemo(() => {
    if (
      cx === undefined ||
      cy === undefined ||
      cz === undefined ||
      sx === undefined ||
      sy === undefined ||
      sz === undefined
    ) {
      return DEFAULT_ROOT_BOUNDS;
    }
    return {
      center: { x: cx, y: cy, z: cz },
      size: { x: sx, y: sy, z: sz },
    };
  }, [cx, cy, cz, sx, sy, sz]);

  // 1. Resolve relative GLB file URL for base path hosting
  const resolvedGlbUrl = useMemo(() => {
    if (!glbUrl) return '';
    if (glbUrl.startsWith('/') && import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/') {
      return `${import.meta.env.BASE_URL.replace(/\/$/, '')}${glbUrl}`;
    }
    return glbUrl;
  }, [glbUrl]);

  // 2. Package the 3D model asset bundle for the Vizij engine
  const assetBundle = useMemo(() => ({
    namespace: instanceNamespace,
    glb: {
      kind: 'url' as const,
      src: resolvedGlbUrl,
      aggressiveImport: true,
      rootBounds: activeRootBounds
    },
    animations: ALL_ANIMATIONS
  }), [resolvedGlbUrl, activeRootBounds, instanceNamespace]);

  // 3. Pick the robot body image matching the display mode
  const resolvedRobotImage = useMemo(() => {
    let imgPath = '/images/paper_robot.jpg';
    if (displayType === 'rectangular') {
      imgPath = '/images/robot_body_rectangular.jpg';
    } else if (displayType === 'circular') {
      imgPath = '/images/robot_body.jpg';
    } else if (displayType === 'paper_robot_white') { 
      imgPath = '/images/paper_robot_white.png';
    }
    if (imgPath.startsWith('/') && import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/') {
      return `${import.meta.env.BASE_URL.replace(/\/$/, '')}${imgPath}`;
    }
    return imgPath;
  }, [displayType]);

  // 4. Set positioning bounds to place the 3D canvas inside the screen bezel
  let bezelContainerClass = `absolute top-[13.7%] left-[13%] w-[73%] h-[48%] rounded-[6px]  overflow-hidden ${canvasBgClass} flex flex-col items-center justify-center shadow-inner z-10`;
  let overlayRadiusClass = '';

  if (displayType === 'rectangular') {
    bezelContainerClass = `absolute top-[9.4%] left-[39.3%] w-[21.4%] h-[15.6%] rounded-[6px] overflow-hidden ${canvasBgClass} flex flex-col items-center justify-center shadow-inner z-10`;
    overlayRadiusClass = 'rounded-[6px]';
  } else if (displayType === 'circular') {
    bezelContainerClass = `absolute top-[10.5%] left-[32%] w-[36%] h-[36%] rounded-full overflow-hidden ${canvasBgClass} flex flex-col items-center justify-center shadow-inner z-10`;
    overlayRadiusClass = 'rounded-full';
  } else if (displayType === 'none') {
    bezelContainerClass = `absolute inset-0 w-full h-full rounded-3xl overflow-hidden ${canvasBgClass} flex flex-col items-center justify-center shadow-inner z-10`;
    overlayRadiusClass = 'rounded-3xl';
  }

  if (bezelClassOverride) {
    bezelContainerClass = `${bezelClassOverride} z-10`;
  }
  if (overlayRadiusOverride) {
    overlayRadiusClass = overlayRadiusOverride;
  }

  return (
    <div className="relative w-full max-w-[380px] aspect-square mx-auto bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden shadow-lg select-none">
      {/* Robot companion body background image */}
      {displayType !== 'none' && (
        <img
          src={resolvedRobotImage}
          alt={`Robot companion body (${displayType} display)`}
          className="w-full h-full object-cover pointer-events-none z-0"
        />
      )}

      {/* Screen bezel area containing the 3D WebGL face */}
      <div className={bezelContainerClass}>
        <VizijErrorBoundary resetKey={instanceNamespace}>
          <VizijRuntimeProvider
            key={instanceNamespace}
            assetBundle={assetBundle}
            autostart
            driveRuntime
            onStatusChange={(status: any) => {
              let nextStatus: 'loading' | 'ready' | 'error' | null = null;
              if (status?.error) nextStatus = 'error';
              else if (status?.ready) nextStatus = 'ready';
              else if (status?.loading) nextStatus = 'loading';

              if (!nextStatus || nextLoadStatusRef.current === nextStatus) return;
              nextLoadStatusRef.current = nextStatus;

              // Some runtimes may invoke this callback during render;
              // defer state updates to avoid React's setState-in-render warning.
              queueMicrotask(() => {
                setLoadStatus((prev) => (prev === nextStatus ? prev : nextStatus));
              });
            }}
          >
            {/* Synchronizes input adjustments directly to the runtime */}
            <FaceInputSync
              adjustments={adjustments}
              defaultAnimationId={defaultAnimationId}
              onAutoRootBounds={onAutoRootBounds}
              autoBoundsTrigger={autoBoundsTrigger}
              onStatusReady={() => {
                if (nextLoadStatusRef.current !== 'ready') {
                  nextLoadStatusRef.current = 'ready';
                  queueMicrotask(() => {
                    setLoadStatus('ready');
                  });
                }
              }}
            />

            {/* 3D WebGL Canvas */}
            <div className={`relative w-full h-full ${canvasBgClass} overflow-hidden`}>
              <CustomRuntimeFace className="absolute inset-0 w-full h-full block" />
              <div className={`absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-white/10 mix-blend-overlay pointer-events-none ${overlayRadiusClass}`} />
            </div>
          </VizijRuntimeProvider>
        </VizijErrorBoundary>

        {/* Error Fallback Overlay */}
        {loadStatus === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 text-slate-300 p-4 text-center pointer-events-none z-20">
            <span className="text-xl mb-1">🤖</span>
            <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 font-mono">Unable to load face</span>
            <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 font-mono mt-1">Please refresh the page</span>
          </div>
        )}
      </div>
    </div>
  );
});

export const ViziJRobotFace = VizijSceneViewer;
