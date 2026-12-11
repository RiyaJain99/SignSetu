import type { Frame, Point3 } from './types';

const POSE_EDGES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [0, 2], [0, 5], [9, 10],
];
const HAND_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

export interface DrawStyle {
  pose: string;
  left: string;
  right: string;
  lineWidth: number;
}
export const DEFAULT_STYLE: DrawStyle = { pose: '#94a3b8', left: '#f97316', right: '#22d3ee', lineWidth: 3 };

function drawSet(ctx: CanvasRenderingContext2D, pts: Point3[] | null, edges: [number, number][], color: string, w: number, h: number, lw: number) {
  if (!pts) return;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  for (const [a, b] of edges) {
    const p = pts[a];
    const q = pts[b];
    if (!p || !q) continue;
    ctx.beginPath();
    ctx.moveTo(p[0] * w, p[1] * h);
    ctx.lineTo(q[0] * w, q[1] * h);
    ctx.stroke();
  }
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p[0] * w, p[1] * h, lw, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw a frame (normalised image coords) onto a canvas of any size. */
export function drawFrame(ctx: CanvasRenderingContext2D, f: Frame, style: DrawStyle = DEFAULT_STYLE) {
  const { width: w, height: h } = ctx.canvas;
  drawSet(ctx, f.pose, POSE_EDGES, style.pose, w, h, style.lineWidth);
  drawSet(ctx, f.lh, HAND_EDGES, style.left, w, h, style.lineWidth);
  drawSet(ctx, f.rh, HAND_EDGES, style.right, w, h, style.lineWidth);
}
