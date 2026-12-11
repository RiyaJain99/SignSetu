import { Link } from 'react-router-dom';
import { useMode } from '../components/mode';
import { IMG } from '../data/images';

/* Ported from the team's Stitch design (Milestones). */
export default function Milestones() {
  const { mode } = useMode();
  return (
    <>
      <main className="flex-1">

            {/* BAND 1: Scrapbook Progress Summary (1:1 Split) */}
            <section id="milestones-hero" className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">

                <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                      FAMILY SCRAPBOOK · WEEK 01
                    </span>
                    {/* COMPONENT: typography-display */}
                    <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">3 Signs Mastered Together</h1>
                  </div>

                  <div id="panel-child" hidden={mode !== "child"} role="tabpanel" aria-labelledby="tab-child" tabIndex={0} className="w-full max-w-prose">
                    <div className="torn-strip bg-paper-parchment p-gutter-lg -rotate-1 shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
                      <p className="font-body text-body-lg text-ink-coffee text-pretty">
                        You earned stamps for Namaste, Water, and Thank You this week. Try Mother next to unlock your fourth stamp!
                      </p>
                    </div>
                  </div>

                  <div id="panel-parent" hidden={mode !== "parent"} role="tabpanel" aria-labelledby="tab-parent" tabIndex={0} className="w-full max-w-prose">
                    <div className="torn-strip bg-paper-parchment p-gutter-lg rotate-1 shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
                      <p className="font-body text-body-lg text-ink-coffee text-pretty">
                        Parent summary: 5-day calm practice streak, averaging 6 minutes per evening together.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-xl pt-gutter-xs">
                    <div className="flex flex-col">
                      <span className="font-display text-display-md text-light-primary tabular-nums">5</span>
                      <span className="font-label text-label-sm text-ink-coffee">DAY STREAK</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-display text-display-md text-ink-coffee tabular-nums">3/12</span>
                      <span className="font-label text-label-sm text-ink-coffee">SIGNS STAMPED</span>
                    </div>
                  </div>

                  <Link to="/practice" className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-none font-label hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-coffee transition-colors duration-state-change ease-state-change">
                    <span className="font-label text-label-lg">Practice Mother Next</span>
                  </Link>
                </div>

                <div className="lg:col-span-6 flex items-center justify-center">
                  <div className="w-[340px] h-[340px] md:w-[400px] md:h-[400px] rounded-full overflow-hidden border-4 border-paper-parchment shadow-[0_12px_28px_rgba(37,25,22,0.16)] bg-paper-ochre">
                    <img src={IMG[7]} alt="Smiling child celebrating mastered Indian Sign Language signs" className="w-full h-full object-cover" />
                  </div>
                </div>

              </div>
            </section>

            {/* SECTION HEADER BAR */}
            <div className="bg-ink-coffee text-paper-parchment px-gutter-lg md:px-page-margin py-gutter-sm">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm">EARNED SIGN STAMPS</span>
                <span className="font-label text-label-sm">TAP ANY STAMP TO REVISIT IN MIRROR</span>
              </div>
            </div>

            {/* BAND 2: Earned Stamp Prints (Parchment) */}
            <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 items-stretch gap-gutter-xl">

                <Link to="/practice" className="group flex flex-col items-start gap-gutter-md bg-paper-peach p-gutter-lg shadow-[0_8px_18px_rgba(37,25,22,0.10)] hover:-rotate-1 transition-transform duration-surface-enter ease-surface-enter">
                  <div className="w-full aspect-square overflow-hidden">
                    <img src={IMG[1]} alt="Namaste stamp" className="w-full h-full object-cover" />
                  </div>
                  {/* COMPONENT: badge-success */}
                  <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success text-on-success rounded-none font-label">
                    <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>
                    <span className="font-label text-label-sm">Mastered · Mon</span>
                  </span>
                  <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">01 · Namaste</span>
                </Link>

                <Link to="/practice" className="group flex flex-col items-start gap-gutter-md bg-paper-ochre p-gutter-lg shadow-[0_8px_18px_rgba(37,25,22,0.10)] hover:rotate-1 transition-transform duration-surface-enter ease-surface-enter">
                  <div className="w-full aspect-square overflow-hidden">
                    <img src={IMG[3]} alt="Water stamp" className="w-full h-full object-cover" />
                  </div>
                  {/* COMPONENT: badge-success */}
                  <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success text-on-success rounded-none font-label">
                    <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>
                    <span className="font-label text-label-sm">Mastered · Wed</span>
                  </span>
                  <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">02 · Water</span>
                </Link>

                <Link to="/practice" className="group flex flex-col items-start gap-gutter-md bg-paper-peach p-gutter-lg shadow-[0_8px_18px_rgba(37,25,22,0.10)] hover:-rotate-1 transition-transform duration-surface-enter ease-surface-enter">
                  <div className="w-full aspect-square overflow-hidden">
                    <img src={IMG[2]} alt="Thank You stamp" className="w-full h-full object-cover" />
                  </div>
                  {/* COMPONENT: badge-success */}
                  <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success text-on-success rounded-none font-label">
                    <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>
                    <span className="font-label text-label-sm">Mastered · Fri</span>
                  </span>
                  <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">03 · Thank You</span>
                </Link>

              </div>
            </section>

          </main>
    </>
  );
}
