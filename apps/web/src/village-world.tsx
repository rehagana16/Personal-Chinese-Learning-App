import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { mountVillage, VillageView } from './village-renderer.js';

type Stop = {
  view: VillageView; overlay: HTMLDivElement; play: (quantity: number) => void; ready: (value: boolean) => void;
};

// The canvas follows the route's layout slot. One renderer owns the loaded model across travel.
function createVillage() {
  const host = document.createElement('div');
  host.className = 'village-canvas';
  host.setAttribute('aria-hidden', 'true');
  let stop: Stop | null = null;
  let renderer: Awaited<ReturnType<typeof mountVillage>> = null;
  let loading: AbortController | null = null;
  let contextLost = false;
  const lose = () => { contextLost = true; stop?.ready(false); };
  const focus = () => {
    if (!renderer || !stop) return;
    renderer.focus(stop.view, stop.overlay, stop.play);
    stop.ready(!contextLost);
  };
  const restore = () => { contextLost = false; queueMicrotask(focus); };
  return {
    attach(slot: HTMLDivElement, next: Stop) {
      stop = next;
      slot.prepend(host);
      host.addEventListener('webglcontextlost', lose, true);
      host.addEventListener('webglcontextrestored', restore, true);
      if (renderer) focus();
      else if (!loading && typeof window.WebGL2RenderingContext !== 'undefined') {
        const controller = new AbortController();
        loading = controller;
        void import('./village-renderer.js').then(async ({ mountVillage }) => {
          if (controller.signal.aborted) return;
          const scene = await mountVillage(host, next.overlay, next.view, controller.signal, next.play);
          if (controller.signal.aborted) { scene?.dispose(); return; }
          renderer = scene;
          focus();
        }).catch(() => { if (!controller.signal.aborted) stop?.ready(false); })
          .finally(() => { if (loading === controller) loading = null; });
      }
      return () => {
        if (stop !== next) return;
        stop = null;
        host.remove();
      };
    },
    refresh() { renderer?.refresh(); },
    activate(quantity: number) { renderer?.activate(quantity); },
    dispose() {
      loading?.abort();
      loading = null;
      host.removeEventListener('webglcontextlost', lose, true);
      host.removeEventListener('webglcontextrestored', restore, true);
      renderer?.dispose();
      renderer = null;
      contextLost = false;
      host.remove();
    },
  };
}

const WorldContext = createContext<ReturnType<typeof createVillage> | null>(null);

export function VillageProvider({ children }: { children: ReactNode }) {
  const [village] = useState(createVillage);
  useLayoutEffect(() => () => village.dispose(), [village]);
  return <WorldContext.Provider value={village}>{children}</WorldContext.Provider>;
}

type Props = { children?: ReactNode; scene?: VillageView; camera?: VillageView; activeLantern?: { quantity: number }; onLantern?: (quantity: number) => void };
export function VillageWorld(props: Props) {
  const village = useContext(WorldContext);
  return village ? <VillageSlot {...props} village={village} /> : <VillageProvider><VillageWorld {...props} /></VillageProvider>;
}

function VillageSlot({ village, children, scene = 'map', camera = scene, activeLantern, onLantern }: Props & { village: ReturnType<typeof createVillage> }) {
  const slot = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const action = useRef(onLantern);
  useLayoutEffect(() => { action.current = onLantern; }, [onLantern]);
  useLayoutEffect(() => {
    setReady(false);
    return village.attach(slot.current!, { view: camera, overlay: controls.current!, play: (n) => action.current?.(n), ready: setReady });
  }, [village, camera]);
  useLayoutEffect(() => { village.refresh(); }, [village, children, ready]);
  useEffect(() => { if (activeLantern) village.activate(activeLantern.quantity); }, [village, activeLantern, ready]);
  return <div ref={slot} className={`village-world village-${scene}`} data-world={ready ? 'live' : 'fallback'}>
    <div className="village-overlay" ref={controls}>{children}</div>
  </div>;
}
