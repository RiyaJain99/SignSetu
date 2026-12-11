import { useEffect, useRef, useState } from 'react';
import { loadReference } from '../data/catalog';
import { drawFrame } from '../lib/draw';
import type { Frame, SignRecording } from '../lib/types';

const STYLE = { pose: '#8C716B', left: '#00647D', right: '#C84B31', lineWidth: 5 };

/** Crop all frames to the signer's upper body so the skeleton fills the box. */
function fitBox(frames: Frame[]) {
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (const f of frames)
    for (const set of [f.pose?.slice(0, 25), f.lh, f.rh])
      for (const p of set ?? []) {
        if (p[0] < -0.2 || p[0] > 1.2 || p[1] < -0.2 || p[1] > 1.2) continue;
        x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
      }
  const size = Math.max(x1 - x0, y1 - y0) * 1.1 || 1;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, size };
}

function remap(f: Frame, b: { cx: number; cy: number; size: number }): Frame {
  const m = (pts: Frame['pose']) => pts?.map((p) => [(p[0] - b.cx) / b.size + 0.5, (p[1] - b.cy) / b.size + 0.5, p[2]] as [number, number, number]) ?? null;
  return { t: f.t, pose: m(f.pose?.slice(0, 25) ?? null), lh: m(f.lh), rh: m(f.rh) };
}

/**
 * Animated skeleton of the reference sign (the "moving guide"). Mirrored so the
 * learner can copy it like a mirror. `still` shows one frame (for grids).
 */
export default function ReferencePlayer({ id, still = false, className = '' }: { id: string; still?: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [rec, setRec] = useState<SignRecording | null | undefined>(undefined);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    let live = true;
    loadReference(id).then((r) => live && setRec(r));
    return () => {
      live = false;
    };
  }, [id]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !rec || !rec.frames.length) return;
    const frames = rec.frames.filter((f) => f.pose || f.lh || f.rh);
    if (!frames.length) return;
    const box = fitBox(frames);
    const ctx = c.getContext('2d')!;
    const draw = (i: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      drawFrame(ctx, remap(frames[i], box), STYLE);
    };
    if (still && !hover) {
      draw(Math.floor(frames.length / 2));
      return;
    }
    let raf = 0;
    const dur = frames[frames.length - 1].t - frames[0].t + 600; // short pause at the end
    const t0 = performance.now();
    const loop = (now: number) => {
      const t = (now - t0) % dur;
      let i = frames.findIndex((f) => f.t - frames[0].t > t);
      if (i < 0) i = frames.length - 1;
      draw(i);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [rec, still, hover]);

  if (rec === null) return <div className={`flex items-center justify-center font-label text-label-sm text-light-on-surface-variant ${className}`}>NO REFERENCE YET</div>;
  return (
    <canvas
      ref={canvas}
      width={480}
      height={480}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={`-scale-x-100 ${className}`}
      aria-label="Animated guide showing how to make the sign"
    />
  );
}
