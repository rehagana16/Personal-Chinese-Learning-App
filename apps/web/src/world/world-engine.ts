import {
  ACESFilmicToneMapping, AnimationClip, AnimationMixer, Color, Group, LoopOnce, Mesh,
  MeshStandardMaterial, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { createAtmosphere, type AtmosphereHandle } from './atmosphere.js';
import { CameraRig, type PanBounds } from './camera-rig.js';
import type { CameraPose } from './world-registry.js';

type CachedModel = { scene: Group; animations: AnimationClip[] };

export type WorldSceneConfig = {
  glbUrl: string;
  mode: 'cover' | 'map' | 'lesson';
  camera: CameraPose;
  panBounds: PanBounds | null;
  lockedBarriers: ReadonlySet<string>;
  flightMs?: number;
  overlay: HTMLDivElement;
  onLantern?: (quantity: number) => void;
};

function disposeGroup(group: Group): void {
  const materials = new Set<Material>();
  group.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    for (const mat of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(mat);
    }
  });
  for (const mat of materials) mat.dispose();
}

export class WorldEngine {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly rig: CameraRig;
  private readonly atmosphere: AtmosphereHandle;
  private readonly loader = new GLTFLoader();
  private readonly draco = new DRACOLoader();
  private readonly cache = new Map<string, Promise<CachedModel>>();
  private readonly raycaster = new Raycaster();
  private readonly projected = new Vector3();
  private readonly observer: ResizeObserver;
  private readonly host: HTMLDivElement;
  private overlay: HTMLDivElement | null = null;
  private onLantern: ((quantity: number) => void) | undefined;
  private activeUrl: string | null = null;
  private activeModel: CachedModel | null = null;
  private mixer: AnimationMixer | null = null;
  private lanterns: Object3D[] = [];
  private anchors: [HTMLElement, Object3D][] = [];
  private actions = new Map<Object3D, HTMLElement>();
  private hovered: Object3D | null = null;
  private hoveredOrig = new Map<MeshStandardMaterial, { color: Color; intensity: number }>();
  private pointerStart: { id: number; x: number; y: number } | undefined;
  private frame = 0;
  private lastTime = 0;
  private activeUntil = 0;
  private ambientMode = false;
  private loadToken = 0;
  private disposed = false;
  private reducedMotion = false;
  private marketVisible = { keys: true, goods: true };

  static create(host: HTMLDivElement): WorldEngine | null {
    if (typeof window.WebGL2RenderingContext === 'undefined') return null;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!context) return null;
    return new WorldEngine(host, canvas, context);
  }

  private constructor(host: HTMLDivElement, canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
    this.host = host;
    this.reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer = new WebGLRenderer({ canvas, context, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    host.append(canvas);
    canvas.style.touchAction = 'none';

    this.draco.setDecoderPath('/draco/');
    this.loader.setDRACOLoader(this.draco);

    this.atmosphere = createAtmosphere(this.scene, this.reducedMotion);
    this.rig = new CameraRig(canvas, this.reducedMotion);
    this.rig.orbit.addEventListener('start', () => { this.rig.cancelFlight(); this.requestFrame(); });
    this.rig.orbit.addEventListener('change', () => this.requestFrame());

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointermove', this.handlePointerMove);

    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(host);
    this.resize();
  }

  async applyConfig(config: WorldSceneConfig): Promise<void> {
    this.overlay = config.overlay;
    this.onLantern = config.onLantern;
    this.ambientMode = config.mode === 'cover' && !this.reducedMotion;
    this.rig.setMode(config.mode, config.panBounds);
    const token = ++this.loadToken;
    if (this.activeUrl !== config.glbUrl) {
      const loaded = await this.loadGlb(config.glbUrl);
      if (this.disposed || token !== this.loadToken) return;
      this.clearHover();
      if (this.activeModel) this.scene.remove(this.activeModel.scene);
      if (this.mixer) this.mixer.stopAllAction();
      this.activeModel = loaded;
      this.activeUrl = config.glbUrl;
      this.scene.add(loaded.scene);
      this.mixer = new AnimationMixer(loaded.scene);
      this.lanterns = [1, 2, 3]
        .map((i) => loaded.scene.getObjectByName(`Lantern_0${i}`))
        .filter((item): item is Object3D => item !== undefined);
      this.rig.flyTo(config.camera, 0);
    } else {
      this.rig.flyTo(config.camera, config.flightMs ?? 650);
    }
    if (this.activeModel) {
      this.atmosphere.setLockedBarriers(this.activeModel.scene, config.lockedBarriers);
    }
    this.refreshBindings();
    this.requestFrame();
  }

  prefetch(glbUrl: string): void {
    void this.loadGlb(glbUrl).catch(() => {});
  }

  refreshBindings(): void {
    if (!this.activeModel || !this.overlay) return;
    this.anchors = [];
    this.actions.clear();
    const root = this.activeModel.scene;
    for (const element of this.overlay.querySelectorAll<HTMLElement>('[data-world-anchor]')) {
      const target = root.getObjectByName(element.dataset.worldAnchor!);
      if (target) this.anchors.push([element, target]);
    }
    for (const element of this.overlay.querySelectorAll<HTMLElement>('[data-world-object]')) {
      for (const name of element.dataset.worldObject!.split('|')) {
        const target = root.getObjectByName(name);
        if (target) this.actions.set(target, element);
      }
    }
    // Preserve Market legacy visibility toggles while Region 3 uses fallback GLB.
    const marketKeys = ['MarketPrice3', 'MarketPrice5', 'MarketPrice8'].map((n) => root.getObjectByName(n));
    const marketGoods = ['MarketMilk', 'MarketBread', 'MarketCup', 'MarketLabels'].map((n) => root.getObjectByName(n));
    if (marketKeys.every(Boolean) && marketGoods.every(Boolean)) {
      const keys = marketKeys.some((obj) => this.actions.has(obj!));
      const goods = marketGoods.some((obj) => this.actions.has(obj!));
      if (keys !== this.marketVisible.keys || goods !== this.marketVisible.goods) {
        this.marketVisible = { keys, goods };
        for (const obj of marketKeys) obj!.visible = keys || !goods;
        for (const obj of marketGoods) obj!.visible = goods || !keys;
      }
    }
    this.projectAnchors();
  }

  activateLantern(quantity: number): void {
    if (this.reducedMotion || !this.activeModel || !this.mixer) return;
    const clip = this.activeModel.animations.find(({ name }) => name === `Lantern_0${quantity}_activate`);
    if (!clip) return;
    this.mixer.clipAction(clip).reset().setLoop(LoopOnce, 1).play();
    this.activeUntil = performance.now() + Math.max(750, clip.duration * 1000 + 100);
    this.requestFrame();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.clearHover();
    this.rig.dispose();
    this.atmosphere.dispose();
    this.draco.dispose();
    for (const promise of this.cache.values()) {
      void promise.then((entry) => disposeGroup(entry.scene)).catch(() => {});
    }
    this.cache.clear();
    canvas.remove();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private loadGlb(url: string): Promise<CachedModel> {
    const existing = this.cache.get(url);
    if (existing) return existing;
    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('Could not load 3D world asset');
        return res.arrayBuffer();
      })
      .then((buf) => this.loader.parseAsync(buf, ''))
      .then((gltf) => ({ scene: gltf.scene, animations: gltf.animations }));
    this.cache.set(url, promise);
    promise.catch(() => this.cache.delete(url));
    return promise;
  }

  private resize = (): void => {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.renderer.setSize(width, height, false);
    this.rig.setViewport(width, height);
    this.projectAnchors();
    this.requestFrame();
  };

  private requestFrame(): void {
    if (this.disposed || this.frame) return;
    this.frame = requestAnimationFrame(this.renderFrame);
  }

  private renderFrame = (time: number): void => {
    this.frame = 0;
    if (this.disposed) return;
    const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.1) : 0.016;
    this.lastTime = time;
    if (this.mixer && time < this.activeUntil) this.mixer.update(dt);
    if (this.ambientMode) this.atmosphere.update(time / 1000);
    const rigActive = this.rig.update(time, dt);
    this.renderer.render(this.scene, this.rig.camera);
    this.projectAnchors();
    if (rigActive || time < this.activeUntil) {
      this.requestFrame();
    } else {
      this.lastTime = 0;
    }
  };

  private projectAnchors(): void {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height) return;
    for (const [element, object] of this.anchors) {
      object.getWorldPosition(this.projected).project(this.rig.camera);
      const visible = this.projected.z >= -1 && this.projected.z <= 1
        && this.projected.x >= -1.02 && this.projected.x <= 1.02
        && this.projected.y >= -1.02 && this.projected.y <= 1.02;
      element.style.left = `${(this.projected.x * 0.5 + 0.5) * width}px`;
      element.style.top = `${(-this.projected.y * 0.5 + 0.5) * height}px`;
      element.style.visibility = visible ? 'visible' : 'hidden';
    }
  }

  private raycastHit(clientX: number, clientY: number): { target: Object3D; action?: HTMLElement; quantity?: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const point = new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((clientY - rect.top) / rect.height) * 2,
    );
    this.raycaster.near = this.rig.camera.near;
    this.raycaster.setFromCamera(point, this.rig.camera);
    const targets = [...this.actions.keys(), ...(this.onLantern ? this.lanterns : [])];
    if (!targets.length) return null;
    let hit = this.raycaster.intersectObjects(targets, true)[0]?.object;
    while (hit) {
      const action = this.actions.get(hit);
      if (action) return { target: hit, action };
      const q = hit.userData.quantity;
      if (this.onLantern && (q === 1 || q === 2 || q === 3)) return { target: hit, quantity: q };
      hit = hit.parent ?? undefined;
    }
    return null;
  }

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };

  private handlePointerUp = (event: PointerEvent): void => {
    const start = this.pointerStart;
    this.pointerStart = undefined;
    if (!start || start.id !== event.pointerId || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 7) return;
    const hit = this.raycastHit(event.clientX, event.clientY);
    if (!hit) return;
    if (hit.action) {
      hit.action.querySelector<HTMLElement>('button:enabled, input[type="radio"]:enabled, summary')?.click();
      return;
    }
    if (hit.quantity && this.onLantern) this.onLantern(hit.quantity);
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const hit = this.raycastHit(event.clientX, event.clientY);
    const nextTarget = hit?.target ?? null;
    this.renderer.domElement.style.cursor = nextTarget ? 'pointer' : 'grab';
    if (nextTarget === this.hovered) return;
    this.clearHover();
    if (!nextTarget) { this.requestFrame(); return; }
    this.hovered = nextTarget;
    nextTarget.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      for (const mat of Array.isArray(child.material) ? child.material : [child.material]) {
        if (!(mat instanceof MeshStandardMaterial) || this.hoveredOrig.has(mat)) continue;
        this.hoveredOrig.set(mat, { color: mat.emissive.clone(), intensity: mat.emissiveIntensity });
        mat.emissive.setHex(0xffb54d);
        mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 0.28);
      }
    });
    this.requestFrame();
  };

  private clearHover(): void {
    for (const [mat, saved] of this.hoveredOrig) {
      mat.emissive.copy(saved.color);
      mat.emissiveIntensity = saved.intensity;
    }
    this.hoveredOrig.clear();
    this.hovered = null;
  }
}
