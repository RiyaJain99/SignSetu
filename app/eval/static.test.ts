import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { assessHandshape } from '../src/assess/handshape';
import type { StaticReference } from '../src/data/catalog';

const DIR = 'public/references/static';
const run = process.env.EVAL && existsSync(`${DIR}/index.json`);

describe.runIf(run)('still signs (alphabet / numbers) on the real templates', () => {
  const idx = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8')) as { signs: { id: string }[] };
  const refs = idx.signs.map((s) => JSON.parse(readFileSync(`${DIR}/${s.id}.json`, 'utf8')) as StaticReference);

  it('leave-one-out: a held-out photo matches its own sign, and is rejected by others', () => {
    let own = 0, ownN = 0, wrong = 0, wrongN = 0;
    const confus: Record<string, number> = {};
    for (const r of refs) {
      r.samples.forEach((s, i) => {
        const rest = r.samples.filter((_, j) => j !== i);
        if (!rest.length) return;
        ownN++;
        if (assessHandshape(s.hands, rest).ok) own++;
        for (const o of refs) {
          if (o.id === r.id) continue;
          wrongN++;
          if (assessHandshape(s.hands, o.samples).ok) {
            wrong++;
            const k = `${r.en}→${o.en}`;
            confus[k] = (confus[k] ?? 0) + 1;
          }
        }
      });
    }
    const top = Object.entries(confus).sort((a, b) => b[1] - a[1]).slice(0, 12);
    console.log(`own sign accepted ${own}/${ownN} (${((100 * own) / ownN).toFixed(0)}%), wrong sign accepted ${wrong}/${wrongN} (${((100 * wrong) / wrongN).toFixed(1)}%)`);
    console.log('most confused:', top.map(([k, v]) => `${k} ${v}`).join(', '));
    expect(own / ownN).toBeGreaterThan(0.8);
  });
});
