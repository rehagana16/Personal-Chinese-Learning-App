import {
  ACESFilmicToneMapping, AnimationClip, AnimationMixer, Box3, Color, Group, LoopOnce, Mesh,
  MeshStandardMaterial, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { createAtmosphere, type AtmosphereHandle } from './atmosphere.js';
import { CameraRig, type PanBounds } from './camera-rig.js';
import type { CameraPose } from './world-registry.js';

type CachedModel = { scene: Group; animations: AnimationClip[] };

export type PropFeedback = {
  meshes: readonly string[];
  kind: 'correct' | 'wrong';
  token: number;
};

export type PropVisualState = {
  activeMeshes: ReadonlySet<string>;
  focusedMeshes: ReadonlySet<string>;
  feedback?: PropFeedback | null;
};

export type WorldSceneConfig = {
  glbUrl: string;
  mode: 'cover' | 'map' | 'lesson';
  camera: CameraPose;
  panBounds: PanBounds | null;
  lockedBarriers: ReadonlySet<string>;
  flightMs?: number;
  overlay: HTMLDivElement;
  onLantern?: (quantity: number) => void;
  onHoverMesh?: (meshName: string | null) => void;
};

type SavedMaterial = {
  mat: MeshStandardMaterial;
  color: Color;
  intensity: number;
};

const FEEDBACK_DURATION_MS = 950;
const EMPTY_PROP_STATE: PropVisualState = { activeMeshes: new Set(), focusedMeshes: new Set(), feedback: null };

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
  private readonly tmpBox = new Box3();
  private readonly tmpVec = new Vector3();
  private readonly observer: ResizeObserver;
  private readonly host: HTMLDivElement;
  private overlay: HTMLDivElement | null = null;
  private onLantern: ((quantity: number) => void) | undefined;
  private onHoverMesh: ((meshName: string | null) => void) | undefined;
  private activeUrl: string | null = null;
  private activeModel: CachedModel | null = null;
  private mixer: AnimationMixer | null = null;
  private lanterns: Object3D[] = [];
  private anchors: [HTMLElement, Object3D][] = [];
  private propAnchors: [HTMLElement, Object3D, Vector3][] = [];
  private propTopOffsetCache = new WeakMap<Object3D, Vector3>();
  private actions = new Map<Object3D, HTMLElement>();
  private hovered: Object3D | null = null;
  private propState: PropVisualState = EMPTY_PROP_STATE;
  private activeObjects = new Set<Object3D>();
  private focusedObjects = new Set<Object3D>();
  private feedbackObjects = new Set<Object3D>();
  private feedbackKind: 'correct' | 'wrong' | null = null;
  private feedbackUntil = 0;
  private lastFeedbackToken = 0;
  private animatedProps = new Set<Object3D>();
  private propMaterials = new WeakMap<Object3D, SavedMaterial[]>();
  private propBasePos = new WeakMap<Object3D, Vector3>();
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
    this.onHoverMesh = config.onHoverMesh;
    this.ambientMode = config.mode === 'cover' && !this.reducedMotion;
    this.rig.setMode(config.mode, config.panBounds);
    const token = ++this.loadToken;
    if (this.activeUrl !== config.glbUrl) {
      const loaded = await this.loadGlb(config.glbUrl);
      if (this.disposed || token !== this.loadToken) return;
      this.resetAllPropVisuals();
      this.setHovered(null);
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
      this.resolvePropState();
    } else {
      this.rig.flyTo(config.camera, config.flightMs ?? 650);
    }
    if (this.activeModel) {
      this.atmosphere.setLockedBarriers(this.activeModel.scene, config.lockedBarriers);
    }
    this.refreshBindings();
    this.requestFrame();
  }

  setPropState(state: PropVisualState): void {
    this.propState = state;
    if (state.feedback && state.feedback.token !== this.lastFeedbackToken) {
      this.lastFeedbackToken = state.feedback.token;
      this.feedbackKind = state.feedback.kind;
      this.feedbackUntil = performance.now() + FEEDBACK_DURATION_MS;
    } else if (!state.feedback) {
      this.feedbackKind = null;
      this.feedbackUntil = 0;
    }
    this.resolvePropState();
    this.requestFrame();
  }

  prefetch(glbUrl: string): void {
    void this.loadGlb(glbUrl).catch(() => {});
  }

  refreshBindings(): void {
    if (!this.activeModel || !this.overlay) return;
    this.anchors = [];
    this.propAnchors = [];
    this.actions.clear();
    const root = this.activeModel.scene;
    for (const element of this.overlay.querySelectorAll<HTMLElement>('[data-world-anchor]')) {
      const target = root.getObjectByName(element.dataset.worldAnchor!);
      if (target) this.anchors.push([element, target]);
    }
    for (const element of this.overlay.querySelectorAll<HTMLElement>('[data-world-prop-anchor]')) {
      const names = element.dataset.worldPropAnchor!.split('|').map((s) => s.trim()).filter(Boolean);
      const target = names.map((name) => root.getObjectByName(name)).find((obj): obj is Object3D => obj !== undefined);
      if (target) {
        this.propAnchors.push([element, target, this.getPropTopOffset(target)]);
      } else {
        element.style.visibility = 'hidden';
      }
    }
    for (const element of this.overlay.querySelectorAll<HTMLElement>('[data-world-object]')) {
      for (const name of element.dataset.worldObject!.split('|')) {
        const trimmed = name.trim();
        if (!trimmed) continue;
        const target = root.getObjectByName(trimmed);
        if (target && !this.actions.has(target)) this.actions.set(target, element);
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
    this.resetAllPropVisuals();
    this.hovered = null;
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

  private resolvePropState(): void {
    this.activeObjects.clear();
    this.focusedObjects.clear();
    this.feedbackObjects.clear();
    if (!this.activeModel) return;
    const root = this.activeModel.scene;
    for (const name of this.propState.activeMeshes) {
      const obj = root.getObjectByName(name);
      if (obj) {
        this.activeObjects.add(obj);
        this.animatedProps.add(obj);
      }
    }
    for (const name of this.propState.focusedMeshes) {
      const obj = root.getObjectByName(name);
      if (obj) {
        this.focusedObjects.add(obj);
        this.animatedProps.add(obj);
      }
    }
    if (this.propState.feedback) {
      for (const name of this.propState.feedback.meshes) {
        const obj = root.getObjectByName(name);
        if (obj) {
          this.feedbackObjects.add(obj);
          this.animatedProps.add(obj);
        }
      }
    }
  }

  private getPropTopOffset(obj: Object3D): Vector3 {
    const cached = this.propTopOffsetCache.get(obj);
    if (cached) return cached;
    const basePos = this.propBasePos.get(obj);
    const prevPos = obj.position.clone();
    if (basePos) obj.position.copy(basePos);
    obj.updateWorldMatrix(true, true);
    this.tmpBox.setFromObject(obj);
    obj.getWorldPosition(this.tmpVec);
    const offset = this.tmpBox.isEmpty()
      ? new Vector3(0, 0.35, 0)
      : new Vector3(
        (this.tmpBox.min.x + this.tmpBox.max.x) * 0.5 - this.tmpVec.x,
        Math.max(0.22, this.tmpBox.max.y - this.tmpVec.y + 0.14),
        (this.tmpBox.min.z + this.tmpBox.max.z) * 0.5 - this.tmpVec.z,
      );
    if (basePos) {
      obj.position.copy(prevPos);
      obj.updateWorldMatrix(true, true);
    }
    this.propTopOffsetCache.set(obj, offset);
    return offset;
  }

  private ensurePropTracking(obj: Object3D): { materials: SavedMaterial[]; basePos: Vector3 } {
    let basePos = this.propBasePos.get(obj);
    if (!basePos) {
      basePos = obj.position.clone();
      this.propBasePos.set(obj, basePos);
    }
    let saved = this.propMaterials.get(obj);
    if (!saved) {
      saved = [];
      obj.traverse((child) => {
        if (!(child instanceof Mesh)) return;
        const cloneOne = (mat: Material): Material => {
          if (!(mat instanceof MeshStandardMaterial)) return mat;
          const cloned = mat.userData.__propCloned ? mat : mat.clone();
          cloned.userData.__propCloned = true;
          saved!.push({ mat: cloned, color: cloned.emissive.clone(), intensity: cloned.emissiveIntensity });
          return cloned;
        };
        if (Array.isArray(child.material)) {
          child.material = child.material.map(cloneOne);
        } else if (child.material) {
          child.material = cloneOne(child.material);
        }
      });
      this.propMaterials.set(obj, saved);
    }
    return { materials: saved, basePos };
  }

  private restoreProp(obj: Object3D): void {
    const saved = this.propMaterials.get(obj);
    if (saved) {
      for (const entry of saved) {
        entry.mat.emissive.copy(entry.color);
        entry.mat.emissiveIntensity = entry.intensity;
      }
    }
    const basePos = this.propBasePos.get(obj);
    if (basePos) obj.position.copy(basePos);
  }

  private resetAllPropVisuals(): void {
    for (const obj of this.animatedProps) {
      this.restoreProp(obj);
    }
    this.animatedProps.clear();
    this.activeObjects.clear();
    this.focusedObjects.clear();
    this.feedbackObjects.clear();
  }

  private updatePropVisuals(now: number): boolean {
    if (!this.animatedProps.size) return false;
    const feedbackActive = this.feedbackKind !== null && now < this.feedbackUntil && this.feedbackObjects.size > 0;
    let keepRunning = feedbackActive;
    const toRemove: Object3D[] = [];

    for (const obj of this.animatedProps) {
      const isFeedback = feedbackActive && this.feedbackObjects.has(obj);
      const isFocused = this.focusedObjects.has(obj) || obj === this.hovered;
      const isActive = this.activeObjects.has(obj);

      if (!isFeedback && !isFocused && !isActive) {
        this.restoreProp(obj);
        toRemove.push(obj);
        continue;
      }

      const { materials, basePos } = this.ensurePropTracking(obj);
      let emissiveHex = 0xf2b44d;
      let targetIntensity = 0;
      let targetY = basePos.y;
      let targetX = basePos.x;

      if (isFeedback) {
        const progress = Math.min(1, Math.max(0, 1 - (this.feedbackUntil - now) / FEEDBACK_DURATION_MS));
        const env = Math.sin(progress * Math.PI);
        if (this.feedbackKind === 'correct') {
          emissiveHex = 0x4de0a4;
          targetIntensity = 0.52 * env;
          if (!this.reducedMotion) targetY = basePos.y + 0.16 * env;
        } else {
          emissiveHex = 0xf06558;
          targetIntensity = 0.48 * env;
          if (!this.reducedMotion) targetX = basePos.x + Math.sin(progress * Math.PI * 5) * 0.055 * (1 - progress);
        }
      } else if (isFocused) {
        emissiveHex = 0xffc864;
        targetIntensity = 0.38;
        if (!this.reducedMotion) targetY = basePos.y + 0.09;
      } else if (isActive) {
        emissiveHex = 0xf2b44d;
        if (this.reducedMotion) {
          targetIntensity = 0.15;
        } else {
          targetIntensity = 0.10 + 0.09 * (0.5 + 0.5 * Math.sin(now * 0.0028));
          keepRunning = true;
        }
      }

      for (const entry of materials) {
        entry.mat.emissive.setHex(emissiveHex);
        entry.mat.emissiveIntensity = Math.max(entry.intensity, targetIntensity);
      }

      if (this.reducedMotion || isFeedback) {
        obj.position.set(targetX, targetY, basePos.z);
      } else {
        const nextX = obj.position.x + (targetX - obj.position.x) * 0.24;
        const nextY = obj.position.y + (targetY - obj.position.y) * 0.24;
        obj.position.set(nextX, nextY, basePos.z);
        if (Math.abs(targetY - nextY) > 0.002 || Math.abs(targetX - nextX) > 0.002) {
          keepRunning = true;
        }
      }
    }

    for (const obj of toRemove) this.animatedProps.delete(obj);
    return keepRunning;
  }

  private setHovered(nextTarget: Object3D | null): void {
    if (nextTarget === this.hovered) return;
    if (this.hovered) this.animatedProps.add(this.hovered);
    this.hovered = nextTarget;
    if (nextTarget) this.animatedProps.add(nextTarget);
    this.onHoverMesh?.(nextTarget ? nextTarget.name : null);
    this.requestFrame();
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
    const propsMoving = this.updatePropVisuals(time);
    const rigActive = this.rig.update(time, dt);
    this.renderer.render(this.scene, this.rig.camera);
    this.projectAnchors();
    if (rigActive || propsMoving || time < this.activeUntil) {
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

    if (!this.propAnchors.length) return;
    const bounds = this.rig.getStageBounds();
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    for (const [element, object, topOffset] of this.propAnchors) {
      object.getWorldPosition(this.projected).add(topOffset).project(this.rig.camera);
      const inFront = this.projected.z >= -1 && this.projected.z <= 1;
      if (!inFront) {
        element.style.visibility = 'hidden';
        continue;
      }
      const w = Math.max(element.offsetWidth || 120, 64);
      const h = Math.max(element.offsetHeight || 40, 36);
      const halfW = w * 0.5;
      const minX = bounds.left + halfW + 4;
      const maxX = Math.max(minX, bounds.right - halfW - 4);
      const minY = bounds.top + h + 4;
      const maxY = Math.max(minY, bounds.bottom - 6);
      let x = Math.max(minX, Math.min(maxX, (this.projected.x * 0.5 + 0.5) * width));
      let y = Math.max(minY, Math.min(maxY, (-this.projected.y * 0.5 + 0.5) * height));

      // Candidate-row overlap solver so even 4+ horizontal props on 360px mobile never collide.
      const stepY = h + 6;
      const overlapsPlaced = (cy: number) => placed.some((p) =>
        Math.abs(p.x - x) < (p.w + w) * 0.5 + 6 && Math.abs(p.y - cy) < (p.h + h) * 0.5 + 4,
      );
      if (overlapsPlaced(y)) {
        const candidates = [
          y - stepY, y + stepY, y - stepY * 2, y + stepY * 2, y - stepY * 3, y + stepY * 3,
        ].filter((cy) => cy >= minY && cy <= maxY);
        const free = candidates.find((cy) => !overlapsPlaced(cy));
        if (free !== undefined) y = free;
      }
      placed.push({ x, y, w, h });
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
      element.style.visibility = 'visible';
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
    this.setHovered(nextTarget);
  };
}
