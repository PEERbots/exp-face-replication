import { describe, it, expect, vi } from 'vitest';

vi.mock('@vizij/runtime-react', () => ({
  useVizijRuntime: () => ({ ready: true }),
}));

vi.mock('@vizij/render', () => ({
  useVizijStore: () => ({ world: {} }),
}));

import { resolveRuntimeRootId } from '../utils/vizijSceneUtils';
import { applyVizijInputs } from './useVizijInputSync';

describe('useVizijInputSync', () => {
  it('steps the runtime twice when adjustments are empty and not running self-paced', () => {
    const step = vi.fn();
    const setInput = vi.fn();
    const runtime = {
      ready: true,
      running: false,
      setInput,
      step,
    };

    applyVizijInputs(runtime, {});

    expect(setInput).not.toHaveBeenCalled();
    expect(step).toHaveBeenCalledTimes(2);
  });

  it('skips manual step(0) calls when runtime is already running self-paced (e.g. autostart)', () => {
    const step = vi.fn();
    const setInput = vi.fn();
    const runtime = {
      ready: true,
      running: true,
      setInput,
      step,
    };

    applyVizijInputs(runtime, { 'rig/test/path': 0.8 });

    expect(setInput).toHaveBeenCalledWith('rig/test/path', { float: 0.8 });
    expect(step).not.toHaveBeenCalled();
  });

  it('safely handles Wasm traps in step or setInput without throwing uncaught exceptions', () => {
    const runtime = {
      ready: true,
      running: false,
      setInput: vi.fn(() => {
        const err = new Error('unreachable');
        err.name = 'RuntimeError';
        throw err;
      }),
      step: vi.fn(() => {
        const err = new Error('unreachable');
        err.name = 'RuntimeError';
        throw err;
      }),
    };

    expect(() => {
      applyVizijInputs(runtime, { 'rig/test/path': 0.5 });
    }).not.toThrow();
  });

  it('applies provided inputs and still steps the runtime when not running', () => {
    const step = vi.fn();
    const setInput = vi.fn();
    const runtime = {
      ready: true,
      running: false,
      setInput,
      step,
    };

    applyVizijInputs(runtime, {
      'rig/test/path': 0.5,
    });

    expect(setInput).toHaveBeenCalledWith('rig/test/path', { float: 0.5 });
    expect(step).toHaveBeenCalledTimes(1);
  });

  it('matches the current runtime namespace instead of guessing from the shared global world', () => {
    const world = {
      'vizij-blue_eyes/root': { type: 'group', name: 'Scene' },
      'vizij-baseline/root': { type: 'group', name: 'Scene' },
    };

    expect(resolveRuntimeRootId(undefined, world, 'vizij-baseline')).toBe('vizij-baseline/root');
  });

  it('accepts namespaced root ids even when the world entry is not a typical group record', () => {
    const world = {
      'vizij-blue_eyes/root': { type: 'mesh', name: 'Scene' },
      'vizij-baseline/root': { type: 'object', name: 'root' },
    };

    expect(resolveRuntimeRootId(undefined, world, 'vizij-baseline')).toBe('vizij-baseline/root');
  });
});
