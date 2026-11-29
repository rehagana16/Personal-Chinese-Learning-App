import {
  AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight,
  FogExp2, Group, HemisphereLight, Points, PointsMaterial, Scene, type Object3D,
} from 'three';

export type AtmosphereHandle = {
  update: (timeSeconds: number) => void;
  setLockedBarriers: (root: Object3D, lockedNames: ReadonlySet<string>) => void;
  dispose: () => void;
};

export function createAtmosphere(scene: Scene, reducedMotion: boolean): AtmosphereHandle {
  scene.background = new Color(0x0c1b1d);
  scene.fog = new FogExp2(0x0c1b1d, 0.0145);

  const hemi = new HemisphereLight(0xd8efff, 0xc79e6a, 1.95);
  const ambient = new AmbientLight(0xffecd4, 0.34);
  const sun = new DirectionalLight(0xffdfb0, 2.85);
  sun.position.set(-6, 12, 7);
  const rim = new DirectionalLight(0x9ee0f5, 1.35);
  rim.position.set(8, 7, -9);
  scene.add(hemi, ambient, sun, rim);

  // Subtle floating warm lantern sparks above the valley.
  const count = reducedMotion ? 0 : 42;
  const group = new Group();
  let points: Points | null = null;
  let baseY: Float32Array | null = null;
  if (count > 0) {
    const positions = new Float32Array(count * 3);
    baseY = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // Deterministic golden-angle spread so renders stay repeatable.
      const angle = i * 2.39996323;
      const radius = 2.2 + Math.sqrt(i / count) * 11.5;
      positions[i * 3] = Math.cos(angle) * radius;
      const y = 1.2 + (i % 7) * 0.42;
      positions[i * 3 + 1] = y;
      baseY[i] = y;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    const material = new PointsMaterial({
      color: 0xffc66d,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    points = new Points(geometry, material);
    group.add(points);
    scene.add(group);
  }

  return {
    update(timeSeconds: number) {
      if (!points || !baseY) return;
      const attr = points.geometry.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < baseY.length; i++) {
        attr.setY(i, baseY[i]! + Math.sin(timeSeconds * 0.9 + i * 0.7) * 0.24);
      }
      attr.needsUpdate = true;
    },
    setLockedBarriers(root: Object3D, lockedNames: ReadonlySet<string>) {
      root.traverse((obj) => {
        if (!obj.name.startsWith('Barrier_')) return;
        obj.visible = lockedNames.has(obj.name);
      });
    },
    dispose() {
      if (points) {
        points.geometry.dispose();
        (points.material as PointsMaterial).dispose();
      }
      scene.remove(group, hemi, ambient, sun, rim);
    },
  };
}
