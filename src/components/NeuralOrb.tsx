import { useEffect, useRef } from 'react';
import { useUi } from '../lib/ui';

type Node = { x: number; y: number; z: number; size: number; inner: boolean; phase: number };
type Edge = [number, number];
type Pulse = { edge: number; start: number; duration: number };

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildGraph() {
  const rand = seeded(1125);
  const nodes: Node[] = [];
  const surfaceCount = 112;

  for (let i = 0; i < surfaceCount; i += 1) {
    const y = 1 - (i / (surfaceCount - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = i * GOLDEN_ANGLE + (rand() - 0.5) * 0.12;
    const shell = 0.93 + (rand() - 0.5) * 0.08;
    nodes.push({
      x: Math.cos(theta) * radius * shell,
      y: y * shell,
      z: Math.sin(theta) * radius * shell,
      size: 1.15 + rand() * 1.5,
      inner: false,
      phase: rand() * TAU,
    });
  }

  for (let i = 0; i < 26; i += 1) {
    const theta = rand() * TAU;
    const phi = Math.acos(2 * rand() - 1);
    const radius = 0.25 + rand() * 0.4;
    nodes.push({
      x: Math.sin(phi) * Math.cos(theta) * radius,
      y: Math.cos(phi) * radius,
      z: Math.sin(phi) * Math.sin(theta) * radius,
      size: 1.3 + rand() * 1.6,
      inner: true,
      phase: rand() * TAU,
    });
  }

  const candidates: { edge: Edge; distance: number }[] = [];
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i];
      const b = nodes[j];
      if (a.inner && b.inner) continue;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dz = a.z - b.z;
      const distance = Math.hypot(dx, dy, dz);
      if (distance < (a.inner || b.inner ? 0.46 : 0.43)) {
        candidates.push({ edge: [i, j], distance });
      }
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);

  const edges: Edge[] = [];
  const usage = new Array(nodes.length).fill(0);
  for (const candidate of candidates) {
    const [a, b] = candidate.edge;
    if (usage[a] >= 3 || usage[b] >= 3) continue;
    edges.push(candidate.edge);
    usage[a] += 1;
    usage[b] += 1;
    if (edges.length >= 205) break;
  }

  return { nodes, edges };
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '').trim();
  const full =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

export function NeuralOrb({ label }: { label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useUi();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { nodes, edges } = buildGraph();
    const palette =
      theme === 'dark'
        ? {
            node: '#d8ff6a',
            line: [155, 211, 255] as [number, number, number],
            glow: '#a9d6ff',
            accent: '#72e3ff',
            dim: [238, 246, 232] as [number, number, number],
          }
        : {
            node: '#334d15',
            line: [42, 68, 60] as [number, number, number],
            glow: '#37758f',
            accent: '#087f9f',
            dim: [30, 48, 40] as [number, number, number],
          };
    const nodeRgb = hexToRgb(palette.node);
    const accentRgb = hexToRgb(palette.accent);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let running = true;
    let inView = true;
    let pointerActive = false;
    let pointerX = -9999;
    let pointerY = -9999;
    let smoothTiltX = 0;
    let smoothTiltY = 0;
    let lastTime = performance.now();
    let lastSpawn = 0;
    let clickAt = -9999;
    let clickX = 0;
    let clickY = 0;
    const pulses: Pulse[] = [];
    let ry = 0.55;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const render = (now: number, delta: number) => {
      context.clearRect(0, 0, width, height);
      if (!width || !height) return;
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.34;
      const slow = reduceMotion ? 0.2 : 1;
      ry += delta * 0.000115 * slow;
      const targetTiltX = pointerActive ? ((pointerY - cy) / height) * 0.75 : 0;
      const targetTiltY = pointerActive ? ((pointerX - cx) / width) * 0.85 : 0;
      smoothTiltX += (targetTiltX - smoothTiltX) * 0.045;
      smoothTiltY += (targetTiltY - smoothTiltY) * 0.045;
      const rx = -0.2 + smoothTiltX;
      const rotY = ry + smoothTiltY;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const breathe = 1 + Math.sin(now * 0.00055) * 0.018;
      const boost = 1 + 0.55 * Math.exp(-(now - clickAt) / 420);

      // Soft atmospheric core.
      const halo = context.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.6);
      const haloRgb = theme === 'dark' ? '134, 190, 255' : '38, 104, 112';
      halo.addColorStop(0, `rgba(${haloRgb}, 0.16)`);
      halo.addColorStop(0.42, `rgba(${haloRgb}, 0.055)`);
      halo.addColorStop(1, `rgba(${haloRgb}, 0)`);
      context.fillStyle = halo;
      context.fillRect(0, 0, width, height);

      // Thin orbital rings.
      context.save();
      context.translate(cx, cy);
      context.rotate(-0.38 + Math.sin(now * 0.00018) * 0.08);
      context.beginPath();
      context.ellipse(0, 0, radius * 1.58, radius * 0.48, 0, 0, TAU);
      context.strokeStyle = `rgba(${accentRgb.join(',')}, 0.26)`;
      context.lineWidth = 1;
      context.stroke();
      context.rotate(1.08);
      context.beginPath();
      context.ellipse(0, 0, radius * 1.44, radius * 0.6, 0, 0, TAU);
      context.strokeStyle = `rgba(${palette.dim.join(',')}, 0.13)`;
      context.stroke();
      context.restore();

      const projected: { x: number; y: number; z: number; r: number; alpha: number; inner: boolean }[] = [];
      for (const node of nodes) {
        const x1 = node.x * cosY + node.z * sinY;
        const z1 = -node.x * sinY + node.z * cosY;
        const y1 = node.y * cosX - z1 * sinX;
        const z2 = node.y * sinX + z1 * cosX;
        const perspective = 1.62 / (1.62 - z2 * 0.5);
        let sx = cx + x1 * radius * perspective * breathe;
        let sy = cy + y1 * radius * perspective * breathe;

        if (pointerActive) {
          const dx = sx - pointerX;
          const dy = sy - pointerY;
          const distance = Math.hypot(dx, dy);
          if (distance > 0.1 && distance < 150) {
            const force = (1 - distance / 150) ** 2 * 22;
            sx += (dx / distance) * force;
            sy += (dy / distance) * force;
          }
        }

        const depth = Math.max(0, Math.min(1, (z2 + 1) / 2));
        projected.push({
          x: sx,
          y: sy,
          z: z2,
          r: (node.size + depth * 0.8) * (node.inner ? 1 : boost),
          alpha: 0.22 + depth * 0.72,
          inner: node.inner,
        });
      }

      // Edges, faded by depth.
      for (const [a, b] of edges) {
        const pa = projected[a];
        const pb = projected[b];
        const depth = (pa.z + pb.z + 2) / 4;
        const alpha = (0.055 + depth * 0.2) * (0.85 + Math.sin(now * 0.0006 + a * 0.7) * 0.12);
        context.beginPath();
        context.moveTo(pa.x, pa.y);
        context.lineTo(pb.x, pb.y);
        context.strokeStyle = `rgba(${palette.line.join(',')}, ${alpha})`;
        context.lineWidth = 0.65 + depth * 0.55;
        context.stroke();
      }

      // Nodes, brighter when nearer.
      for (const node of projected) {
        context.beginPath();
        context.arc(node.x, node.y, node.r, 0, TAU);
        context.fillStyle = node.inner
          ? `rgba(${accentRgb.join(',')}, ${0.35 + node.alpha * 0.45})`
          : `rgba(${nodeRgb.join(',')}, ${node.alpha})`;
        context.fill();
        if (node.r > 2.2) {
          context.beginPath();
          context.arc(node.x, node.y, node.r * 2.6, 0, TAU);
          context.fillStyle = `rgba(${nodeRgb.join(',')}, 0.055)`;
          context.fill();
        }
      }

      // Travelling signals along the graph.
      if (!reduceMotion) {
        if (now - lastSpawn > 420 && pulses.length < 5 && edges.length) {
          lastSpawn = now;
          pulses.push({
            edge: Math.floor(Math.random() * edges.length),
            start: now,
            duration: 1300 + Math.random() * 1100,
          });
        }
        for (let i = pulses.length - 1; i >= 0; i -= 1) {
          const pulse = pulses[i];
          const progress = (now - pulse.start) / pulse.duration;
          if (progress >= 1) {
            pulses.splice(i, 1);
            continue;
          }
          const [a, b] = edges[pulse.edge];
          const pa = projected[a];
          const pb = projected[b];
          const head = progress;
          const tail = Math.max(0, progress - 0.22);
          context.beginPath();
          context.moveTo(pa.x + (pb.x - pa.x) * tail, pa.y + (pb.y - pa.y) * tail);
          context.lineTo(pa.x + (pb.x - pa.x) * head, pa.y + (pb.y - pa.y) * head);
          context.strokeStyle = `rgba(${accentRgb.join(',')}, ${0.85 * (1 - progress * 0.45)})`;
          context.lineWidth = 1.8;
          context.lineCap = 'round';
          context.stroke();
          context.beginPath();
          context.arc(
            pa.x + (pb.x - pa.x) * head,
            pa.y + (pb.y - pa.y) * head,
            2.4,
            0,
            TAU,
          );
          context.fillStyle = palette.node;
          context.fill();
        }
      }

      // Click ripple.
      const rippleAge = now - clickAt;
      if (rippleAge >= 0 && rippleAge < 950) {
        const progress = rippleAge / 950;
        context.beginPath();
        context.arc(clickX, clickY, 8 + progress * 125, 0, TAU);
        context.strokeStyle = `rgba(${accentRgb.join(',')}, ${(1 - progress) * 0.6})`;
        context.lineWidth = 1.4;
        context.stroke();
      }
    };

    const tick = (now: number) => {
      const delta = Math.min(48, now - lastTime);
      lastTime = now;
      render(now, delta);
      if (running && inView && !reduceMotion) raf = window.requestAnimationFrame(tick);
    };

    const start = () => {
      window.cancelAnimationFrame(raf);
      lastTime = performance.now();
      if (reduceMotion) {
        render(lastTime, 0);
      } else if (inView) {
        raf = window.requestAnimationFrame(tick);
      } else {
        render(lastTime, 0);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerActive = true;
      pointerX = event.clientX - rect.left;
      pointerY = event.clientY - rect.top;
    };
    const onPointerLeave = () => {
      pointerActive = false;
    };
    const onPointerDown = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerActive = true;
      pointerX = clickX = event.clientX - rect.left;
      pointerY = clickY = event.clientY - rect.top;
      clickAt = performance.now();
      if (reduceMotion) render(clickAt, 0);
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      start();
    });
    resizeObserver.observe(canvas);
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        const wasInView = inView;
        inView = entry.isIntersecting;
        if (wasInView !== inView) start();
      },
      { threshold: 0.02 },
    );
    intersectionObserver.observe(canvas);
    const onVisibility = () => {
      running = !document.hidden;
      start();
    };
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);

    resize();
    start();

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      className="neural-orb"
      role="img"
      aria-label={label}
      tabIndex={-1}
    />
  );
}
