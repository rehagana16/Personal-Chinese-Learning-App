import { OrthographicCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CameraPose, Vec3 } from './world-registry.js';

export type PanBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type StageBounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type LessonFraming = {
  offsetX: number;
  offsetY: number;
  openWidthFrac: number;
  openHeightFrac: number;
  stageBounds: StageBounds;
};

const DESKTOP_SIDE_PANEL_BREAKPOINT = 900;

export function computeLessonFraming(viewportWidth: number, viewportHeight: number): LessonFraming {
  const width = Math.max(viewportWidth, 1);
  const height = Math.max(viewportHeight, 1);

  if (width >= DESKTOP_SIDE_PANEL_BREAKPOINT) {
    const panelWidth = Math.min(width * 0.4, 464);
    const reservedRight = panelWidth + 24;
    const openWidth = Math.max(width * 0.45, width - reservedRight);
    const openWidthFrac = openWidth / width;
    const centerX = openWidth / 2;
    const xNdc = (2 * centerX) / width - 1;
    return {
      offsetX: -xNdc / 2,
      offsetY: 0,
      openWidthFrac,
      openHeightFrac: 1,
      stageBounds: {
        left: 20,
        right: Math.max(120, width - reservedRight - 14),
        top: 68,
        bottom: Math.max(140, height - 20),
      },
    };
  }

  const topHud = 60;
  const reservedBottom = Math.min(height * 0.46, 360);
  const openBottom = Math.max(topHud + 120, height - reservedBottom);
  const openHeight = Math.max(120, openBottom - topHud);
  const openHeightFrac = Math.max(0.38, openHeight / height);
  const centerY = (topHud + openBottom) / 2;
  const yNdc = 1 - (2 * centerY) / height;
  return {
    offsetX: 0,
    offsetY: yNdc / 2,
    openWidthFrac: 1,
    openHeightFrac,
    stageBounds: {
      left: 14,
      right: Math.max(100, width - 14),
      top: topHud + 4,
      bottom: Math.max(topHud + 100, openBottom - 10),
    },
  };
}

type Flight = {
  startTime: number;
  duration: number;
  fromTarget: Vector3;
  toTarget: Vector3;
  fromOffset: Vector3;
  toOffset: Vector3;
  fromSpan: number;
  toSpan: number;
  nearMargin?: number;
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class CameraRig {
  readonly camera: OrthographicCamera;
  readonly orbit: OrbitControls;
  private mode: 'cover' | 'map' | 'lesson' = 'cover';
  private span = 15;
  private nearMargin?: number;
  private flight: Flight | null = null;
  private bounds: PanBounds | null = null;
  private autoOrbit = false;
  private width = 1;
  private height = 1;
  private reducedMotion = false;

  constructor(canvas: HTMLCanvasElement, reducedMotion: boolean) {
    this.reducedMotion = reducedMotion;
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    this.orbit = new OrbitControls(this.camera, canvas);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.08;
    this.orbit.enableZoom = true;
    this.orbit.minZoom = 0.78;
    this.orbit.maxZoom = 1.65;
    this.orbit.minPolarAngle = 0.52;
    this.orbit.maxPolarAngle = 1.24;
    this.orbit.screenSpacePanning = false;
  }

  setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  setViewport(width: number, height: number): void {
    this.width = Math.max(width, 1);
    this.height = Math.max(height, 1);
    this.applyFrustum();
  }

  getStageBounds(): StageBounds {
    if (this.mode === 'lesson') {
      return computeLessonFraming(this.width, this.height).stageBounds;
    }
    return {
      left: 16,
      right: Math.max(100, this.width - 16),
      top: 64,
      bottom: Math.max(120, this.height - 16),
    };
  }

  setMode(mode: 'cover' | 'map' | 'lesson', bounds: PanBounds | null): void {
    this.mode = mode;
    this.autoOrbit = mode === 'cover' && !this.reducedMotion;
    this.bounds = mode === 'map' ? bounds : null;
    this.orbit.enablePan = mode === 'map';
    this.orbit.enableRotate = mode !== 'cover';
    this.orbit.enableZoom = mode === 'map';
    if (mode === 'lesson') {
      this.camera.zoom = 1;
      this.orbit.minPolarAngle = 0.72;
      this.orbit.maxPolarAngle = 1.24;
    } else {
      this.orbit.minPolarAngle = 0.52;
      this.orbit.maxPolarAngle = 1.22;
    }
    this.applyFrustum();
  }

  flyTo(pose: CameraPose, durationMs = 680): void {
    const toTarget = new Vector3(...pose.target);
    const toOffset = new Vector3(...pose.offset);
    if (this.reducedMotion || durationMs <= 0) {
      this.flight = null;
      this.orbit.target.copy(toTarget);
      this.camera.position.copy(toTarget).add(toOffset);
      this.camera.zoom = 1;
      this.span = pose.span;
      this.nearMargin = pose.nearMargin;
      this.applyNear(toOffset.length());
      this.applyFrustum();
      this.orbit.update();
      return;
    }
    const currentOffset = this.camera.position.clone().sub(this.orbit.target);
    this.flight = {
      startTime: performance.now(),
      duration: durationMs,
      fromTarget: this.orbit.target.clone(),
      toTarget,
      fromOffset: currentOffset.lengthSq() > 0.01 ? currentOffset : toOffset.clone(),
      toOffset,
      fromSpan: this.span / Math.max(this.camera.zoom, 0.25),
      toSpan: pose.span,
      nearMargin: pose.nearMargin,
    };
    this.camera.zoom = 1;
  }

  cancelFlight(): void {
    this.flight = null;
  }

  update(now: number, dtSeconds: number): boolean {
    let moving = false;
    if (this.flight) {
      const raw = Math.min(1, (now - this.flight.startTime) / this.flight.duration);
      const t = easeInOutCubic(raw);
      this.orbit.target.lerpVectors(this.flight.fromTarget, this.flight.toTarget, t);
      const offset = new Vector3().lerpVectors(this.flight.fromOffset, this.flight.toOffset, t);
      this.camera.position.copy(this.orbit.target).add(offset);
      this.span = this.flight.fromSpan + (this.flight.toSpan - this.flight.fromSpan) * t;
      this.nearMargin = t > 0.7 ? this.flight.nearMargin : undefined;
      this.applyNear(offset.length());
      this.applyFrustum();
      if (raw >= 1) this.flight = null;
      moving = true;
    } else if (this.autoOrbit) {
      const angle = dtSeconds * 0.085;
      const offset = this.camera.position.clone().sub(this.orbit.target);
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const nx = offset.x * cosA - offset.z * sinA;
      const nz = offset.x * sinA + offset.z * cosA;
      offset.x = nx;
      offset.z = nz;
      this.camera.position.copy(this.orbit.target).add(offset);
      moving = true;
    }

    if (this.bounds && !this.flight) {
      const prevX = this.orbit.target.x;
      const prevZ = this.orbit.target.z;
      const clampedX = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, prevX));
      const clampedZ = Math.max(this.bounds.minZ, Math.min(this.bounds.maxZ, prevZ));
      if (clampedX !== prevX || clampedZ !== prevZ) {
        const dx = clampedX - prevX;
        const dz = clampedZ - prevZ;
        this.orbit.target.x = clampedX;
        this.orbit.target.z = clampedZ;
        this.camera.position.x += dx;
        this.camera.position.z += dz;
        moving = true;
      }
    }

    const damped = this.orbit.update();
    return moving || damped;
  }

  dispose(): void {
    this.orbit.dispose();
  }

  private applyNear(distance: number): void {
    this.camera.near = this.nearMargin !== undefined ? Math.max(0.1, distance - this.nearMargin) : 0.1;
  }

  private applyFrustum(): void {
    const aspect = this.width / this.height;
    let baseHeight = this.span / 1.55;
    let minWidth = this.span * 1.05;
    let offsetX = 0;
    let offsetY = 0;

    if (this.mode === 'lesson') {
      const framing = computeLessonFraming(this.width, this.height);
      const heightBoost = Math.min(1.42, 1 / framing.openHeightFrac);
      const widthBoost = Math.min(1.55, 1 / framing.openWidthFrac);
      baseHeight = (this.span / 1.55) * heightBoost;
      minWidth = this.span * 0.94 * widthBoost;
      offsetX = framing.offsetX;
      offsetY = framing.offsetY;
    }

    const height = Math.max(baseHeight, minWidth / aspect);
    const width = height * aspect;
    this.camera.left = -width / 2 + offsetX * width;
    this.camera.right = width / 2 + offsetX * width;
    this.camera.top = height / 2 - offsetY * height;
    this.camera.bottom = -height / 2 - offsetY * height;
    this.camera.updateProjectionMatrix();
  }
}

export function computeUnlockedBounds(points: readonly Vec3[], pad = 3.6): PanBounds | null {
  if (!points.length) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, , z] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
}
