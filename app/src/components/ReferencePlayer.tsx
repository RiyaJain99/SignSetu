import { useEffect, useRef, useState } from 'react';
import { loadReference } from '../data/catalog';
import type { Frame, SignRecording } from '../lib/types';

const C = { body: '#58413C', skin: '#C98A5E', right: '#C84B31', left: '#00647D' };
const HAND_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

/** Friendly "paper doll" rendering: head, shoulders, arms, and big readable hands. */
function drawGuide(ctx: CanvasRenderingContext2D, f: Frame) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const P = (p: [number, number, number]) => [p[0] * W, p[1] * H] as const;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (a: readonly number[], b: readonly number[], w: number, col: string) => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  };
  const pose = f.pose;
  let unit = W * 0.25;
  if (pose) {
    const ls = P(pose[11]), rs = P(pose[12]);
    unit = Math.hypot(ls[0] - rs[0], ls[1] - rs[1]) || unit;
    // torso
    ctx.fillStyle = '#D9BFA3';
    ctx.beginPath(); ctx.moveTo(ls[0], ls[1]); ctx.lineTo(rs[0], rs[1]); ctx.lineTo(rs[0], H); ctx.lineTo(ls[0], H); ctx.closePath(); ctx.fill();
    line(ls, rs, unit * 0.12, C.body);
    // head
    const nose = P(pose[0]);
    ctx.fillStyle = C.skin; ctx.beginPath(); ctx.arc(nose[0], nose[1], unit * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.body;
    for (const i of [2, 5]) { const e = P(pose[i]); ctx.beginPath(); ctx.arc(e[0], e[1], unit * 0.035, 0, Math.PI * 2); ctx.fill(); }
    const m1 = P(pose[9]), m2 = P(pose[10]);
    line(m1, m2, unit * 0.03, C.body);
    // arms (shoulder-elbow-wrist), wrist replaced by hand wrist when available
    const arm = (s: number, e: number, w: number, hand: Frame['lh'], col: string) => {
      const wr = hand ? P(hand[0]) : P(pose[w]);
      line(P(pose[s]), P(pose[e]), unit * 0.14, C.body);
      line(P(pose[e]), wr, unit * 0.12, col);
    };
    arm(12, 14, 16, f.rh, C.right);
    arm(11, 13, 15, f.lh, C.left);
  }
  for (const [hand, col] of [[f.rh, C.right], [f.lh, C.left]] as const) {
    if (!hand) continue;
    for (const [a, b] of HAND_EDGES) line(P(hand[a]), P(hand[b]), unit * 0.06, col);
    ctx.fillStyle = col;
    for (const i of [4, 8, 12, 16, 20]) { const t = P(hand[i]); ctx.beginPath(); ctx.arc(t[0], t[1], unit * 0.04, 0, Math.PI * 2); ctx.fill(); }
  }
}

/** Crop all frames to the signer's upper body so the skeleton fills the box. */
function fitBox(frames: Frame[]) {
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (const f of frames)
    for (const set of [f.pose?.slice(0, 23), f.lh, f.rh])
      for (const p of set ?? []) {
        if (p[0] < -0.2 || p[0] > 1.2 || p[1] < -0.2 || p[1] > 1.2) continue;
        x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
      }
  const size = Math.max(x1 - x0, y1 - y0) * 1.25 || 1;
  // nudge up so the head has room and the torso runs off the bottom
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 + size * 0.04, size };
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
      drawGuide(ctx, remap(frames[i], box));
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
