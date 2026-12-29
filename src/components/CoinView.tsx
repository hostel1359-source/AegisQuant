import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Coin, coinFontReady, strikeObverse, strikeReverse, studio, type CoinMood, type FaceMaps } from '../lib/coin';
import type { SecurityCheck } from '../types/trading';

interface CoinViewProps {
  mint: string;
  symbol: string;
  mood: CoinMood;
  checks: SecurityCheck[];
  scheme: 'light' | 'dark';
  spins: number;
}

interface Api {
  spin: () => void;
  setToken: (symbol: string, mint: string) => void;
  setMarks: (mint: string, checks: SecurityCheck[]) => void;
  setMood: (m: CoinMood) => void;
  setScheme: (s: 'light' | 'dark') => void;
  dispose: () => void;
}

function build(host: HTMLElement, props: CoinViewProps): Api {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  const envs: Partial<Record<'light' | 'dark', THREE.Texture>> = {};
  const fronts = new Map<string, FaceMaps>();
  const front = (symbol: string, mint: string) => {
    let m = fronts.get(mint);
    if (!m) fronts.set(mint, (m = strikeObverse(symbol, mint, 1024)));
    return m;
  };

  let markKey = '';
  const back = (mint: string, checks: SecurityCheck[]) => strikeReverse(mint, checks.map((c) => ({ id: c.id, passed: c.passed })), 1024);
  let backMaps = back(props.mint, props.checks);
  const coin = new Coin(front(props.symbol, props.mint), backMaps, false);
  const holder = new THREE.Group();
  holder.add(coin.group);
  scene.add(holder);

  let mood: CoinMood = props.mood;
  let yaw = reduced ? 0 : -Math.PI * 2;
  let yawTo = 0;
  let vel = 0;
  let pitch = 0;
  let drag: { x: number; y: number } | null = null;
  let idle = 0;
  let shake = 0;
  let pending: { symbol: string; mint: string } | null = null;
  coin.gold = mood === 'gold' ? 1 : 0;
  coin.broken = mood === 'broken' ? 1 : 0;

  const dom = host;
  const down = (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY };
    dom.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    yaw += dx * 0.011;
    vel = dx * 0.011 * 60;
    pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) * 0.006, -0.6, 0.6);
    drag = { x: e.clientX, y: e.clientY };
    idle = 0;
  };
  const up = () => {
    if (!drag) return;
    drag = null;
    // settle on whichever face the throw would land on
    yawTo = Math.round((yaw + vel * 0.22) / Math.PI) * Math.PI;
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    yawTo = (Math.round(yawTo / Math.PI) + (e.key === 'ArrowLeft' ? -1 : 1)) * Math.PI;
    idle = 0;
  };
  dom.addEventListener('pointerdown', down);
  dom.addEventListener('pointermove', move);
  dom.addEventListener('pointerup', up);
  dom.addEventListener('pointercancel', up);
  dom.addEventListener('keydown', key);

  let onScreen = true;
  let raf = 0;
  let last = performance.now();
  let time = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!onScreen || document.hidden) return;
    time += dt;
    idle += dt;
    const ease = (r: number) => (reduced ? 1 : 1 - Math.exp(-dt * r));
    if (!drag) {
      yaw += (yawTo - yaw) * ease(3.6);
      pitch += (0 - pitch) * ease(2.5);
    }
    // swap the die while the coin is edge-on
    if (pending && Math.abs(yawTo - yaw) < Math.PI * 0.62) {
      coin.setFront(front(pending.symbol, pending.mint));
      pending = null;
    }
    const near = Math.abs(yawTo - yaw) < Math.PI;
    if (near) coin.gold += ((mood === 'gold' ? 1 : 0) - coin.gold) * ease(6);
    coin.broken += ((mood === 'broken' ? 1 : 0) - coin.broken) * ease(9);
    coin.paint(time);
    shake *= Math.exp(-dt * 5);
    const sway = reduced || drag ? 0 : Math.sin(time * 0.6) * 0.24 * Math.min(1, idle / 1.5);
    holder.rotation.set(
      0.06 + pitch + (reduced ? 0 : Math.sin(time * 0.47) * 0.05) + Math.sin(time * 47) * shake * 0.12,
      yaw + sway,
      Math.sin(time * 39) * shake * 0.16 + coin.broken * -0.12
    );
    renderer.render(scene, camera);
  };

  const size = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = Math.max(1.16, 1.16 / camera.aspect);
    camera.position.set(0, 0, fit / Math.tan(THREE.MathUtils.degToRad(11)));
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => (onScreen = e?.isIntersecting ?? true));
  io.observe(host);
  size();
  raf = requestAnimationFrame(frame);

  const api: Api = {
    spin() {
      if (!reduced) yawTo += Math.PI * 6;
    },
    setToken(symbol, mint) {
      pending = { symbol, mint };
      yawTo = Math.round(yawTo / (Math.PI * 2)) * Math.PI * 2 + (reduced ? 0 : Math.PI * 2);
    },
    setMarks(mint, checks) {
      const k = mint + checks.map((c) => (c.passed ? 1 : 0)).join('');
      if (k === markKey) return;
      markKey = k;
      const next = back(mint, checks);
      coin.setBack(next);
      backMaps.bump.dispose();
      backMaps.tint.dispose();
      backMaps = next;
    },
    setMood(m) {
      if (m === mood) return;
      if (!reduced) {
        if (m === 'broken') shake = 1;
        else yawTo += Math.PI * 2;
      }
      mood = m;
    },
    setScheme(s) {
      scene.environment = envs[s] ??= studio(renderer, s);
      renderer.toneMappingExposure = s === 'dark' ? 0.98 : 1.02;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      dom.removeEventListener('pointerdown', down);
      dom.removeEventListener('pointermove', move);
      dom.removeEventListener('pointerup', up);
      dom.removeEventListener('pointercancel', up);
      dom.removeEventListener('keydown', key);
      for (const m of [...fronts.values(), backMaps]) {
        m.bump.dispose();
        m.tint.dispose();
      }
      Object.values(envs).forEach((t) => t?.dispose());
      coin.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
  api.setScheme(props.scheme);
  return api;
}

/** The selected coin, close up. Drag it to turn it; the back carries a hallmark for every passed check. */
export function CoinView(props: CoinViewProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const api = useRef<Api | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const shownMint = useRef(props.mint);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    let alive = true;
    void coinFontReady().then(() => {
      if (!alive || !host.current) return;
      try {
        api.current = build(host.current, latest.current);
        shownMint.current = latest.current.mint;
      } catch {
        setFlat(true); // no WebGL on this machine
      }
    });
    return () => {
      alive = false;
      api.current?.dispose();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    if (shownMint.current !== props.mint) {
      shownMint.current = props.mint;
      api.current?.setToken(props.symbol, props.mint);
    }
  }, [props.mint, props.symbol]);
  useEffect(() => {
    if (props.spins) api.current?.spin();
  }, [props.spins]);
  useEffect(() => api.current?.setMood(props.mood), [props.mood]);
  useEffect(() => api.current?.setMarks(props.mint, props.checks), [props.mint, props.checks]);
  useEffect(() => api.current?.setScheme(props.scheme), [props.scheme]);

  const passed = props.checks.filter((c) => c.passed).length;
  return (
    <div
      ref={host}
      tabIndex={0}
      role="img"
      aria-label={`${props.symbol} coin, ${passed} of ${props.checks.length} hallmarks. Press Enter to turn it over.`}
      className="coin-view"
    >
      {flat && (
        <span className="flat-coin" data-mood={props.mood}>
          {props.symbol}
        </span>
      )}
    </div>
  );
}
