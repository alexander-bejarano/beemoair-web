import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { BIZ_ROWS, ROWS, ZONE, ZONES } from "./model";
import type { Seat, ZoneKey } from "./model";

export type HoverInfo =
  | { kind: "seat"; seat: Seat; x: number; y: number }
  | { kind: "zone"; zone: ZoneKey; x: number; y: number }
  | null;

export interface SceneCallbacks {
  onHover: (h: HoverInfo) => void;
  onSeatClick: (s: Seat) => void;
  onZoneClick: (z: ZoneKey) => void;
}

const NAVY = new THREE.Color("#0B182A");
const ECO_X: Record<string, number> = { A: -1.5, B: -1.0, C: -0.5, D: 0.5, E: 1.0, F: 1.5 };
const BIZ_X: Record<string, number> = { A: -1.3, C: -0.68, D: 0.68, F: 1.3 };
const EXIT_ROWS = [13, 14];

function rowZ(row: number): number {
  if (row <= BIZ_ROWS) return (row - 1) * 1.3;
  let z = (BIZ_ROWS - 1) * 1.3 + 1.6 + (row - BIZ_ROWS - 1) * 0.82;
  if (row >= EXIT_ROWS[0]) z += 0.3;
  if (row > EXIT_ROWS[1]) z += 0.3;
  return z;
}
const FRONT = -1.5;
const BACK = rowZ(ROWS) + 1.3;
const MID = (FRONT + BACK) / 2;
const HALF = (BACK - FRONT) / 2;
const cabinZ = (row: number) => rowZ(row) - MID;

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Tween {
  from: THREE.Vector3;
  to: THREE.Vector3;
  fromT: THREE.Vector3;
  toT: THREE.Vector3;
  t0: number;
  dur: number;
}
interface Screen {
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  i: number;
}
export interface ScreenInfo {
  from: string;
  to: string;
  fromCity: string;
  toCity: string;
  line: string;
}
const MSGS = ["Bienvenido a bordo de Beemo Air", "El milagro que nos une", "Vuelo directo, sin escalas", "Elige tu asiento y reserva"];

export class SeatScene {
  private el: HTMLElement;
  private cb: SceneCallbacks;
  private reduced: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private group = new THREE.Group();
  private seatById = new Map<string, Seat>();
  private seatMats = new Map<string, THREE.MeshStandardMaterial>();
  private seatGroups = new Map<string, THREE.Group>();
  private seatOf = new Map<THREE.Object3D, Seat>();
  private pickables: THREE.Mesh[] = [];
  private zones: THREE.Mesh[] = [];
  private zoneOf = new Map<THREE.Object3D, ZoneKey>();
  private aisleLights: THREE.MeshBasicMaterial[] = [];
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private raf = 0;
  private timer = 0;
  private tween: Tween | null = null;
  private portrait = false;
  private sized = false;
  private visible = true;
  private hovered: string | null = null;
  private selected = new Set<string>();
  private dimmed = new Set<string>();
  private taken = new Set<string>();
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private down: { x: number; y: number } | null = null;
  private screens: Screen[] = [];
  private info: ScreenInfo = { from: "MIA", to: "AXM", fromCity: "Miami", toCity: "Armenia", line: "BM 701 · 3 h 35 min · Boeing 737" };
  private lightStart = -1;
  private trash: { dispose: () => void }[] = [];

  constructor(el: HTMLElement, seats: Seat[], cb: SceneCallbacks, reduced: boolean) {
    this.el = el;
    this.cb = cb;
    this.reduced = reduced;
    seats.forEach((s) => this.seatById.set(s.id, s));

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(NAVY);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = this.renderer.domElement;
    canvas.className = "bm-canvas";
    canvas.setAttribute("aria-hidden", "true");
    el.appendChild(canvas);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.05, 220);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !reduced;
    this.controls.dampingFactor = 0.08;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 60;
    this.controls.maxPolarAngle = 1.4;
    this.controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };

    this.scene.fog = new THREE.Fog(NAVY, 45, 110);
    this.scene.add(new THREE.HemisphereLight(0xfff3dd, 0x0b182a, 1.4));
    const sun = new THREE.DirectionalLight(0xffd9a0, 1.3);
    sun.position.set(-8, 14, 6);
    this.scene.add(sun);
    this.scene.add(this.group);

    this.build(seats);
    this.drawScreens(false);
    this.resize();

    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointerleave", this.onLeave);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(el);
    this.io = new IntersectionObserver((e) => {
      this.visible = e.some((x) => x.isIntersecting);
    });
    this.io.observe(el);
    this.timer = window.setInterval(() => this.drawScreens(true), 4000);
    document.fonts?.ready.then(() => this.drawScreens(false)).catch(() => undefined);
    this.loop();
  }

  private keep<T extends { dispose: () => void }>(x: T): T {
    this.trash.push(x);
    return x;
  }

  private build(seats: Seat[]) {
    const len = BACK - FRONT + 0.4;
    const floor = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(4.7, len)), this.keep(new THREE.MeshStandardMaterial({ color: 0x16243d, roughness: 0.95 })));
    floor.rotation.x = -Math.PI / 2;
    this.group.add(floor);
    const aisle = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(0.6, len - 0.4)), this.keep(new THREE.MeshStandardMaterial({ color: 0x1e2f4d, roughness: 1 })));
    aisle.rotation.x = -Math.PI / 2;
    aisle.position.y = 0.004;
    this.group.add(aisle);

    for (const z of ZONES) {
      const z0 = cabinZ(z.rows[0]) - 0.55;
      const z1 = cabinZ(z.rows[1]) + 0.45;
      const m = new THREE.Mesh(
        this.keep(new THREE.PlaneGeometry(4.5, z1 - z0)),
        this.keep(new THREE.MeshBasicMaterial({ color: z.color, transparent: true, opacity: 0.12, depthWrite: false })),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.008, (z0 + z1) / 2);
      this.group.add(m);
      this.zones.push(m);
      this.zoneOf.set(m, z.key);
    }

    const wallMat = this.keep(new THREE.MeshStandardMaterial({ color: 0xdde4ee, roughness: 0.85 }));
    const wallGeo = this.keep(new THREE.BoxGeometry(0.1, 1.55, len));
    const sky = this.keep(
      canvasTex(128, 160, (g) => {
        const grd = g.createLinearGradient(0, 0, 0, 160);
        grd.addColorStop(0, "#2B4C7E");
        grd.addColorStop(0.55, "#F2A65A");
        grd.addColorStop(1, "#F8DDA8");
        g.fillStyle = grd;
        g.fillRect(0, 0, 128, 160);
        g.fillStyle = "rgba(255,255,255,0.75)";
        for (const [x, y, r] of [[30, 110, 18], [52, 104, 22], [78, 112, 16], [96, 128, 14]]) {
          g.beginPath();
          g.ellipse(x, y, r * 1.6, r * 0.6, 0, 0, Math.PI * 2);
          g.fill();
        }
      }),
    );
    const winGeo = this.keep(new THREE.PlaneGeometry(0.3, 0.42));
    const winMat = this.keep(new THREE.MeshBasicMaterial({ map: sky }));
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(side * 2.35, 0.775, 0);
      this.group.add(wall);
      for (let row = 1; row <= ROWS; row++) {
        const w = new THREE.Mesh(winGeo, winMat);
        w.position.set(side * 2.295, 0.98, cabinZ(row) - 0.08);
        w.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        this.group.add(w);
      }
    }
    const bulkGeo = this.keep(new THREE.BoxGeometry(4.8, 1.75, 0.12));
    const front = new THREE.Mesh(bulkGeo, wallMat);
    front.position.set(0, 0.875, FRONT - MID);
    const back = new THREE.Mesh(bulkGeo, wallMat);
    back.position.set(0, 0.875, BACK - MID);
    this.group.add(front, back);
    this.addScreen(new THREE.Vector3(0, 1.15, FRONT - MID + 0.07), 1.8);
    this.addScreen(new THREE.Vector3(0, 1.75, cabinZ(12) + 0.45), 1.1);

    const lightGeo = this.keep(new THREE.PlaneGeometry(0.46, 0.05));
    const tagGeo = this.keep(new THREE.PlaneGeometry(0.34, 0.34));
    for (let row = 1; row <= ROWS; row++) {
      const mat = this.keep(new THREE.MeshBasicMaterial({ color: 0xb9e331, transparent: true, opacity: 0.85 }));
      const l = new THREE.Mesh(lightGeo, mat);
      l.rotation.x = -Math.PI / 2;
      l.position.set(0, 0.01, cabinZ(row) + 0.32);
      this.group.add(l);
      this.aisleLights.push(mat);
      const tex = this.keep(
        canvasTex(64, 64, (g) => {
          g.fillStyle = "rgba(233,238,245,0.85)";
          g.font = "600 30px 'Stack Sans Text', sans-serif";
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(String(row), 32, 34);
        }),
      );
      const tag = new THREE.Mesh(tagGeo, this.keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })));
      tag.rotation.x = -Math.PI / 2;
      tag.position.set(-2.05, 0.012, cabinZ(row));
      this.group.add(tag);
    }

    const eco = { cushion: this.keep(new THREE.BoxGeometry(0.42, 0.12, 0.44)), back: this.keep(new THREE.BoxGeometry(0.42, 0.56, 0.1)) };
    const biz = { cushion: this.keep(new THREE.BoxGeometry(0.56, 0.14, 0.58)), back: this.keep(new THREE.BoxGeometry(0.56, 0.66, 0.12)) };
    for (const s of seats) {
      const isBiz = s.row <= BIZ_ROWS;
      const geo = isBiz ? biz : eco;
      const mat = this.keep(new THREE.MeshStandardMaterial({ color: ZONE[s.zone].color, roughness: 0.55 }));
      const g = new THREE.Group();
      const cushion = new THREE.Mesh(geo.cushion, mat);
      cushion.position.y = 0.32;
      const backrest = new THREE.Mesh(geo.back, mat);
      backrest.position.set(0, 0.62, isBiz ? 0.3 : 0.22);
      if (isBiz) backrest.rotation.x = 0.22;
      g.add(cushion, backrest);
      g.position.set((isBiz ? BIZ_X : ECO_X)[s.letter] ?? 0, 0, cabinZ(s.row));
      this.group.add(g);
      this.seatGroups.set(s.id, g);
      this.seatMats.set(s.id, mat);
      for (const m of [cushion, backrest]) {
        this.pickables.push(m);
        this.seatOf.set(m, s);
      }
      this.applyStyle(s.id);
    }
  }

  private addScreen(pos: THREE.Vector3, width: number) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const tex = this.keep(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(width, width / 2)), this.keep(new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })));
    m.position.copy(pos);
    this.group.add(m);
    this.screens.push({ ctx, tex, i: this.screens.length });
  }

  setScreenInfo(info: ScreenInfo) {
    this.info = info;
    this.drawScreens(false);
  }

  private drawScreens(next: boolean) {
    const I = this.info;
    for (const sc of this.screens) {
      if (next) sc.i = (sc.i + 1) % MSGS.length;
      const g = sc.ctx;
      const W = 1024;
      g.fillStyle = "#0B182A";
      g.fillRect(0, 0, W, 512);
      g.fillStyle = "#B9E331";
      g.font = "700 124px 'Stack Sans Notch', sans-serif";
      g.textAlign = "left";
      g.fillText(I.from, 70, 190);
      g.textAlign = "right";
      g.fillText(I.to, W - 70, 190);
      g.strokeStyle = "#E9EEF5";
      g.lineWidth = 5;
      g.setLineDash([14, 14]);
      g.beginPath();
      g.moveTo(340, 150);
      g.quadraticCurveTo(W / 2, 40, W - 340, 150);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = "#E9EEF5";
      g.font = "500 44px 'Stack Sans Text', sans-serif";
      g.textAlign = "left";
      g.fillText(I.fromCity, 74, 252);
      g.textAlign = "right";
      g.fillText(I.toCity, W - 74, 252);
      g.textAlign = "left";
      g.font = "600 46px 'Stack Sans Text', sans-serif";
      g.fillText(I.line, 74, 342);
      g.fillStyle = "#B9E331";
      g.font = "600 52px 'Stack Sans Text', sans-serif";
      g.fillText(MSGS[sc.i], 74, 446);
      sc.tex.needsUpdate = true;
    }
  }

  private applyStyle(id: string) {
    const s = this.seatById.get(id);
    const mat = this.seatMats.get(id);
    const g = this.seatGroups.get(id);
    if (!s || !mat || !g) return;
    const base = new THREE.Color(ZONE[s.zone].color);
    g.position.y = 0;
    mat.emissiveIntensity = 0;
    if (this.taken.has(id)) {
      mat.color.set(0x3a4660);
      mat.emissive.set(0x000000);
    } else if (this.selected.has(id)) {
      mat.color.set(0xffffff);
      mat.emissive.set(0xb9e331);
      mat.emissiveIntensity = 0.9;
      g.position.y = 0.06;
    } else if (this.dimmed.has(id)) {
      mat.color.copy(base).lerp(NAVY, 0.74);
      mat.emissive.set(0x000000);
    } else {
      mat.color.copy(base);
      mat.emissive.copy(base);
      mat.emissiveIntensity = this.hovered === id ? 0.5 : 0.08;
    }
  }

  setStyles(selected: Set<string>, dimmed: Set<string>, taken: Set<string>) {
    this.selected = selected;
    this.dimmed = dimmed;
    this.taken = taken;
    this.seatById.forEach((_s, id) => this.applyStyle(id));
  }

  private pick(e: PointerEvent): { seat?: Seat; zone?: ZoneKey; x: number; y: number } {
    const r = this.renderer.domElement.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    this.ndc.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hs = this.raycaster.intersectObjects(this.pickables, false);
    if (hs.length) return { seat: this.seatOf.get(hs[0].object), x, y };
    const hz = this.raycaster.intersectObjects(this.zones, false);
    if (hz.length) return { zone: this.zoneOf.get(hz[0].object), x, y };
    return { x, y };
  }

  private setHovered(id: string | null) {
    if (id === this.hovered) return;
    const prev = this.hovered;
    this.hovered = id;
    if (prev) this.applyStyle(prev);
    if (id) this.applyStyle(id);
  }

  private onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || this.tween) return;
    const p = this.pick(e);
    this.setHovered(p.seat ? p.seat.id : null);
    this.renderer.domElement.style.cursor = p.seat || p.zone ? "pointer" : "grab";
    if (p.seat) this.cb.onHover({ kind: "seat", seat: p.seat, x: p.x, y: p.y });
    else if (p.zone) this.cb.onHover({ kind: "zone", zone: p.zone, x: p.x, y: p.y });
    else this.cb.onHover(null);
  };
  private onDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY };
  };
  private onUp = (e: PointerEvent) => {
    const d = this.down;
    this.down = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || this.tween) return;
    const p = this.pick(e);
    if (p.seat) {
      if (e.pointerType !== "mouse") this.cb.onHover({ kind: "seat", seat: p.seat, x: p.x, y: p.y });
      this.cb.onSeatClick(p.seat);
    } else if (p.zone) this.cb.onZoneClick(p.zone);
  };
  private onLeave = () => {
    this.setHovered(null);
    this.cb.onHover(null);
  };

  private dir() {
    return new THREE.Vector3(0, 0.86, 0.5).normalize();
  }
  private fit(halfLen: number, halfWid: number) {
    const vf = THREE.MathUtils.degToRad(this.camera.fov) / 2;
    const hf = Math.atan(Math.tan(vf) * this.camera.aspect);
    const h = this.portrait ? halfWid : halfLen;
    const v = this.portrait ? halfLen : halfWid;
    return Math.max(h / Math.tan(hf), v / Math.tan(vf)) * 1.12;
  }
  private world(x: number, y: number, z: number) {
    this.group.updateMatrixWorld(true);
    return this.group.localToWorld(new THREE.Vector3(x, y, z));
  }
  private moveTo(pos: THREE.Vector3, target: THREE.Vector3, dur: number) {
    if (dur <= 0 || this.reduced) {
      this.tween = null;
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.enabled = true;
      this.controls.update();
      return;
    }
    this.controls.enabled = false;
    this.tween = { from: this.camera.position.clone(), to: pos, fromT: this.controls.target.clone(), toT: target, t0: performance.now(), dur };
  }

  overview(animate = true) {
    this.controls.minDistance = 2;
    const target = this.world(0, 0, 0);
    this.moveTo(target.clone().addScaledVector(this.dir(), this.fit(HALF + 0.4, 2.6)), target, animate ? 1100 : 0);
  }
  focusZone(key: ZoneKey) {
    const z = ZONE[key];
    const z0 = cabinZ(z.rows[0]) - 0.7;
    const z1 = cabinZ(z.rows[1]) + 0.7;
    this.controls.minDistance = 2;
    const target = this.world(0, 0, (z0 + z1) / 2);
    this.moveTo(target.clone().addScaledVector(this.dir(), this.fit((z1 - z0) / 2 + 0.6, 2.6)), target, 1000);
  }
  focusSeat(s: Seat) {
    const isBiz = s.row <= BIZ_ROWS;
    const x = (isBiz ? BIZ_X : ECO_X)[s.letter] ?? 0;
    const z = cabinZ(s.row);
    const side = x < 0 ? -1 : 1;
    const eye = this.world(x, 1.08, z + 0.06);
    let look: THREE.Vector3;
    if (s.window) look = this.world(side * 2.6, 0.98, z - 0.15);
    else if (s.aisle) look = this.world(-side * 0.9, 0.7, z - 1.9);
    else look = this.world(x, 0.9, z - 3);
    this.controls.minDistance = 0.01;
    this.moveTo(eye, look, 1200);
  }
  enterCabin() {
    if (this.reduced) {
      this.overview(false);
      return;
    }
    const target = this.world(0, 0, 0);
    this.camera.position.copy(this.world(0, 9, BACK - MID + 18));
    this.controls.target.copy(this.world(0, 0.8, BACK - MID));
    this.aisleLights.forEach((m) => (m.opacity = 0));
    this.lightStart = performance.now();
    this.controls.minDistance = 2;
    this.moveTo(target.clone().addScaledVector(this.dir(), this.fit(HALF + 0.4, 2.6)), target, 2600);
  }
  zoom(dir: 1 | -1) {
    const off = this.camera.position.clone().sub(this.controls.target);
    off.setLength(THREE.MathUtils.clamp(off.length() * (dir > 0 ? 0.78 : 1.28), this.controls.minDistance, this.controls.maxDistance));
    this.moveTo(this.controls.target.clone().add(off), this.controls.target.clone(), 350);
  }

  private resize() {
    const w = this.el.clientWidth || 1;
    const h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const p = h > w * 1.05;
    if (p !== this.portrait || !this.sized) {
      this.portrait = p;
      this.sized = true;
      this.group.rotation.y = p ? 0 : Math.PI / 2;
      this.group.updateMatrixWorld(true);
      if (!this.tween) this.overview(false);
    }
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.visible) return;
    const now = performance.now();
    const tw = this.tween;
    if (tw) {
      const t = Math.min(1, (now - tw.t0) / tw.dur);
      const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.camera.position.lerpVectors(tw.from, tw.to, k);
      this.controls.target.lerpVectors(tw.fromT, tw.toT, k);
      if (t >= 1) {
        this.tween = null;
        this.controls.enabled = true;
      }
    }
    if (this.lightStart >= 0) {
      const el = now - this.lightStart;
      let done = true;
      this.aisleLights.forEach((m, i) => {
        const k = THREE.MathUtils.clamp((el - 500 - i * 70) / 320, 0, 1);
        if (k < 1) done = false;
        m.opacity = 0.85 * k;
      });
      if (done) this.lightStart = -1;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.clearInterval(this.timer);
    this.ro.disconnect();
    this.io.disconnect();
    const c = this.renderer.domElement;
    c.removeEventListener("pointermove", this.onMove);
    c.removeEventListener("pointerdown", this.onDown);
    c.removeEventListener("pointerup", this.onUp);
    c.removeEventListener("pointerleave", this.onLeave);
    this.controls.dispose();
    this.trash.forEach((x) => x.dispose());
    this.renderer.dispose();
    c.remove();
  }
}
