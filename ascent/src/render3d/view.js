// Renders 3D parts in the house style: orthographic, from slightly above, with a
// key sun, sky fill, studio reflections, soft shadows and ambient occlusion.
// The canvas is transparent so it can sit over the 2D scene.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { VIEW_TILT } from './kit.js';

/**
 * Studio surroundings for reflections: a smooth sky-to-ground gradient with one
 * large soft box up and to the left (where the sun usually is) and a dim one on
 * the right. Reflections in glass and metal stay smooth, with no small hot spots.
 */
function studio() {
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(20, 48, 24);
  const col = [];
  const pos = geo.attributes.position;
  const top = new THREE.Color('#e9eef6');
  const mid = new THREE.Color('#8d949c');
  const low = new THREE.Color('#2b2826');
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 20; // -1 .. 1
    const c = t > 0 ? mid.clone().lerp(top, Math.pow(t, 0.7)) : mid.clone().lerp(low, Math.pow(-t, 0.6));
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const box = (w, h, intensity, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(intensity, intensity, intensity) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  box(14, 9, 3.2, -9, 9, 11);
  box(8, 12, 0.9, 13, 2, 6);
  return scene;
}

export class PartView3D {
  constructor(canvas) {
    this.canvas = canvas;
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    r.setClearColor(0x000000, 0);
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 0.82;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = r;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    scene.environment = pmrem.fromScene(studio(), 0.03).texture;
    scene.environmentIntensity = 0.55;
    this.scene = scene;

    // Key light: the sun. Warm, casts soft shadows.
    const sun = new THREE.DirectionalLight(0xfff8f0, 3.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.012;
    sun.shadow.radius = 3;
    this.sun = sun;
    scene.add(sun);
    scene.add(sun.target);
    // Fill: cool sky from above, warm ground bounce from below
    this.sky = new THREE.HemisphereLight(0xcfe0ff, 0x6b5a48, 0.55);
    scene.add(this.sky);

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    this.root = new THREE.Group();
    scene.add(this.root);

    this.composer = null;
    this.size = [0, 0];
  }

  setObject(obj) {
    this.root.clear();
    if (obj) this.root.add(obj);
    // fit the shadow camera round the object
    const box = new THREE.Box3().setFromObject(this.root);
    const sph = box.getBoundingSphere(new THREE.Sphere());
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -sph.radius * 1.2;
    c.right = c.top = sph.radius * 1.2;
    c.near = 0.1;
    c.far = 40;
    c.updateProjectionMatrix();
    this.center = sph.center;
    this.radius = sph.radius;
  }

  resize(w, h, dpr) {
    if (this.size[0] === w && this.size[1] === h && this.dpr === dpr) return;
    this.size = [w, h];
    this.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const W = Math.round(w * dpr);
    const H = Math.round(h * dpr);
    if (!this.composer) {
      const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(this.renderer, target);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.ao = new GTAOPass(this.scene, this.camera, W, H);
      this.ao.updateGtaoMaterial({ radius: 0.09, distanceExponent: 1.4, thickness: 0.06, scale: 1.0, samples: 16 });
      this.ao.blendIntensity = 0.85;
      this.composer.addPass(this.ao);
      this.composer.addPass(new OutputPass());
    }
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
  }

  /**
   * Draw. ppm = CSS pixels per meter; (cx, cy) = where the object's origin goes, in
   * CSS pixels of this canvas; lx / k = sun side and strength as in the 2D art.
   */
  render({ ppm, cx, cy, lx = -0.55, k = 1 }) {
    const [w, h] = this.size;
    if (!w || !h) return;
    const cam = this.camera;
    // Visible box in meters, centered so the origin lands on (cx, cy)
    cam.left = -cx / ppm;
    cam.right = (w - cx) / ppm;
    cam.top = cy / ppm;
    cam.bottom = -(h - cy) / ppm;
    const d = 20;
    cam.position.set(0, Math.sin(VIEW_TILT) * d, Math.cos(VIEW_TILT) * d);
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 0, 0);
    // the lookAt above tilts the view; shift so world origin still projects to (cx, cy)
    cam.updateProjectionMatrix();

    const dir = new THREE.Vector3(lx * 0.85, 0.45, 0.62).normalize();
    const c = this.center ?? new THREE.Vector3();
    this.sun.position.copy(c).addScaledVector(dir, 12);
    this.sun.target.position.copy(c);
    // key to fill about 4:1 so the form reads, as in a studio render
    this.sun.intensity = 0.5 + 2.6 * k;
    this.sky.intensity = 0.2 + 0.25 * k;
    this.scene.environmentIntensity = 0.3 + 0.45 * k;
    this.composer.render();
  }
}
