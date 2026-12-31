// The clinic in 3D: the exam table seen by the vet, the owner across it, the patient on the table
// (a Bob animal that can flinch, perk up, wear a cone or a bandage), the window with the night
// outside and a clock that keeps the clinic's time, the X-ray light box, and the ward's kennels on
// the left wall where patients sleep the night.
import * as THREE from "three";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { INK, Person, loadModel, rng, toon, type Look, type Mood } from "./cast";

const BASE = import.meta.env.BASE_URL || "/";
const M = (f: string) => `${BASE}models/${f}`;

/** Coat colours by species: [fur, fur2 (belly, paws), fur3 (ears, patches)] choices. */
const COATS: Record<string, Array<[string, string, string]>> = {
  dog: [["#c98a4a", "#f2e2c8", "#8a5a2e"], ["#f2e2c8", "#ffffff", "#c98a4a"], ["#3b2a20", "#c98a4a", "#2b2018"], ["#e8c77a", "#fbf1dc", "#c9a050"], ["#8a8f96", "#f4f1ea", "#5a5f66"], ["#ffffff", "#f4efe3", "#2b2622"]],
  cat: [["#e8923a", "#fbe6c8", "#c46a20"], ["#2b2622", "#f4efe3", "#1a1614"], ["#9aa0a8", "#f4f1ea", "#6f757d"], ["#f4efe3", "#ffffff", "#e8923a"], ["#c9a77a", "#fbf1dc", "#7a5a3a"]],
  rabbit: [["#f4efe3", "#ffffff", "#e8c8c0"], ["#a8784a", "#f2e2c8", "#7a5230"], ["#8a8f96", "#f4f1ea", "#5a5f66"], ["#3b2a20", "#f2e2c8", "#2b2018"]],
  hamster: [["#e8b06a", "#fbf1dc", "#c98a4a"], ["#f4efe3", "#ffffff", "#e8b06a"], ["#c9a77a", "#f4efe3", "#8a6a4a"]],
  tortoise: [["#8fae6a", "#8fae6a", "#8fae6a"], ["#a8a070", "#a8a070", "#a8a070"]],
  parrot: [["#3fa85a", "#f2c14e", "#2f6fb8"], ["#3b7dd8", "#f2c14e", "#2f6f62"], ["#e8e8e0", "#f2c14e", "#c0392b"], ["#d9433a", "#f2c14e", "#2f6fb8"]],
};

/** A patient: a Bob animal with its clips and the bits the vet puts on. */
export class Pet {
  root = new THREE.Group();
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions = new Map<string, THREE.AnimationAction>();
  current: THREE.AnimationAction | null = null;
  parts = new Map<string, THREE.Object3D>();
  private blinkT = 2;
  private eyesShut = false;

  constructor(base: { scene: THREE.Object3D; clips: THREE.AnimationClip[] }, public species: string, seed: number) {
    this.model = SkeletonUtils.clone(base.scene);
    this.root.add(this.model);
    const pal = COATS[species] ?? COATS.dog;
    const [f1, f2, f3] = pal[Math.floor(rng(seed)() * pal.length) % pal.length];
    const colours: Record<string, string> = { fur: f1, fur2: f2, fur3: f3, fur4: species === "parrot" ? "#d9433a" : f3 };
    this.model.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      const name = m.name.replace(/_\d+$/, "");
      this.parts.set(name, m);
      m.castShadow = true;
      m.frustumCulled = false;
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
      const c = colours[mat.name] ?? mat.color;
      m.material = toon(c, { shine: mat.name === "shine" || mat.name === "eye" });
    });
    this.show("cone", false);
    this.show("bandage", false);
    this.show("lids", false);
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const c of base.clips) this.actions.set(c.name, this.mixer.clipAction(c));
    this.play("idle");
  }

  show(part: string, on: boolean): void {
    const p = this.parts.get(part);
    if (p) p.visible = on;
  }

  shut(on: boolean): void {
    this.eyesShut = on;
    this.show("lids", on);
  }

  play(name: string, fade = 0.25, once = false): void {
    const a = this.actions.get(name);
    if (!a) return;
    if (this.current === a && !once) return;
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once;
    a.enabled = true;
    a.play();
    if (this.current && this.current !== a) this.current.crossFadeTo(a, fade, false);
    this.current = a;
  }

  /** A short clip, then back to idle (or sleep). */
  react(name: string, back = "idle"): void {
    this.play(name, 0.12, true);
    const a = this.actions.get(name);
    const ms = ((a?.getClip().duration ?? 0.8) + 0.1) * 1000;
    setTimeout(() => this.play(back), ms);
  }

  update(dt: number): void {
    this.mixer.update(dt);
    if (this.eyesShut) return;
    this.blinkT -= dt;
    if (this.blinkT < 0) {
      this.show("lids", true);
      if (this.blinkT < -0.12) {
        this.show("lids", false);
        this.blinkT = 2 + Math.random() * 3;
      }
    }
  }
}

interface Walk { p: Person; from: THREE.Vector3; to: THREE.Vector3; t: number; secs: number; face: number; then?: () => void }

/** Where the kennels' beds are (three.js coordinates), lower two first. */
const KENNELS = [new THREE.Vector3(-2.08, 0.14, 1.0), new THREE.Vector3(-2.08, 0.14, 0.2), new THREE.Vector3(-2.08, 0.74, 1.0), new THREE.Vector3(-2.08, 0.74, 0.2)];
const TABLE = new THREE.Vector3(0, 0.875, 0);
/** How big each species is drawn: real sizes, the small ones a little bigger so they read on a phone. */
const PET_SCALE: Record<string, number> = { dog: 1.1, cat: 1.15, rabbit: 1.3, hamster: 2.0, tortoise: 1.5, parrot: 1.7 };
const DOOR = new THREE.Vector3(1.3, 0, 2.6);
const OWNER_SPOT = new THREE.Vector3(0.1, 0, 0.78);

export class Clinic {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(50, 1, 0.05, 40);
  effect: OutlineEffect;
  base!: { scene: THREE.Object3D; clips: THREE.AnimationClip[] };
  animals = new Map<string, Promise<{ scene: THREE.Object3D; clips: THREE.AnimationClip[] }>>();
  props: Record<string, THREE.Object3D> = {};
  people: Person[] = [];
  pets: Pet[] = [];
  walks: Walk[] = [];
  owner: Person | null = null;
  patient: Pet | null = null;
  ward: Array<Pet | null> = [null, null, null, null];
  idle = false;
  view: "exam" | "ward" = "exam";
  private camFrom = new THREE.Vector3();
  private camTo = new THREE.Vector3();
  private lookFrom = new THREE.Vector3();
  private lookTo = new THREE.Vector3();
  private camK = 1;
  private clockTex!: THREE.CanvasTexture;
  private xrayTex!: THREE.CanvasTexture;
  private w = 1;
  private h = 1;
  private t = 0;
  private popT = 0;

  constructor(public canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.effect = new OutlineEffect(this.renderer, { defaultThickness: 0.004, defaultColor: INK.toArray() as [number, number, number] });
    this.scene.background = new THREE.Color("#1e2a3a");
  }

  async load(): Promise<void> {
    const [person, clinic] = await Promise.all([loadModel(M("person.glb")), loadModel(M("clinic.glb"))]);
    this.base = person;
    this.build(clinic.scene);
  }

  animal(species: string) {
    let p = this.animals.get(species);
    if (!p) {
      p = loadModel(M(`${species}.glb`));
      this.animals.set(species, p);
    }
    return p;
  }

  private build(set: THREE.Object3D): void {
    const s = this.scene;
    s.add(new THREE.HemisphereLight("#fff6e6", "#7a8a9a", 1.5));
    const lamp = new THREE.PointLight("#fff1d0", 2.2, 9, 1.4);
    lamp.position.set(0, 2.3, 0);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.002;
    s.add(lamp);
    const fill = new THREE.DirectionalLight("#cfd8ff", 0.5);
    fill.position.set(-2, 3, 3);
    s.add(fill);
    set.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      m.material = toon(mat.color ?? "#cccccc", { shine: ["bulb", "screen"].includes(mat.name) });
      m.castShadow = !["floor_tiles", "wall_back", "wall_left", "wall_right"].includes(o.name);
      m.receiveShadow = true;
    });
    set.traverse((o) => {
      if (o !== set && o.name && !(o.name in this.props)) this.props[o.name] = o;
    });
    s.add(set);
    // the night outside the window: a deep blue sky, stars and a moon
    const sky = document.createElement("canvas");
    sky.width = 256;
    sky.height = 200;
    const g = sky.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 0, 200);
    grad.addColorStop(0, "#0e1830");
    grad.addColorStop(1, "#2a3c66");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 200);
    const r = rng(7);
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 40; i++) g.fillRect(Math.floor(r() * 256), Math.floor(r() * 140), 1.5, 1.5);
    g.fillStyle = "#fff4c8";
    g.beginPath();
    g.arc(190, 52, 22, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#0f1a33";
    g.beginPath();
    g.arc(180, 46, 20, 0, Math.PI * 2);
    g.fill();
    // rooftops
    g.fillStyle = "#0a1020";
    for (let x = 0; x < 256; x += 36) g.fillRect(x, 150 + Math.floor(r() * 30), 32, 60);
    g.fillStyle = "#ffd36b";
    for (let i = 0; i < 12; i++) g.fillRect(Math.floor(r() * 250), 165 + Math.floor(r() * 30), 4, 5);
    const skyTex = new THREE.CanvasTexture(sky);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.05), new THREE.MeshBasicMaterial({ map: skyTex }));
    win.position.set(-0.9, 1.55, 2.27);
    win.rotation.y = Math.PI;
    s.add(win);
    // the clock face, drawn by the game
    const clk = document.createElement("canvas");
    clk.width = clk.height = 128;
    this.clockTex = new THREE.CanvasTexture(clk);
    this.clockTex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.165, 32), new THREE.MeshBasicMaterial({ map: this.clockTex }));
    face.position.set(-0.9, 2.38, 2.105);
    face.rotation.y = Math.PI;
    s.add(face);
    this.setClock(0);
    // the X-ray light box picture
    const xr = document.createElement("canvas");
    xr.width = 280;
    xr.height = 200;
    this.xrayTex = new THREE.CanvasTexture(xr);
    const xp = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.48), new THREE.MeshBasicMaterial({ map: this.xrayTex }));
    xp.position.set(-2.33 * -1 - 0.005, 1.8, -1.1);
    xp.rotation.y = -Math.PI / 2;
    xp.name = "xray_picture";
    s.add(xp);
    this.props.xray_picture = xp;
    this.xray(null);
    this.setUpgrades({});
  }

  /** Shows what the clinic has: the X-ray box, the coffee machine, more kennels. */
  setUpgrades(u: Record<string, number>): void {
    const on = (n: string, v: boolean) => { if (this.props[n]) this.props[n].visible = v; };
    on("xray_box", (u.xray ?? 0) > 0);
    on("xray_screen", (u.xray ?? 0) > 0);
    on("xray_picture", (u.xray ?? 0) > 0);
    on("coffee_machine", (u.coffee ?? 0) > 0);
    on("coffee_cup", (u.coffee ?? 0) > 0);
    on("plant_pot", (u.waiting ?? 0) > 0);
    on("plant_leaves", (u.waiting ?? 0) > 0);
  }

  /** The clinic clock: minutes after 21:00. */
  setClock(min: number): void {
    const c = this.clockTex.image as HTMLCanvasElement;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fbf8f0";
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = "#2b2118";
    g.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50);
      g.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58);
      g.stroke();
    }
    const total = 21 * 60 + min;
    const hh = (total / 60) % 12, mm = total % 60;
    const hand = (a: number, len: number, w: number) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(64, 64);
      g.lineTo(64 + Math.sin(a) * len, 64 - Math.cos(a) * len);
      g.stroke();
    };
    hand((hh / 12) * Math.PI * 2, 30, 6);
    hand((mm / 60) * Math.PI * 2, 46, 4);
    this.clockTex.needsUpdate = true;
  }

  /** The X-ray picture: a sketch of the species' bones, with what the X-ray found drawn in. */
  xray(what: { species: string; finding: string } | null): void {
    const c = this.xrayTex.image as HTMLCanvasElement;
    const g = c.getContext("2d")!;
    g.fillStyle = "#0f1c26";
    g.fillRect(0, 0, 280, 200);
    if (!what) {
      this.xrayTex.needsUpdate = true;
      return;
    }
    g.strokeStyle = "#dfeef6";
    g.lineWidth = 5;
    g.lineCap = "round";
    const line = (pts: number[][]) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke(); };
    if (what.species === "parrot") {
      line([[140, 50], [140, 150]]);
      line([[140, 70], [80, 110]]);
      line([[140, 70], [200, 110]]);
      g.beginPath(); g.arc(140, 40, 16, 0, Math.PI * 2); g.stroke();
    } else if (what.species === "tortoise") {
      g.beginPath(); g.ellipse(140, 100, 90, 60, 0, 0, Math.PI * 2); g.stroke();
      line([[60, 70], [40, 50]]); line([[60, 130], [40, 150]]); line([[220, 70], [240, 50]]); line([[220, 130], [240, 150]]);
    } else {
      line([[60, 80], [220, 80]]);
      for (let x = 80; x <= 200; x += 20) line([[x, 70], [x, 110]]);
      line([[80, 85], [70, 170]]); line([[200, 85], [210, 170]]); line([[90, 85], [100, 170]]); line([[190, 85], [180, 170]]);
      g.beginPath(); g.arc(40, 60, 22, 0, Math.PI * 2); g.stroke();
    }
    const f = what.finding.toLowerCase();
    if (f.includes("crack")) {
      g.strokeStyle = "#ff6a5a";
      g.lineWidth = 3;
      line([[82, 130], [90, 126], [84, 122], [92, 118]]);
    }
    if (f.includes("sock")) {
      g.fillStyle = "rgba(255,210,120,0.85)";
      g.beginPath(); g.ellipse(150, 120, 26, 14, 0.4, 0, Math.PI * 2); g.fill();
      g.fillRect(162, 104, 16, 22);
    }
    if (f.includes("sprain")) {
      g.strokeStyle = "#ffcf6a";
      g.lineWidth = 3;
      g.beginPath(); g.arc(82, 108, 12, 0, Math.PI * 2); g.stroke();
    }
    this.xrayTex.needsUpdate = true;
  }

  /** The X-ray picture as an image, for the case notes. */
  xrayPicture(): string {
    return (this.xrayTex.image as HTMLCanvasElement).toDataURL("image/png");
  }

  // ---- camera ------------------------------------------------------------------------------------

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.aim(true);
  }

  private aim(now = false): void {
    const tall = this.w / this.h < 0.6;
    const [pos, look, fov] = this.idle
      ? [new THREE.Vector3(1.45, 1.65, -1.6), new THREE.Vector3(-0.15, 1.0, 0.9), tall ? 56 : 44]
      : this.view === "ward"
        ? [new THREE.Vector3(0.6, 2.0, 0.6), new THREE.Vector3(-2.1, 0.6, 0.6), tall ? 60 : 48]
        : [new THREE.Vector3(0.35, 2.15, -2.2), new THREE.Vector3(0, 1.0, 0.7), tall ? 44 : 36];
    this.cam.fov = fov as number;
    this.cam.setViewOffset(this.w, this.h, 0, this.h * (this.idle ? 0.12 : tall ? 0.19 : 0.15), this.w, this.h);
    this.cam.updateProjectionMatrix();
    if (now) {
      this.cam.position.copy(pos as THREE.Vector3);
      this.camFrom.copy(pos as THREE.Vector3);
      this.camTo.copy(pos as THREE.Vector3);
      this.lookFrom.copy(look as THREE.Vector3);
      this.lookTo.copy(look as THREE.Vector3);
      this.cam.lookAt(look as THREE.Vector3);
      this.camK = 1;
    } else {
      this.camFrom.copy(this.cam.position);
      this.lookFrom.copy(this.lookTo);
      this.camTo.copy(pos as THREE.Vector3);
      this.lookTo.copy(look as THREE.Vector3);
      this.camK = 0;
    }
  }

  setView(v: "exam" | "ward"): void {
    if (this.view === v) return;
    this.view = v;
    this.aim();
  }

  onPage(p: THREE.Vector3): { x: number; y: number } {
    const v = p.clone().project(this.cam);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  headOnPage(p: Person): { x: number; y: number } {
    const head = p.bone("Head");
    const v = new THREE.Vector3();
    if (head) head.getWorldPosition(v);
    else v.copy(p.root.position).add(new THREE.Vector3(0, 1.5, 0));
    v.y += 0.55;
    return this.onPage(v);
  }

  // ---- people and pets ----------------------------------------------------------------------------

  person(look: Look): Person {
    const p = new Person(this.base, look);
    p.root.scale.setScalar(1.55);
    this.scene.add(p.root);
    this.people.push(p);
    return p;
  }

  removePerson(p: Person): void {
    p.root.removeFromParent();
    this.people = this.people.filter((x) => x !== p);
    this.walks = this.walks.filter((w) => w.p !== p);
    if (this.owner === p) this.owner = null;
  }

  walk(p: Person, to: THREE.Vector3, face: number, speed = 1.1, then?: () => void): void {
    this.walks = this.walks.filter((w) => w.p !== p);
    const from = p.root.position.clone();
    const secs = Math.max(0.2, from.distanceTo(to) / speed);
    this.walks.push({ p, from, to, t: 0, secs, face, then });
    p.play("walk", 0.2);
  }

  /** The owner comes in from the waiting room; the pet hops onto the table. */
  async admit(look: Look, species: string, coat: number, onReady?: () => void): Promise<void> {
    if (this.owner) this.removePerson(this.owner);
    const owner = this.person(look);
    owner.root.position.copy(DOOR);
    this.owner = owner;
    const base = await this.animal(species);
    if (this.owner !== owner) return;
    const pet = new Pet(base, species, coat);
    pet.root.position.copy(TABLE);
    pet.root.rotation.y = Math.PI * 0.78;
    pet.root.scale.setScalar(0.001);
    this.scene.add(pet.root);
    this.pets.push(pet);
    if (this.patient) this.dropPet(this.patient);
    this.patient = pet;
    this.walk(owner, OWNER_SPOT, Math.PI, 1.0, () => {
      owner.play("idle");
      this.popT = 0.001;
      onReady?.();
    });
  }

  private dropPet(p: Pet): void {
    p.root.removeFromParent();
    this.pets = this.pets.filter((x) => x !== p);
  }

  /** The owner leaves, with the pet (going home) or without it (it stays in the ward). */
  discharge(mood: Mood, kennel: number | null, after?: () => void): void {
    const owner = this.owner;
    const pet = this.patient;
    this.patient = null;
    if (pet) {
      if (kennel !== null && kennel < KENNELS.length) {
        pet.root.position.copy(KENNELS[kennel]);
        pet.root.rotation.y = Math.PI / 2;
        pet.root.scale.setScalar(PET_SCALE[pet.species] * 0.95);
        pet.play("sleep");
        pet.shut(true);
        this.ward[kennel] = pet;
      } else {
        // the pet goes home in the owner's arms: off the table with them
        setTimeout(() => this.dropPet(pet), 400);
      }
    }
    if (!owner) return after?.();
    owner.setMood(mood);
    this.owner = null;
    this.walk(owner, DOOR, 0, 1.2, () => {
      this.removePerson(owner);
      after?.();
    });
  }

  /** A pet in the ward wakes for its medicine and settles again. */
  dose(kennel: number): void {
    const p = this.ward[kennel];
    if (!p) return;
    p.shut(false);
    p.react("happy", "sleep");
    setTimeout(() => p.shut(true), 1400);
  }

  /** Morning: the ward empties. */
  clearWard(): void {
    this.ward.forEach((p) => p && this.dropPet(p));
    this.ward = [null, null, null, null];
  }

  kennelOnPage(i: number): { x: number; y: number } {
    return this.onPage(KENNELS[i].clone().add(new THREE.Vector3(0.32, 0.5, 0)));
  }

  petOnPage(): { x: number; y: number } | null {
    return this.patient ? this.onPage(TABLE.clone().add(new THREE.Vector3(0, 0.45, 0))) : null;
  }

  step(dt: number): void {
    this.t += dt;
    if (this.camK < 1) {
      this.camK = Math.min(1, this.camK + dt * 1.8);
      const k = this.camK * this.camK * (3 - 2 * this.camK);
      this.cam.position.lerpVectors(this.camFrom, this.camTo, k);
      this.cam.lookAt(new THREE.Vector3().lerpVectors(this.lookFrom, this.lookTo, k));
    }
    for (const w of [...this.walks]) {
      w.t += dt;
      const k = Math.min(1, w.t / w.secs);
      w.p.root.position.lerpVectors(w.from, w.to, k);
      const dir = new THREE.Vector3().subVectors(w.to, w.from);
      const want = k < 1 && dir.lengthSq() > 1e-4 ? Math.atan2(dir.x, dir.z) : w.face;
      let d = want - w.p.root.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      w.p.root.rotation.y += d * Math.min(1, dt * 8);
      if (k >= 1) {
        this.walks = this.walks.filter((x) => x !== w);
        w.p.root.rotation.y = w.face;
        w.then?.();
      }
    }
    // the patient hops up onto the table
    if (this.patient && this.popT > 0 && this.popT < 1) {
      this.popT = Math.min(1, this.popT + dt * 3);
      const k = this.popT;
      const s = PET_SCALE[this.patient.species] * (k < 0.7 ? k / 0.7 * 1.1 : 1.1 - (k - 0.7) / 0.3 * 0.1);
      this.patient.root.scale.setScalar(Math.max(0.001, s));
      this.patient.root.position.y = TABLE.y + Math.sin(Math.PI * k) * 0.12;
    }
    for (const p of this.people) p.update(dt);
    for (const p of this.pets) p.update(dt);
    this.effect.render(this.scene, this.cam);
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
  }
}

export type { Look, Mood };
