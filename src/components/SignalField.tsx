import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type VerdictTone = 'buy' | 'skip' | 'blocked';

const TONES: Record<VerdictTone, { color: number; amp: number; speed: number }> = {
  buy: { color: 0x3fd69a, amp: 0.32, speed: 0.9 },
  skip: { color: 0xf2b33d, amp: 0.22, speed: 0.6 },
  blocked: { color: 0xff7a6b, amp: 0.55, speed: 1.8 },
};

/** Wireframe field behind the verdict. Colour and turbulence follow the agent's decision. */
export function SignalField({ tone, paused }: { tone: VerdictTone; paused: boolean }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const toneRef = useRef(tone);
  const pausedRef = useRef(paused);
  toneRef.current = tone;
  pausedRef.current = paused;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const size = () => ({ w: Math.max(1, el.clientWidth), h: Math.max(1, el.clientHeight) });
    let { w, h } = size();
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 2.6, 8.5);
    camera.lookAt(0, 0.6, 0);

    const geo = new THREE.PlaneGeometry(20, 10, 44, 22);
    geo.rotateX(-Math.PI * 0.45);
    const mat = new THREE.MeshBasicMaterial({
      color: TONES[toneRef.current].color,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    scene.add(new THREE.Mesh(geo, mat));
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const baseY = Float32Array.from({ length: pos.count }, (_, i) => pos.getY(i));
    const target = new THREE.Color();

    let amp = TONES[toneRef.current].amp;
    let t = 0;
    let last = performance.now();
    let raf = 0;
    let onScreen = true;

    const shape = () => {
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(i, baseY[i] + Math.sin(x * 0.55 + t) * amp + Math.cos(z * 0.8 - t * 0.7) * amp * 0.7);
      }
      pos.needsUpdate = true;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const spec = TONES[toneRef.current];
      target.setHex(spec.color);
      mat.color.lerp(target, 0.08);
      amp += (spec.amp - amp) * 0.06;
      if (onScreen && !document.hidden && !pausedRef.current) {
        t += dt * spec.speed;
        shape();
        renderer.render(scene, camera);
      }
      raf = requestAnimationFrame(frame);
    };

    shape();
    renderer.render(scene, camera);
    if (!reduced) raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([e]) => (onScreen = e?.isIntersecting ?? true));
    io.observe(el);
    const ro = new ResizeObserver(() => {
      ({ w, h } = size());
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />;
}
