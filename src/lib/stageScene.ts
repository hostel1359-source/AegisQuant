import * as THREE from 'three';
import { COIN_THICKNESS, Coin, strikeObverse, strikeReverse, studio, type CoinMood } from './coin';
import { coinRadius, yForScore, type StageLayout } from './stageLayout';

export interface StageToken {
  mint: string;
  symbol: string;
  score: number;
  mood: CoinMood;
}

interface Piece {
  coin: Coin;
  holder: THREE.Group;
  rod: THREE.Mesh;
  base: THREE.Mesh;
  token: StageToken;
  y: number;
  vy: number;
  phase: 'up' | 'falling' | 'settling' | 'down';
  /** tilt away from lying flat: PI/2 = standing, 0 = flat on the floor */
  lean: number;
  roll: number;
  clock: number;
  flip: number;
  flipTo: number;
  goldTo: number;
  yaw: number;
  delay: number;
  scale: number;
}

const PX = 100; // CSS pixels per world unit on the coin plane
const FOV = 24;

export class StageScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
  private pieces: Piece[] = [];
  private rail = new THREE.Group();
  private gate = new THREE.Group();
  private gateLine: THREE.Mesh;
  private gateMat: THREE.MeshBasicMaterial;
  private sheetMat: THREE.ShaderMaterial;
  private sheet: THREE.Mesh;
  private floor: THREE.Mesh;
  private shadowMat = new THREE.ShadowMaterial({ opacity: 0.2 });
  private steel = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.32, color: '#a9b0af' });
  private sun = new THREE.DirectionalLight(0xffffff, 1.1);
  private envs: Partial<Record<'light' | 'dark', THREE.Texture>> = {};
  private L: StageLayout = { width: 1, height: 1, top: 0, floor: 1, left: 0, contentWidth: 1, scrollX: 0, columns: 8 };
  private gateY = 0;
  private gatePct = 70;
  private selected = '';
  private hovered = '';
  private pointer = { x: 0, y: 0 };
  private eye = { x: 0, y: 0 };
  private raf = 0;
  private last = 0;
  private time = 0;
  private visible = true;
  private slow = 0;
  private reduced: boolean;
  private paused = false;

  constructor(host: HTMLElement, tokens: StageToken[], reduced: boolean) {
    this.reduced = reduced;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.VSMShadowMap;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';

    this.scene.add(this.rail, this.gate, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 1024);
    this.sun.shadow.radius = 7;
    this.sun.shadow.blurSamples = 14;
    this.sun.shadow.bias = -0.0006;

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), this.shadowMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    this.gateMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    this.gateLine = new THREE.Mesh(new THREE.BoxGeometry(1, 0.016, 0.016), this.gateMat);
    this.sheetMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 0.3 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `
        varying vec2 vUv; uniform vec3 uColor; uniform float uAlpha;
        void main(){
          // a pane of glass: faint body, bright cut edges front and back
          float edge = smoothstep(.985, 1., abs(vUv.y - .5) * 2.);
          float body = mix(.5, 1., vUv.y) ;
          gl_FragColor = vec4(uColor, uAlpha * (body + edge * 1.6));
          #include <colorspace_fragment>
        }`,
    });
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.3), this.sheetMat);
    this.sheet.rotation.x = -Math.PI / 2;
    this.gate.add(this.gateLine, this.sheet);

    const rodGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 12);
    rodGeo.translate(0, 0.5, 0);
    const baseGeo = new THREE.CylinderGeometry(0.26, 0.29, 0.07, 48);
    baseGeo.translate(0, 0.035, 0);

    tokens.forEach((t, i) => {
      const coin = new Coin(strikeObverse(t.symbol, t.mint, 768), strikeReverse(t.mint, [], 256));
      const holder = new THREE.Group();
      holder.add(coin.group);
      const rod = new THREE.Mesh(rodGeo, this.steel);
      const base = new THREE.Mesh(baseGeo, this.steel);
      rod.castShadow = base.castShadow = true;
      this.rail.add(holder, rod, base);
      this.pieces.push({
        coin,
        holder,
        rod,
        base,
        token: t,
        y: 0,
        vy: 0,
        phase: 'up',
        lean: Math.PI / 2,
        roll: 0,
        clock: 0,
        flip: reduced ? 0 : -Math.PI * 3,
        flipTo: 0,
        goldTo: t.mood === 'gold' ? 1 : 0,
        yaw: 0,
        delay: reduced ? 0 : 0.15 + i * 0.09,
        scale: 1,
      });
    });

    window.addEventListener('pointermove', this.onPointer, { passive: true });
    this.raf = requestAnimationFrame(this.frame);
  }

  private onPointer = (e: PointerEvent) => {
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };

  setScheme(scheme: 'light' | 'dark') {
    this.scene.environment = this.envs[scheme] ??= studio(this.renderer, scheme);
    const dark = scheme === 'dark';
    this.renderer.toneMappingExposure = dark ? 0.98 : 1.02;
    this.shadowMat.opacity = dark ? 0.5 : 0.26;
    this.sun.intensity = dark ? 0.8 : 1.3;
    this.gateMat.color.set(dark ? '#f0b93a' : '#b57f00');
    (this.sheetMat.uniforms.uColor!.value as THREE.Color).set(dark ? '#f0b93a' : '#e0a21a');
    this.sheetMat.uniforms.uAlpha!.value = dark ? 0.2 : 0.27;
  }

  setPaused(p: boolean) {
    this.paused = p;
  }

  setVisible(v: boolean) {
    this.visible = v;
  }

  setGate(pct: number) {
    this.gatePct = pct;
  }

  setSelected(mint: string) {
    if (this.selected && mint !== this.selected && !this.reduced) {
      const p = this.pieces.find((q) => q.token.mint === mint);
      if (p && p.phase === 'up') p.flipTo += Math.PI * 2;
    }
    this.selected = mint;
  }

  setHovered(mint: string) {
    this.hovered = mint;
  }

  setTokens(tokens: StageToken[]) {
    for (const p of this.pieces) {
      const t = tokens.find((x) => x.mint === p.token.mint);
      if (!t) continue;
      if (t.mood !== p.token.mood) {
        const down = t.mood === 'broken';
        if (down && p.phase === 'up') {
          p.phase = 'falling';
          p.vy = 0.6;
          p.roll = (Math.random() - 0.5) * 0.8;
        } else if (!down) {
          if (p.phase !== 'up') {
            p.phase = 'up';
            p.vy = 0;
          }
          // one and a half turns, so the metal changes while the coin is edge-on
          p.flipTo += Math.PI * 2;
        }
        p.goldTo = t.mood === 'gold' ? 1 : 0;
      }
      p.token = t;
    }
  }

  setLayout(l: StageLayout) {
    const resized = l.width !== this.L.width || l.height !== this.L.height;
    this.L = l;
    if (resized) {
      this.renderer.setSize(l.width, l.height, false);
      const w = Math.max(l.width, l.contentWidth) / PX;
      const cam = this.sun.shadow.camera;
      cam.left = -w / 2 - 2;
      cam.right = w / 2 + 2;
      cam.top = 9;
      cam.bottom = -5;
      cam.near = 1;
      cam.far = 40;
      cam.updateProjectionMatrix();
      this.gateLine.scale.x = this.sheet.scale.x = l.width / PX + 6;
    }
  }

  private world(px: number, py: number) {
    return { x: (px - this.L.width / 2) / PX, y: (this.L.height / 2 - py) / PX };
  }

  /** Off-axis projection: the coin plane stays pinned to the HTML while depth shifts with the pointer. */
  private aim(dt: number) {
    const k = this.reduced ? 1 : 1 - Math.exp(-dt * 3.5);
    const hw = this.L.width / 2 / PX;
    const hh = this.L.height / 2 / PX;
    this.eye.x += ((this.reduced ? 0 : this.pointer.x * Math.min(3.2, hw * 0.45)) - this.eye.x) * k;
    this.eye.y += (hh * 1.05 - (this.reduced ? 0 : this.pointer.y * 1.1) - this.eye.y) * k;
    const dist = Math.max(hh, 4) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const n = 1;
    const s = n / dist;
    this.camera.position.set(this.eye.x, this.eye.y, dist);
    this.camera.projectionMatrix.makePerspective(
      (-hw - this.eye.x) * s,
      (hw - this.eye.x) * s,
      (hh - this.eye.y) * s,
      (-hh - this.eye.y) * s,
      n,
      200
    );
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.last) / 1000;
    this.last = now;
    if (!this.visible || document.hidden || this.L.width < 2) return;

    // step quality down on weak GPUs instead of dropping frames
    if (raw > 0.03 && raw < 0.4) this.slow++;
    else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 50) {
      this.slow = 0;
      const pr = this.renderer.getPixelRatio();
      if (pr > 1) {
        this.renderer.setPixelRatio(Math.max(1, pr - 0.5));
        this.renderer.setSize(this.L.width, this.L.height, false);
      }
    }

    const dt = Math.min(0.05, raw);
    this.time += dt;
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private step(dt: number) {
    const snap = this.reduced;
    const ease = (rate: number) => (snap ? 1 : 1 - Math.exp(-dt * rate));
    this.aim(dt);

    const floorY = this.world(0, this.L.floor).y;
    this.floor.position.y = floorY;
    this.sun.position.set(-4.5, floorY + 13, 9);
    this.sun.target.position.set(0, floorY, -0.5);
    this.rail.position.x = -this.L.scrollX / PX;

    const gy = this.world(0, yForScore(this.gatePct, this.L)).y;
    this.gateY = this.gateY === 0 ? gy : this.gateY + (gy - this.gateY) * ease(16);
    this.gate.position.y = this.gateY;

    const n = this.pieces.length;
    const col = this.L.contentWidth / n;
    const r = coinRadius(this.L) / PX;

    this.pieces.forEach((p, i) => {
      if (p.delay > 0) {
        p.delay -= dt;
        p.y = floorY + r;
      }
      const x = this.world(this.L.left + (i + 0.5) * col, 0).x;
      const goalY = this.world(0, yForScore(p.token.score, this.L)).y;
      const isSel = p.token.mint === this.selected;
      const isHover = p.token.mint === this.hovered;
      p.scale += ((isSel ? 1.1 : 1) - p.scale) * ease(8);
      const R = r * p.scale;
      const flatY = floorY + (COIN_THICKNESS * R) / 2 + 0.004;

      if (p.phase === 'falling') {
        if (snap) {
          p.phase = 'down';
          p.lean = 0;
        }
        p.vy -= 15 * dt;
        p.y += p.vy * dt;
        p.flipTo += dt * 2.4;
        if (p.y <= floorY + R) {
          p.y = floorY + R;
          if (p.vy < -2.4) p.vy *= -0.3;
          else {
            p.phase = 'settling';
            p.clock = 0;
          }
        }
      } else if (p.phase === 'settling') {
        // a spinning-down coin: the lean closes slowly while the wobble speeds up
        p.clock += dt / 2.1;
        const left = Math.max(0, 1 - p.clock);
        p.lean = (Math.PI / 2) * Math.pow(left, 0.72);
        p.roll += dt * Math.min(30, 3.2 / Math.sqrt(Math.max(0.012, Math.sin(p.lean))));
        p.y = flatY + Math.sin(p.lean) * R;
        if (left === 0) p.phase = 'down';
      } else if (p.phase === 'down') {
        p.lean = 0;
        p.y = flatY;
      } else if (p.delay <= 0) {
        p.y += (goalY - p.y) * ease(3.4);
        p.lean += (Math.PI / 2 - p.lean) * ease(5);
        const turns = Math.round(p.roll / (Math.PI * 2)) * Math.PI * 2;
        p.roll += (turns - p.roll) * ease(5);
      }

      p.flip += (p.flipTo - p.flip) * ease(3.2);
      const remaining = Math.abs(p.flipTo - p.flip);
      // hold the colour change until the coin is mid-turn
      if (remaining < Math.PI || snap) p.coin.gold += (p.goldTo - p.coin.gold) * ease(7);
      p.coin.broken += ((p.token.mood === 'broken' ? 1 : 0) - p.coin.broken) * ease(p.token.mood === 'broken' ? 9 : 4);
      p.coin.paint(this.time);

      const sway = snap || this.paused || p.phase !== 'up' ? 0 : Math.sin(this.time * 0.55 + i * 0.9) * 0.2;
      const wantYaw = isHover && !snap ? this.pointer.x * 0.5 + 0.12 : sway;
      p.yaw += (wantYaw - p.yaw) * ease(5);

      p.holder.scale.setScalar(R);
      p.holder.rotation.order = 'YXZ';
      const standing = p.lean / (Math.PI / 2);
      // a flat coin slides back so it rests above its label instead of over it
      p.holder.position.set(x, p.y, -(1 - standing) * R * 1.05);
      p.holder.rotation.set(-(Math.PI / 2 - p.lean) - 0.07 * standing, p.roll, 0);
      p.coin.group.rotation.set(0, (p.flip + p.yaw) * standing, (1 - standing) * p.roll * -0.92);

      const rodTop = p.phase === 'up' ? Math.max(0.02, p.y - floorY - R * 0.15) : 0;
      const have = p.rod.scale.y;
      p.rod.scale.y = Math.max(0.001, p.phase === 'up' ? rodTop : have + (0.001 - have) * ease(11));
      p.rod.position.set(x, floorY, -R * COIN_THICKNESS * 0.5 - 0.05);
      p.base.position.set(x, floorY, -R * COIN_THICKNESS * 0.5 - 0.05);
      const b = p.phase === 'up' ? 1 : 0.001;
      const bs = p.base.scale.x + (b - p.base.scale.x) * ease(9);
      p.base.scale.set(bs, bs, bs);
    });
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onPointer);
    this.pieces.forEach((p) => p.coin.dispose());
    Object.values(this.envs).forEach((t) => t?.dispose());
    this.shadowMat.dispose();
    this.steel.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
