import {
  ACESFilmicToneMapping, AmbientLight, AnimationMixer, DirectionalLight, Group, HemisphereLight,
  LoopOnce, Mesh, OrthographicCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import model from './assets/lantern-courtyard.glb?url';

const views = {
  map: { target: [0, 1, -.3], span: 13.3 },
  listen: { target: [0, .55, .9], span: 10 },
  recognize: { target: [-3.4, .9, -1.8], span: 7 },
  write: { target: [1.4, 1.65, -1.75], span: 8 },
  practice: { target: [0, 1, -.3], span: 13.3 },
  school: { target: [-.9, 1.1, -2.9], span: 5.6 },
  notice: { target: [4.35, 1.46, 1.94], span: 3.9 },
  stall: { target: [-3.75, .95, 2.38], span: 4.8 },
  stock: { target: [-5.96, 1.29, 2.65], span: 3.7 },
  weather: { target: [3.8, .79, -4.8], span: 4.8 },
  rain: { target: [6.75, 1.29, -6.20], span: 3.8 },
  gate: { target: [-6.42, .80, -2.98], span: 4.9 },
  places: { target: [-9.75, 1.29, -3.20], span: 3.8 },
  welcome: { target: [3.85, 1.0, 4.75], span: 4.55 },
  guest: { target: [7.80, 1.29, 4.55], span: 3.8 },
  tea: { target: [-1.65, 1.12, 5.22], span: 4.5 },
  meals: { target: [-5.80, 1.29, 6.40], span: 3.8 },
  garden: { target: [.05, .97, -7.35], span: 4.5 },
  plans: { target: [.05, 1.29, -11.15], span: 3.8 },
  classroom: { target: [4.2, 1.18, 8.2], span: 4.6 },
  studies: { target: [-.20, 1.29, 8.60], span: 3.8 },
  yard: { target: [8.55, 1.03, 7.4], span: 4.6 },
  campus: { target: [12.80, 1.29, 7.60], span: 3.8 },
  workshop: { target: [-7.75, 1.04, .74], span: 4.6 },
  kitchen: { target: [-.90, .91, .04], span: 2.5 },
  clinic: { target: [-5.40, 1.32, -6.70], span: 4.5 },
  care: { target: [-9.80, 1.29, -6.80], span: 3.8 },
  market: { target: [7.3, 1.36, -2.45], span: 4.5 },
  shopping: { target: [11.30, 1.29, -2.65], span: 3.8 },
  station: { target: [7.03, 1.30, 1.45], span: 4.4 },
  trips: { target: [11.10, 1.29, 1.45], span: 3.8 },
} as const;
export type VillageView = keyof typeof views;

function freeScene(group: Group): void {
  const materials = new Set<Material>();
  group.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
    }
  });
  for (const material of materials) material.dispose();
}

export async function mountVillage(
  host: HTMLDivElement,
  overlay: HTMLDivElement,
  view: keyof typeof views,
  signal: AbortSignal,
  onLantern: (quantity: number) => void,
) {
  const context = document.createElement('canvas').getContext('webgl2', { antialias: true, alpha: true });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas: context.canvas as HTMLCanvasElement, context, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const scene = new Scene();
  let modelScene: Group | undefined;
  let disposeView = () => {};
  const dispose = () => {
    disposeView();
    if (modelScene) freeScene(modelScene);
    renderer.domElement.remove();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  try {
    const response = await fetch(model, { signal });
    if (!response.ok) throw new Error('Could not load the village');
    const gltf = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
    modelScene = gltf.scene;
    if (signal.aborted) { dispose(); return null; }
    scene.add(gltf.scene, new HemisphereLight(0xd4ebff, 0xc8a471, 2.05), new AmbientLight(0xffecd4, .35));
    const sun = new DirectionalLight(0xffdfb5, 3);
    sun.position.set(-4, 9, 5);
    scene.add(sun);
    const rim = new DirectionalLight(0xb7e4f8, 1.5);
    rim.position.set(5, 5, -6);
    scene.add(rim);

    const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 80);
    const canvas = renderer.domElement;
    host.append(canvas);
    const orbit = new OrbitControls(camera, canvas);
    canvas.style.touchAction = 'pan-y';
    orbit.enablePan = false;
    orbit.enableZoom = false;
    orbit.minPolarAngle = .84;
    orbit.maxPolarAngle = 1.22;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const mixer = new AnimationMixer(gltf.scene);
    const projected = new Vector3();
    const raycaster = new Raycaster();
    const lanterns = [1, 2, 3].map((i) => gltf.scene.getObjectByName(`Lantern_0${i}`))
      .filter((object): object is Object3D => object !== undefined);
    const marketKeys = ['MarketPrice3', 'MarketPrice5', 'MarketPrice8'].map((name) => gltf.scene.getObjectByName(name)!);
    const marketGoods = ['MarketMilk', 'MarketBread', 'MarketCup', 'MarketLabels'].map((name) => gltf.scene.getObjectByName(name)!);
    let pointerStart: { id: number; x: number; y: number } | undefined;
    let frame = 0;
    let previousFrame = 0;
    let activeUntil = 0;
    let anchors: [HTMLElement, Object3D][] = [];
    let actions = new Map<Object3D, HTMLElement>();

    function render(time: number) {
      frame = 0;
      if (previousFrame) mixer.update(Math.min((time - previousFrame) / 1000, .1));
      renderer.render(scene, camera);
      for (const [element, anchor] of anchors) {
        anchor.getWorldPosition(projected).project(camera);
        element.style.setProperty('--world-x', `${(projected.x + 1) * 50}%`);
        element.style.setProperty('--world-y', `${(1 - projected.y) * 50}%`);
      }
      previousFrame = time < activeUntil ? time : 0;
      if (previousFrame) requestFrame();
    }

    function requestFrame() {
      if (!frame) frame = requestAnimationFrame(render);
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = host;
      if (!width || !height) return;
      const vertical = views[view].span / Math.min(width / height, 1.6);
      camera.left = -vertical * width / height / 2;
      camera.right = -camera.left;
      camera.top = vertical / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      requestFrame();
    }

    function refresh() {
      actions = new Map();
      for (const element of overlay.querySelectorAll<HTMLElement>('[data-world-object]')) {
        for (const name of element.dataset.worldObject!.split('|')) {
          const node = gltf.scene.getObjectByName(name.replaceAll(' ', '_'));
          if (node) actions.set(node, element);
        }
      }
      anchors = [...overlay.querySelectorAll<HTMLElement>('[data-world-anchor]')].flatMap((element) => {
        const node = gltf.scene.getObjectByName(element.dataset.worldAnchor ?? '');
        return node ? [[element, node]] : [];
      });
      // The numbered keys are answers to a spoken quote. Only the shelf card prices the goods.
      const marketTask = view === 'market' && overlay.querySelector<HTMLElement>('.scene-question')?.dataset.presentation;
      for (const key of marketKeys) key.visible = marketTask !== 'reading-choice';
      for (const product of marketGoods) product.visible = marketTask !== 'audio-choice';
      requestFrame();
    }

    function startPicking(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;
      pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }

    function pick(event: PointerEvent) {
      const start = pointerStart;
      pointerStart = undefined;
      if (!start || start.id !== event.pointerId
        || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;
      const rect = canvas.getBoundingClientRect();
      const point = new Vector2((event.clientX - rect.left) * 2 / rect.width - 1,
        1 - (event.clientY - rect.top) * 2 / rect.height);
      raycaster.setFromCamera(point, camera);
      const targets = [...actions.keys(), ...(view === 'listen' ? lanterns : [])];
      let hit = raycaster.intersectObjects(targets, true)[0]?.object;
      while (hit) {
        const action = actions.get(hit);
        if (action) { action.querySelector<HTMLElement>('button:enabled, input[type="radio"]:enabled, summary')?.click(); return; }
        const quantity = hit.userData.quantity;
        if (quantity === 1 || quantity === 2 || quantity === 3) { onLantern(quantity); return; }
        hit = hit.parent ?? undefined;
      }
    }

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    orbit.addEventListener('change', requestFrame);
    canvas.addEventListener('pointerdown', startPicking);
    canvas.addEventListener('pointerup', pick);
    disposeView = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      orbit.dispose();
      canvas.removeEventListener('pointerdown', startPicking);
      canvas.removeEventListener('pointerup', pick);
      mixer.stopAllAction();
      mixer.uncacheRoot(gltf.scene);
    };
    function focus(next: VillageView, controls: HTMLDivElement, play: (quantity: number) => void) {
      overlay = controls;
      onLantern = play;
      view = next;
      pointerStart = undefined;
      const [x, y, z] = views[next].target;
      orbit.target.set(x, y, z);
      const offset = new Vector3(8.4, 9.3, 14.8);
      const fromWest = next === 'school' || next === 'gate';
      if (fromWest) offset.x = -9;
      if (next === 'weather') offset.set(5, 8, -16);
      if (next === 'notice') offset.set(14, 7, 9);
      if (next === 'tea') offset.set(3, 15, 15);
      const closeUp = ['market', 'clinic', 'garden', 'classroom', 'yard', 'workshop', 'kitchen', 'stock', 'rain', 'places', 'guest', 'meals', 'trips', 'shopping', 'care', 'plans', 'studies', 'campus'].includes(next);
      if (next === 'station' || closeUp) offset.set(2.6, 9.4, 16);
      // Keep neighboring buildings in front of the counter out of its close-up.
      camera.near = closeUp ? offset.length() - 1.9 : .1;
      if (next === 'notice') camera.near = offset.length() - 1.35;
      if (next === 'kitchen') camera.near = offset.length() - 1;
      raycaster.near = camera.near;
      camera.position.copy(orbit.target).add(offset);
      orbit.minAzimuthAngle = fromWest ? -.7 : .12;
      orbit.maxAzimuthAngle = fromWest ? -.32 : .77;
      if (next === 'notice') {
        orbit.minAzimuthAngle = .85;
        orbit.maxAzimuthAngle = 1.2;
      }
      if (next === 'weather') {
        orbit.minAzimuthAngle = 2.60;
        orbit.maxAzimuthAngle = 3.05;
      }
      orbit.update();
      resize();
      refresh();
    }
    focus(view, overlay, onLantern);
    return {
      refresh,
      focus,
      dispose,
      activate(quantity: number) {
        if (motion.matches) return;
        const clip = gltf.animations.find(({ name }) => name === `Lantern_0${quantity}_activate`);
        if (!clip) return;
        mixer.clipAction(clip).reset().setLoop(LoopOnce, 1).play();
        activeUntil = performance.now() + Math.max(750, clip.duration * 1000 + 100);
        requestFrame();
      },
    };
  } catch (error) {
    dispose();
    if (!signal.aborted) throw error;
    return null;
  }
}
