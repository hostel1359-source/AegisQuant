import * as THREE from 'three';
import { CHECK_GLYPHS } from './glyphs';

export type CoinMood = 'gold' | 'nickel' | 'broken';

export const COIN_THICKNESS = 0.15;
const FACE_R = 0.945;

/* ---------- drawing the die ---------- */

function hashBytes(s: string): number[] {
  let h = 2166136261 >>> 0;
  const out: number[] = [];
  for (let i = 0; i < 12; i++) {
    for (let k = 0; k < s.length; k++) {
      h ^= s.charCodeAt(k) + i * 31;
      h = Math.imul(h, 16777619) >>> 0;
    }
    out.push((h >>> 8) & 255);
  }
  return out;
}

function makeCanvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  return { c, ctx };
}

/** Engine-turned band. Wave count, depth and lay come from the mint address, so no two coins match. */
function guilloche(ctx: CanvasRenderingContext2D, seed: number[], r0: number, r1: number, u: number) {
  const mid = (r0 + r1) / 2;
  const amp = (r1 - r0) / 2;
  const waves = 9 + (seed[0] % 14);
  const second = 2 + (seed[1] % 4);
  const mix = 0.18 + (seed[2] / 255) * 0.3;
  const curves = 10 + (seed[3] % 5);
  ctx.lineWidth = 0.0075 * u;
  for (let k = 0; k < curves; k++) {
    const phase = (k / curves) * Math.PI * 2;
    ctx.beginPath();
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * Math.PI * 2;
      const w = Math.sin(a * waves + phase) * (1 - mix) + Math.sin(a * waves * second - phase) * mix;
      const r = (mid + amp * w) * u;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
}

function legend(ctx: CanvasRenderingContext2D, text: string, r: number, size: number, u: number) {
  const chars = [...text];
  ctx.font = `700 ${size * u}px Archivo, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  chars.forEach((ch, i) => {
    const a = -Math.PI / 2 + (i / chars.length) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    ctx.translate(0, -r * u);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
}

function beads(ctx: CanvasRenderingContext2D, r: number, n: number, size: number, u: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * u, Math.sin(a) * r * u, size * u, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ring(ctx: CanvasRenderingContext2D, r: number, w: number, u: number) {
  ctx.lineWidth = w * u;
  ctx.beginPath();
  ctx.arc(0, 0, r * u, 0, Math.PI * 2);
  ctx.stroke();
}

type Die = (ctx: CanvasRenderingContext2D, u: number) => void;

function ticker(ctx: CanvasRenderingContext2D, symbol: string, u: number) {
  const px = 0.5 * u;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if ('fontStretch' in ctx) (ctx as unknown as { fontStretch: string }).fontStretch = symbol.length > 5 ? 'condensed' : 'expanded';
  ctx.font = `850 ${px}px Archivo, sans-serif`;
  const m = ctx.measureText(symbol);
  const k = Math.min(1.32, (1.2 * u) / m.width);
  const cap = m.actualBoundingBoxAscent;
  ctx.save();
  ctx.scale(k, k);
  ctx.fillText(symbol, 0, cap / 2);
  ctx.restore();
  if ('fontStretch' in ctx) (ctx as unknown as { fontStretch: string }).fontStretch = 'normal';
}

function obverse(symbol: string, mint: string): { low: Die; high: Die } {
  const seed = hashBytes(mint);
  return {
    low: (ctx, u) => guilloche(ctx, seed, 0.6, 0.79, u),
    high: (ctx, u) => {
      ring(ctx, 0.565, 0.012, u);
      ring(ctx, 0.815, 0.01, u);
      legend(ctx, mint, 0.875, 0.078, u);
      beads(ctx, 0.965, 96, 0.012, u);
      // the ticker sits on a cleared field, breaking the ring like a real die would
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillRect(-0.68 * u, -0.27 * u, 1.36 * u, 0.54 * u);
      ctx.restore();
      ticker(ctx, symbol, u);
    },
  };
}

export interface HallmarkSpec {
  id: string;
  passed: boolean;
}

function reverse(mint: string, marks: HallmarkSpec[]): { low: Die; high: Die } {
  const seed = hashBytes(`${mint}r`);
  return {
    low: (ctx, u) => {
      guilloche(ctx, seed, 0.06, 0.2, u);
      if (marks.length) return;
      guilloche(ctx, seed.slice(3), 0.3, 0.55, u);
      guilloche(ctx, seed.slice(6), 0.58, 0.82, u);
    },
    high: (ctx, u) => {
      ring(ctx, 0.25, 0.012, u);
      ring(ctx, 0.86, 0.01, u);
      beads(ctx, 0.965, 96, 0.012, u);
      marks.forEach((mk, i) => {
        const a = -Math.PI / 2 + (i / marks.length) * Math.PI * 2;
        const s = 0.31 * u;
        ctx.save();
        ctx.translate(Math.cos(a) * 0.555 * u, Math.sin(a) * 0.555 * u);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        // clipped-corner cartouche, the shape assay offices use
        const c = s * 0.24;
        const h = s * 0.62;
        ctx.beginPath();
        ctx.moveTo(-h + c, -h);
        ctx.lineTo(h - c, -h);
        ctx.lineTo(h, -h + c);
        ctx.lineTo(h, h - c);
        ctx.lineTo(h - c, h);
        ctx.lineTo(-h + c, h);
        ctx.lineTo(-h, h - c);
        ctx.lineTo(-h, -h + c);
        ctx.closePath();
        if (mk.passed) {
          ctx.fill();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.lineWidth = s * 0.085;
          const g = (s * 0.92) / 24;
          ctx.translate(-12 * g, -12 * g);
          ctx.scale(g, g);
          ctx.lineWidth = 2.3;
          ctx.stroke(new Path2D(CHECK_GLYPHS[mk.id] ?? ''));
        } else {
          ctx.lineWidth = s * 0.05;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-h * 0.5, h * 0.5);
          ctx.lineTo(h * 0.5, -h * 0.5);
          ctx.stroke();
        }
        ctx.restore();
      });
    },
  };
}

export interface FaceMaps {
  bump: THREE.Texture;
  tint: THREE.Texture;
}

/** Turns a die drawing into a height map (relief) and a tint map (dark recesses, bright high points). */
function strike(die: { low: Die; high: Die }, size: number): FaceMaps {
  const u = size / 2;
  const layer = (d: Die, color: string) => {
    const { c, ctx } = makeCanvas(size);
    ctx.translate(u, u);
    ctx.fillStyle = ctx.strokeStyle = color;
    d(ctx, u);
    return c;
  };
  const low = layer(die.low, '#fff');
  const high = layer(die.high, '#fff');

  const h = makeCanvas(size);
  h.ctx.fillStyle = '#3c3c3c';
  h.ctx.fillRect(0, 0, size, size);
  h.ctx.filter = `blur(${size / 900}px)`;
  h.ctx.globalAlpha = 0.34;
  h.ctx.drawImage(low, 0, 0);
  h.ctx.globalAlpha = 1;
  h.ctx.filter = `blur(${size / 460}px)`;
  h.ctx.drawImage(high, 0, 0);
  h.ctx.filter = 'none';

  const t = makeCanvas(size);
  t.ctx.fillStyle = '#d6d6d6';
  t.ctx.fillRect(0, 0, size, size);
  // soft dark halo in the corners where polish never reaches
  t.ctx.filter = `blur(${size / 110}px)`;
  t.ctx.globalAlpha = 0.8;
  const halo = makeCanvas(size);
  halo.ctx.drawImage(high, 0, 0);
  halo.ctx.globalCompositeOperation = 'source-in';
  halo.ctx.fillStyle = '#5a5a5a';
  halo.ctx.fillRect(0, 0, size, size);
  t.ctx.drawImage(halo.c, 0, 0);
  t.ctx.filter = 'none';
  t.ctx.globalAlpha = 0.28;
  t.ctx.drawImage(low, 0, 0);
  t.ctx.globalAlpha = 1;
  t.ctx.drawImage(high, 0, 0);

  const bump = new THREE.CanvasTexture(h.c);
  const tint = new THREE.CanvasTexture(t.c);
  tint.colorSpace = THREE.SRGBColorSpace;
  for (const tex of [bump, tint]) {
    tex.anisotropy = 8;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  return { bump, tint };
}

export const strikeObverse = (symbol: string, mint: string, size: number) => strike(obverse(symbol, mint), size);
export const strikeReverse = (mint: string, marks: HallmarkSpec[], size: number) => strike(reverse(mint, marks), size);

/** Glowing fracture lines for a coin that failed a safety check. */
let crackTex: THREE.Texture | null = null;
function cracks(): THREE.Texture {
  if (crackTex) return crackTex;
  const size = 512;
  const { c, ctx } = makeCanvas(size);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const walk = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
    for (let i = 0; i < len; i++) {
      const nx = x + Math.cos(a) * 15;
      const ny = y + Math.sin(a) * 15;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = w * (1 - (i / len) * 0.75);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      x = nx;
      y = ny;
      a += (rnd() - 0.5) * 0.95;
      if (depth > 0 && rnd() < 0.2) walk(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.5), Math.floor(len * 0.45), w * 0.55, depth - 1);
    }
  };
  for (const a of [0.35, 2.2, 3.7, 5.2]) walk(size * 0.53, size * 0.46, a, 20, 7, 2);
  crackTex = new THREE.CanvasTexture(c);
  crackTex.colorSpace = THREE.SRGBColorSpace;
  return crackTex;
}

/* ---------- geometry ---------- */

let geos: { face: THREE.BufferGeometry; rim: THREE.BufferGeometry; edge: THREE.BufferGeometry } | null = null;
function geometry() {
  if (geos) return geos;
  const t = COIN_THICKNESS / 2;
  const face = new THREE.CircleGeometry(FACE_R, 96);
  const v = (r: number, z: number) => new THREE.Vector2(r, z);
  const rim = new THREE.LatheGeometry(
    [v(0.935, t - 0.006), v(0.95, t + 0.012), v(0.962, t + 0.022), v(0.982, t + 0.022), v(0.995, t + 0.012), v(1, t - 0.004)],
    128
  );
  rim.rotateX(Math.PI / 2);
  const edge = new THREE.CylinderGeometry(1, 1, COIN_THICKNESS - 0.006, 160, 1, true);
  edge.rotateX(Math.PI / 2);
  geos = { face, rim, edge };
  return geos;
}

let reedTex: THREE.Texture | null = null;
function reeds(): THREE.Texture {
  if (reedTex) return reedTex;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 4;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 32, 0);
  g.addColorStop(0, '#000');
  g.addColorStop(0.5, '#fff');
  g.addColorStop(1, '#000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 4);
  reedTex = new THREE.CanvasTexture(c);
  reedTex.wrapS = THREE.RepeatWrapping;
  reedTex.repeat.set(130, 1);
  return reedTex;
}

/* ---------- the coin ---------- */

const NICKEL = new THREE.Color('#c3c9ca');
const GOLD = new THREE.Color('#f4b32c');
const IRON = new THREE.Color('#4a3d38');

export class Coin {
  readonly group = new THREE.Group();
  private front: THREE.MeshStandardMaterial;
  private back: THREE.MeshStandardMaterial;
  private body: THREE.MeshStandardMaterial;
  private edge: THREE.MeshStandardMaterial;
  private tmp = new THREE.Color();
  /** 0 = nickel, 1 = gold */
  gold = 0;
  /** 0 = sound, 1 = cracked iron */
  broken = 0;

  constructor(front: FaceMaps, back: FaceMaps, shadows = true) {
    const g = geometry();
    const face = (m: FaceMaps) =>
      new THREE.MeshStandardMaterial({
        metalness: 1,
        roughness: 0.3,
        map: m.tint,
        bumpMap: m.bump,
        bumpScale: 3.2,
        emissive: new THREE.Color('#ff4a22'),
        emissiveMap: cracks(),
        emissiveIntensity: 0,
      });
    this.front = face(front);
    this.back = face(back);
    this.body = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.2 });
    this.edge = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.3, bumpMap: reeds(), bumpScale: 6 });

    const f = new THREE.Mesh(g.face, this.front);
    f.position.z = COIN_THICKNESS / 2 - 0.004;
    const b = new THREE.Mesh(g.face, this.back);
    b.position.z = -(COIN_THICKNESS / 2 - 0.004);
    b.rotation.y = Math.PI;
    const r1 = new THREE.Mesh(g.rim, this.body);
    const r2 = new THREE.Mesh(g.rim, this.body);
    r2.rotation.y = Math.PI;
    this.body.side = THREE.DoubleSide;
    const e = new THREE.Mesh(g.edge, this.edge);
    this.group.add(f, b, r1, r2, e);
    if (shadows) for (const m of this.group.children) m.castShadow = true;
    this.paint(0);
  }

  setFront(m: FaceMaps) {
    this.front.map = m.tint;
    this.front.bumpMap = m.bump;
  }

  setBack(m: FaceMaps) {
    this.back.map = m.tint;
    this.back.bumpMap = m.bump;
  }

  /** Push the gold/broken values into the materials. `t` drives the ember flicker in the cracks. */
  paint(t: number) {
    const c = this.tmp.copy(NICKEL).lerp(GOLD, this.gold).lerp(IRON, this.broken);
    const rough = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.27, 0.24, this.gold), 0.62, this.broken);
    const ember = this.broken * (1.5 + Math.sin(t * 2.3) * 0.35 + Math.sin(t * 5.1) * 0.15);
    for (const m of [this.front, this.back]) {
      m.color.copy(c);
      m.roughness = rough + 0.04;
      m.emissiveIntensity = ember;
    }
    this.body.color.copy(c);
    this.body.roughness = rough - 0.05;
    this.edge.color.copy(c);
    this.edge.roughness = rough;
  }

  dispose() {
    for (const m of [this.front, this.back, this.body, this.edge]) m.dispose();
  }
}

/* ---------- studio lighting ---------- */

/** A photographer's light tent: large softboxes and black flags, so the metal has something to reflect. */
export function studio(renderer: THREE.WebGLRenderer, scheme: 'light' | 'dark'): THREE.Texture {
  const s = new THREE.Scene();
  const dark = scheme === 'dark';
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.MeshBasicMaterial({ color: dark ? 0x46524e : 0x9ea6a3, side: THREE.BackSide })
  );
  s.add(room);
  const box = (w: number, h: number, x: number, y: number, z: number, v: number, tint = 0xffffff) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(v), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  const k = dark ? 0.9 : 1;
  box(26, 11, 0, 9, 15, 1.2 * k); // broad front fill: this is what a coin facing the camera reflects
  box(9, 6, -8, 11, 6, 6 * k); // key, upper left
  box(3, 15, 13, 2, 6, 4.2 * k); // strip, right
  box(24, 2.4, 0, 1.2, 17, 2.7 * k, 0xfff6e8); // bright band at eye level
  box(16, 5, 0, -13, 5, dark ? 0.4 : 1.2); // floor bounce
  box(8, 9, -13, 1, 10, 1.5 * k); // side fills, so a turned coin never goes black
  box(8, 9, 11, -1, 12, 1.3 * k);
  box(5, 12, -15, 0, -1, 0.02); // black flags, for contrast on the edges
  box(20, 5, 0, -6, 15, dark ? 0.06 : 0.22);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  s.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return tex;
}

export function coinFontReady(): Promise<unknown> {
  return document.fonts?.load ? document.fonts.load('850 80px Archivo', 'WIF').catch(() => null) : Promise.resolve();
}
