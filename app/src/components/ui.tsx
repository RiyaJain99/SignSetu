/** Shared building blocks in the SignSetu paper style. */
import type { ReactNode } from 'react';

export const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-none font-label hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-coffee transition-colors duration-state-change ease-state-change disabled:opacity-60';
export const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-gutter-sm bg-paper-parchment text-ink-coffee border-2 border-ink-coffee px-gutter-lg py-gutter-md rounded-none font-label hover:bg-paper-ochre focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change';
export const CHIP = (on: boolean) =>
  `px-gutter-md py-gutter-xs border-2 border-ink-coffee font-label text-label-sm transition-colors duration-state-change ease-state-change ${on ? 'bg-ink-coffee text-paper-parchment' : 'bg-paper-parchment text-ink-coffee hover:bg-paper-ochre'}`;

export function Bar({ left, right, light = false }: { left: ReactNode; right: ReactNode; light?: boolean }) {
  return (
    <div className={`${light ? 'bg-paper-ochre text-ink-coffee border-y border-ink-coffee/20' : 'bg-ink-coffee text-paper-parchment'} px-gutter-lg md:px-page-margin py-gutter-sm`}>
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-sm">{left}</span>
        <span className="font-label text-label-sm">{right}</span>
      </div>
    </div>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">{children}</span>;
}

export function TornNote({ children, tilt = '-rotate-1', tone = 'bg-paper-parchment' }: { children: ReactNode; tilt?: string; tone?: string }) {
  return (
    <div className={`torn-strip ${tone} p-gutter-lg ${tilt} shadow-[0_10px_24px_rgba(37,25,22,0.12)] max-w-prose`}>
      <div className="font-body text-body-lg text-ink-coffee text-pretty">{children}</div>
    </div>
  );
}
