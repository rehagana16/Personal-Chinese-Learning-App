import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { PropVisualState, WorldEngine, WorldSceneConfig } from './world-engine.js';

type WorldController = {
  ready: boolean;
  transitioning: boolean;
  configure: (config: Omit<WorldSceneConfig, 'overlay'>) => void;
  setPropState: (state: PropVisualState) => void;
  refreshBindings: () => void;
  prefetch: (url: string) => void;
  activateLantern: (quantity: number) => void;
  overlayRef: React.RefObject<HTMLDivElement | null>;
};

const WorldCtx = createContext<WorldController | null>(null);

export function WorldStage({ children }: { children: ReactNode }): React.JSX.Element {
  const canvasHost = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<WorldEngine | null>(null);
  const lastConfig = useRef<Omit<WorldSceneConfig, 'overlay'> | null>(null);
  const lastPropState = useRef<PropVisualState | null>(null);
  const lastUrl = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  const apply = (engine: WorldEngine, cfg: Omit<WorldSceneConfig, 'overlay'>) => {
    if (!overlayRef.current) return;
    const swapped = lastUrl.current !== null && lastUrl.current !== cfg.glbUrl;
    lastUrl.current = cfg.glbUrl;
    if (swapped) setTransitioning(true);
    void engine.applyConfig({ ...cfg, overlay: overlayRef.current }).then(() => {
      if (lastPropState.current) engine.setPropState(lastPropState.current);
      setReady(true);
      if (swapped) {
        window.setTimeout(() => setTransitioning(false), 220);
      }
    }).catch(() => {
      setReady(false);
      setTransitioning(false);
    });
  };

  useEffect(() => {
    let cancelled = false;
    const host = canvasHost.current;
    if (!host || typeof window.WebGL2RenderingContext === 'undefined') return;
    const onLost = () => setReady(false);
    const onRestored = () => {
      if (engineRef.current && lastConfig.current) apply(engineRef.current, lastConfig.current);
    };
    host.addEventListener('webglcontextlost', onLost, true);
    host.addEventListener('webglcontextrestored', onRestored, true);
    void import('./world-engine.js').then(({ WorldEngine }) => {
      if (cancelled || !host) return;
      const engine = WorldEngine.create(host);
      if (!engine) { setReady(false); return; }
      engineRef.current = engine;
      if (lastConfig.current) apply(engine, lastConfig.current);
    }).catch(() => { if (!cancelled) setReady(false); });
    return () => {
      cancelled = true;
      host.removeEventListener('webglcontextlost', onLost, true);
      host.removeEventListener('webglcontextrestored', onRestored, true);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const controller = useMemo<WorldController>(() => ({
    ready,
    transitioning,
    overlayRef,
    configure(cfg) {
      lastConfig.current = cfg;
      if (engineRef.current) apply(engineRef.current, cfg);
    },
    setPropState(state) {
      lastPropState.current = state;
      engineRef.current?.setPropState(state);
    },
    refreshBindings() { engineRef.current?.refreshBindings(); },
    prefetch(url) { engineRef.current?.prefetch(url); },
    activateLantern(quantity) { engineRef.current?.activateLantern(quantity); },
  }), [ready, transitioning]);

  return (
    <WorldCtx.Provider value={controller}>
      <div className="world-stage" data-world={ready ? 'live' : 'fallback'}>
        <div className="world-canvas-host" ref={canvasHost} aria-hidden="true" />
        <div className={`world-mist-veil${transitioning ? ' active' : ''}`} aria-hidden="true" />
        <div className="world-overlay-layer" ref={overlayRef}>
          {children}
        </div>
      </div>
    </WorldCtx.Provider>
  );
}

export function useWorldStage(): WorldController {
  const ctx = useContext(WorldCtx);
  if (!ctx) throw new Error('useWorldStage must be used inside WorldStage');
  return ctx;
}

export function useWorldScene(config: Omit<WorldSceneConfig, 'overlay'> | null, deps: readonly unknown[]): void {
  const world = useWorldStage();
  useLayoutEffect(() => {
    if (config) world.configure(config);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useLayoutEffect(() => {
    world.refreshBindings();
  });
}

export function useWorldProps(state: PropVisualState, deps: readonly unknown[]): void {
  const world = useWorldStage();
  useEffect(() => {
    world.setPropState(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, ...deps]);
  useEffect(() => () => {
    world.setPropState({ activeMeshes: new Set(), focusedMeshes: new Set(), feedback: null });
  }, [world]);
}
