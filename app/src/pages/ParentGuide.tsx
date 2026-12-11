import { Link } from 'react-router-dom';
import { useMode } from '../components/mode';
import { IMG } from '../data/images';

/* Ported from the team's Stitch design (ParentGuide). */
export default function ParentGuide() {
  const { mode } = useMode();
  return (
    <>
      <main className="flex-1">

            {/* BAND 1: Parent Coaching Hero (1:1 Split) */}
            <section id="guide-hero" className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">

                <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                      COACHING AT HOME · FOR HEARING PARENTS
                    </span>
                    {/* COMPONENT: typography-display */}
                    <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">Teach With Calm &amp; Eye Contact</h1>
                  </div>

                  <div id="panel-parent" hidden={mode !== "parent"} role="tabpanel" aria-labelledby="tab-parent" tabIndex={0} className="w-full max-w-prose">
                    <div className="torn-strip bg-paper-parchment p-gutter-lg -rotate-1 shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
                      <p className="font-body text-body-lg text-ink-coffee text-pretty">
                        You do not need to be fluent to start. Five calm minutes a day at eye level builds trust faster than long drills.
                      </p>
                    </div>
                  </div>

                  <div id="panel-child" hidden={mode !== "child"} role="tabpanel" aria-labelledby="tab-child" tabIndex={0} className="w-full max-w-prose">
                    <div className="torn-strip bg-paper-parchment p-gutter-lg rotate-1 shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
                      <p className="font-body text-body-lg text-ink-coffee text-pretty">
                        Child view: Take turns with your parent in front of the mirror and celebrate every close match together.
                      </p>
                    </div>
                  </div>

                  <Link to="/practice" className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary border-2 border-light-primary px-gutter-lg py-gutter-md rounded-none font-label hover:bg-light-primary-container hover:border-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-coffee transition-colors duration-state-change ease-state-change">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">videocam</span>
                    <span className="font-label text-label-lg">Open Practice Mirror</span>
                  </Link>
                </div>

                <div className="lg:col-span-6 flex items-center justify-center">
                  <div className="w-[340px] h-[340px] md:w-[400px] md:h-[400px] rounded-full overflow-hidden border-4 border-paper-parchment shadow-[0_12px_28px_rgba(37,25,22,0.16)] bg-paper-ochre">
                    <img src={IMG[0]} alt="Mother sitting at eye level with her child while signing" className="w-full h-full object-cover" />
                  </div>
                </div>

              </div>
            </section>

            {/* SECTION HEADER BAR */}
            <div className="bg-ink-coffee text-paper-parchment px-gutter-lg md:px-page-margin py-gutter-sm">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm">THREE GOLDEN HABITS</span>
                <span className="font-label text-label-sm">GENTLE CORRECTION AT HOME</span>
              </div>
            </div>

            {/* BAND 2: Three Golden Habits (Parchment) */}
            <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 items-stretch gap-gutter-xl">

                <div className="flex flex-col gap-gutter-md bg-paper-peach p-gutter-lg">
                  <span className="font-label text-label-lg text-light-primary">01 · EYE LEVEL</span>
                  <h2 className="font-headline text-headline-md text-ink-coffee">Sign in One Frame</h2>
                  <p className="font-body text-body-md text-ink-coffee text-balance">
                    Kneel or sit so your face and hands stay in the same sightline—facial expression carries half the meaning in ISL.
                  </p>
                </div>

                <div className="flex flex-col gap-gutter-md bg-paper-ochre p-gutter-lg">
                  <span className="font-label text-label-lg text-light-primary">02 · GENTLE FIXES</span>
                  <h2 className="font-headline text-headline-md text-ink-coffee">Model, Don&#39;t Grab</h2>
                  <p className="font-body text-body-md text-ink-coffee">
                    If a finger angle is off, repeat the sign slowly beside your child instead of pulling their fingers into place.
                  </p>
                </div>

                <div className="flex flex-col gap-gutter-md bg-paper-peach p-gutter-lg">
                  <span className="font-label text-label-lg text-light-primary">03 · REAL MOMENTS</span>
                  <h2 className="font-headline text-headline-md text-ink-coffee">Anchor to Routines</h2>
                  <p className="font-body text-body-md text-ink-coffee">
                    Use Water at meals, Play before toys, and Namaste when guests arrive so signs feel useful right away.
                  </p>
                </div>

              </div>
            </section>

          </main>
    </>
  );
}
