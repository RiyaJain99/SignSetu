import { useEffect, useState } from 'react';
import { loadStaticReference, type SignEntry, type StaticReference } from '../data/catalog';
import type { Point3 } from '../lib/types';

const BONES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];
const TIPS = [4, 8, 12, 16, 20];
const PALM = [0, 1, 5, 9, 13, 17];

/**
 * Picture of a still sign (letter / number): the hand shape from the template photos,
 * drawn as a cut-paper hand, with the letter beside it. Mirrored so it matches the selfie mirror.
 */
export default function HandShapeVisual({ sign, className = '', showLabel = true }: { sign: SignEntry; className?: string; showLabel?: boolean }) {
  const [ref, setRef] = useState<StaticReference | null>(null);
  useEffect(() => {
    let live = true;
    if (sign.hasReference) loadStaticReference(sign.id).then((r) => live && setRef(r));
    return () => {
      live = false;
    };
  }, [sign.id, sign.hasReference]);

  const hands = ref?.samples[0]?.hands ?? [];
  const pts = hands.flat();
  let body = null;
  if (pts.length) {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const size = Math.max(x1 - x0, y1 - y0) * 1.2 || 1;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    // 0..100 box, mirrored horizontally
    const P = (p: Point3) => [50 - ((p[0] - cx) / size) * 100, 50 + ((p[1] - cy) / size) * 100] as const;
    const w = 100 / size;
    const palmPx = (h: Point3[]) => Math.hypot(h[9][0] - h[0][0], h[9][1] - h[0][1]) * w;
    body = hands.map((h, hi) => {
      const k = palmPx(h);
      return (
        <g key={hi}>
          <polygon points={PALM.map((i) => P(h[i]).join(',')).join(' ')} fill="#D9BFA3" stroke="#251916" strokeWidth={k * 0.06} strokeLinejoin="round" />
          {BONES.map(([a, b]) => {
            const [ax, ay] = P(h[a]);
            const [bx, by] = P(h[b]);
            return <line key={`${a}-${b}`} x1={ax} y1={ay} x2={bx} y2={by} stroke="#251916" strokeWidth={k * 0.32} strokeLinecap="round" />;
          })}
          {BONES.map(([a, b]) => {
            const [ax, ay] = P(h[a]);
            const [bx, by] = P(h[b]);
            return <line key={`f${a}-${b}`} x1={ax} y1={ay} x2={bx} y2={by} stroke="#D9BFA3" strokeWidth={k * 0.2} strokeLinecap="round" />;
          })}
          {TIPS.map((i) => {
            const [x, y] = P(h[i]);
            return <circle key={i} cx={x} cy={y} r={k * 0.07} fill="#C84B31" />;
          })}
        </g>
      );
    });
  }

  return (
    <div className={`relative w-full h-full bg-paper-parchment flex items-center justify-center ${className}`}>
      {body ? (
        <svg viewBox="0 0 100 100" className="w-[86%] h-[86%]" role="img" aria-label={`Hand shape for ${sign.en} in Indian Sign Language`}>
          {body}
        </svg>
      ) : (
        <span className="font-display text-[clamp(3rem,40cqw,8rem)] text-ink-coffee leading-none" aria-label={`${sign.category} ${sign.en}`}>
          {sign.en}
        </span>
      )}
      {showLabel && body && (
        <span className="absolute top-2 left-3 font-display text-headline-lg text-light-primary leading-none" aria-hidden="true">
          {sign.en}
        </span>
      )}
    </div>
  );
}
