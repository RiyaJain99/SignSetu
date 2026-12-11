/**
 * Dynamic time warping between two sequences of vectors (Sakoe & Chiba 1978).
 * Returns the mean per-step distance along the optimal alignment path, so the
 * result is comparable across signs of different lengths. `band` is the
 * Sakoe-Chiba window as a fraction of the longer sequence (null = no window).
 */
export function dtw(a: number[][], b: number[][], band: number | null = 0.3): { distance: number; path: [number, number][] } {
  const n = a.length;
  const m = b.length;
  if (!n || !m) return { distance: Infinity, path: [] };
  const w = band == null ? Infinity : Math.max(Math.ceil(band * Math.max(n, m)), Math.abs(n - m));
  const d = (i: number, j: number) => {
    let s = 0;
    for (let k = 0; k < a[i].length; k++) s += (a[i][k] - b[j][k]) ** 2;
    return Math.sqrt(s);
  };
  const C = Array.from({ length: n }, () => new Float64Array(m).fill(Infinity));
  const L = Array.from({ length: n }, () => new Uint32Array(m)); // path length, for averaging
  for (let i = 0; i < n; i++) {
    const jFrom = Math.max(0, Math.floor((i * m) / n) - w);
    const jTo = Math.min(m - 1, Math.ceil((i * m) / n) + w);
    for (let j = jFrom; j <= jTo; j++) {
      const cost = d(i, j);
      if (i === 0 && j === 0) {
        C[0][0] = cost;
        L[0][0] = 1;
        continue;
      }
      let best = Infinity;
      let bl = 0;
      if (i > 0 && C[i - 1][j] < best) [best, bl] = [C[i - 1][j], L[i - 1][j]];
      if (j > 0 && C[i][j - 1] < best) [best, bl] = [C[i][j - 1], L[i][j - 1]];
      if (i > 0 && j > 0 && C[i - 1][j - 1] <= best) [best, bl] = [C[i - 1][j - 1], L[i - 1][j - 1]];
      C[i][j] = best + cost;
      L[i][j] = bl + 1;
    }
  }
  // backtrack
  const path: [number, number][] = [];
  let i = n - 1;
  let j = m - 1;
  path.push([i, j]);
  while (i > 0 || j > 0) {
    const opts: [number, number][] = [];
    if (i > 0 && j > 0) opts.push([i - 1, j - 1]);
    if (i > 0) opts.push([i - 1, j]);
    if (j > 0) opts.push([i, j - 1]);
    [i, j] = opts.reduce((x, y) => (C[y[0]][y[1]] < C[x[0]][x[1]] ? y : x));
    path.push([i, j]);
  }
  path.reverse();
  return { distance: C[n - 1][m - 1] / L[n - 1][m - 1], path };
}
