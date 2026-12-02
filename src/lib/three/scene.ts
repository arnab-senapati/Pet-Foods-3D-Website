import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BH } from '@/data/recipes';
import { clamp } from '@/lib/easing';
import { createPackGeometries, PackGeometries } from './geometry';
import { createShadowTexture, RecipeTexturePair } from './textures';

export interface PackState {
  x: number;
  y: number;
  h: number;
  rz: number;
  ry: number;
  rx: number;
  z: number;
  op: number;
  sx: number;
  sy: number;
  shadow: number;
}

export interface PackInstance {
  group: THREE.Group;
  frontMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial>;
  backMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial>;
  shadowMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  recipeIndex: number;
  slotOffset: number;
}

export class WoofleScene {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  geometries: PackGeometries;
  shadowTex: THREE.CanvasTexture;
  textures: RecipeTexturePair[] = [];
  pool: PackInstance[] = [];
  traveller: PackInstance;
  raycaster = new THREE.Raycaster();
  vw = 1440;
  vh = 900;
  D = 1500;
  private envRT: THREE.WebGLRenderTarget;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(-0.6, 0.9, 1.4);
    this.scene.add(key);

    this.camera = new THREE.PerspectiveCamera(45, 1, 10, 6000);
    this.geometries = createPackGeometries();
    this.shadowTex = createShadowTexture();

    // Pool of 11 packs for hero arc + 1 traveller
    for (let i = 0; i < 11; i++) {
      this.pool.push(this.createPackInstance());
    }
    this.traveller = this.createPackInstance();

    this.resize(window.innerWidth, window.innerHeight);
  }

  private createPackInstance(): PackInstance {
    const group = new THREE.Group();
    group.rotation.order = 'ZYX';
    group.visible = false;

    const makeMat = () =>
      new THREE.MeshPhysicalMaterial({
        transparent: true,
        alphaTest: 0.5,
        roughness: 0.45,
        metalness: 0,
        clearcoat: 0.5,
        clearcoatRoughness: 0.32,
        envMapIntensity: 0.42,
      });

    const frontMat = makeMat();
    const backMat = makeMat();

    const frontMesh = new THREE.Mesh(this.geometries.front, frontMat);
    const backMesh = new THREE.Mesh(this.geometries.back, backMat);
    group.add(frontMesh, backMesh);

    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const shadowMesh = new THREE.Mesh(this.geometries.shadow, shadowMat);
    shadowMesh.renderOrder = -1;

    this.scene.add(shadowMesh);
    this.scene.add(group);

    return {
      group,
      frontMesh,
      backMesh,
      shadowMesh,
      recipeIndex: -1,
      slotOffset: 0,
    };
  }

  setTextures(textures: RecipeTexturePair[]) {
    this.textures = textures;
  }

  resize(vw: number, vh: number) {
    this.vw = vw;
    this.vh = vh;
    const dpr = vw < 820 ? Math.min(window.devicePixelRatio || 1, 1.75) : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(vw, vh, false);

    this.D = clamp(1500 * Math.min(vw / 1440, vh / 900), 1000, 2200);
    this.camera.position.set(0, 0, this.D);
    this.camera.aspect = vw / Math.max(1, vh);
    this.camera.fov = (2 * Math.atan(vh / 2 / this.D) * 180) / Math.PI;
    this.camera.near = 10;
    this.camera.far = 4 * this.D;
    this.camera.updateProjectionMatrix();
  }

  applyState(pack: PackInstance, recipeIndex: number, state: PackState, slotOffset = 0) {
    pack.slotOffset = slotOffset;
    if (!this.textures.length || state.op <= 0.01) {
      pack.group.visible = false;
      pack.shadowMesh.visible = false;
      return;
    }

    if (pack.recipeIndex !== recipeIndex) {
      const pair = this.textures[recipeIndex];
      if (pair) {
        pack.frontMesh.material.map = pair.front;
        pack.frontMesh.material.needsUpdate = true;
        pack.backMesh.material.map = pair.back;
        pack.backMesh.material.needsUpdate = true;
        pack.recipeIndex = recipeIndex;
      }
    }

    pack.group.visible = true;
    const px = state.x - this.vw / 2;
    const py = this.vh / 2 - state.y;
    const s = state.h / BH;

    pack.group.position.set(px, py, state.z);
    pack.group.scale.set(s * state.sx, s * state.sy, s);
    pack.group.rotation.set(
      (state.rx * Math.PI) / 180,
      (state.ry * Math.PI) / 180,
      (-state.rz * Math.PI) / 180
    );

    pack.frontMesh.material.opacity = state.op;
    pack.backMesh.material.opacity = state.op;

    const shadowOpacity = 0.5 * state.op * state.shadow;
    if (shadowOpacity <= 0.005) {
      pack.shadowMesh.visible = false;
    } else {
      pack.shadowMesh.visible = true;
      const ryRad = (state.ry * Math.PI) / 180;
      const rzRad = (-state.rz * Math.PI) / 180;
      const widthScale = Math.max(0.3, Math.abs(Math.cos(ryRad)));
      pack.shadowMesh.position.set(px, py - 0.32 * state.h, state.z - 0.32 * state.h);
      pack.shadowMesh.scale.set(s * state.sx * widthScale, s * state.sy, 1);
      pack.shadowMesh.rotation.set(0, 0, rzRad);
      pack.shadowMesh.material.opacity = shadowOpacity;
    }
  }

  hideAllPool() {
    for (const p of this.pool) {
      p.group.visible = false;
      p.shadowMesh.visible = false;
    }
  }

  hitTestHero(clientX: number, clientY: number): number | null {
    const ndc = new THREE.Vector2(
      (clientX / this.vw) * 2 - 1,
      -(clientY / this.vh) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);

    const targets: THREE.Object3D[] = [];
    if (this.traveller.group.visible) {
      targets.push(this.traveller.frontMesh, this.traveller.backMesh);
    }
    for (const p of this.pool) {
      if (p.group.visible) {
        targets.push(p.frontMesh, p.backMesh);
      }
    }

    const hits = this.raycaster.intersectObjects(targets, false);
    if (!hits.length) return null;

    const hitObj = hits[0].object;
    if (hitObj === this.traveller.frontMesh || hitObj === this.traveller.backMesh) {
      return this.traveller.slotOffset;
    }
    for (const p of this.pool) {
      if (hitObj === p.frontMesh || hitObj === p.backMesh) {
        return p.slotOffset;
      }
    }
    return null;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geometries.front.dispose();
    this.geometries.back.dispose();
    this.geometries.shadow.dispose();
    this.shadowTex.dispose();
    this.envRT.dispose();
    for (const pair of this.textures) {
      pair.front.dispose();
      pair.back.dispose();
    }
    for (const p of [...this.pool, this.traveller]) {
      p.frontMesh.material.dispose();
      p.backMesh.material.dispose();
      p.shadowMesh.material.dispose();
    }
    this.renderer.dispose();
  }
}
