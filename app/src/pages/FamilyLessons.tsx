import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMode } from '../components/mode';
import { IMG } from '../data/images';

/* Ported from the team's Stitch design (FamilyLessons). */
export default function FamilyLessons() {
  const { mode } = useMode();
  const [plan, setPlan] = useState(false);
  return (
    <>
      <main className="flex-1">

            {/* BAND 1: Lesson Path Hero (1:1 Split) */}
            <section id="lesson-overview" className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">

                {/* Left Column */}
                <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                      ISL FAMILY CURRICULUM · UNIT 01
                    </span>
                    {/* COMPONENT: typography-display */}
                    <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">Everyday Signs, Step by Step</h1>
                  </div>

                  <div id="panel-child" hidden={mode !== "child"} role="tabpanel" aria-labelledby="tab-child" tabIndex={0} className="w-full max-w-prose">
                    <div className="torn-strip bg-paper-parchment p-gutter-lg -rotate-1 shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
                      <p className="font-body text-body-lg text-ink-coffee text-pretty">
                        Short 5-minute sessions built for a parent and child to sign together during morning routines and mealtimes.
                      </p>
                    </div>
                  </div>

                  <div id="panel-parent" hidden={mode !== "parent"} role="tabpanel" aria-labelledby="tab-parent" tabIndex={0} className="w-full max-w-prose">
                    <div className="torn-strip bg-paper-parchment p-gutter-lg rotate-1 shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
                      <p className="font-body text-body-lg text-ink-coffee text-pretty">
                        Parent pacing: Introduce one new sign every two days and revisit mastered signs at breakfast or bedtime.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-md">
                    {/* COMPONENT: badge-success */}
                    <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success text-on-success rounded-none font-label">
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>
                      <span className="font-label text-label-sm">3 of 12 Signs Mastered</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                    {/* COMPONENT: button-with-icon */}
                    <Link to="/practice" className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary border-2 border-light-primary px-gutter-lg py-gutter-md rounded-none font-label hover:bg-light-primary-container hover:border-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-coffee transition-colors duration-state-change ease-state-change">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">play_arrow</span>
                      <span className="font-label text-label-lg">Resume Unit 01</span>
                    </Link>

                    {/* COMPONENT: button-secondary */}
                    <button id="btn-weekly-plan" onClick={() => setPlan((p) => !p)} aria-expanded={plan} type="button" className="inline-flex items-center justify-center gap-gutter-sm bg-paper-parchment text-ink-coffee border-2 border-ink-coffee px-gutter-lg py-gutter-md rounded-none font-label hover:bg-paper-ochre focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change">
                      <span className="font-label text-label-lg">View Weekly Plan</span>
                    </button>
                  </div>

                  <div id="weekly-plan-drawer" hidden={!plan} className="w-full max-w-prose border-l-2 border-ink-coffee pl-gutter-md py-gutter-xs">
                    <p className="font-body text-body-md text-ink-coffee">
                      Mon–Tue: Namaste &amp; Hello · Wed–Thu: Water &amp; Thank You · Fri: Review together in the mirror.
                    </p>
                  </div>
                </div>

                {/* Right Column: Cut-Paper Lesson Collage */}
                <div className="lg:col-span-7 relative flex items-center justify-center min-h-[440px] py-gutter-lg">
                  <svg width="110" height="72" viewBox="0 0 110 72" fill="none" aria-hidden="true" className="hidden md:block absolute top-4 left-8 opacity-80">
                    <path d="M8 54C26 20 60 12 96 26" stroke="#251916" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 6" />
                    <path d="M88 18L100 27L86 33" stroke="#251916" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>

                  <div className="w-[340px] h-[340px] md:w-[400px] md:h-[400px] rounded-full overflow-hidden border-4 border-paper-parchment shadow-[0_12px_28px_rgba(37,25,22,0.16)] bg-paper-ochre">
                    <img src={IMG[5]} alt="Father and son practicing Indian Sign Language greetings on a sunlit veranda" className="w-full h-full object-cover" />
                  </div>

                  <div className="absolute -bottom-2 right-2 md:right-6 w-[185px] md:w-[210px] bg-paper-parchment p-gutter-sm pb-gutter-md rotate-3 shadow-[0_10px_24px_rgba(37,25,22,0.18)]">
                    <div className="aspect-square overflow-hidden bg-paper-ochre">
                      <img src={IMG[1]} alt="Namaste lesson card" className="w-full h-full object-cover" />
                    </div>
                    <div className="pt-gutter-sm flex items-center justify-between gap-gutter-xs">
                      <span className="font-label text-label-sm text-ink-coffee">UNIT 01 · GREETINGS</span>
                      <span className="inline-block w-2 h-2 rounded-full bg-accent" aria-hidden="true"></span>
                    </div>
                  </div>
                </div>

              </div>
            </section>

            {/* SECTION HEADER BAR 1 */}
            <div className="bg-ink-coffee text-paper-parchment px-gutter-lg md:px-page-margin py-gutter-sm">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm">UNIT 02 · AT THE TABLE</span>
                <span className="font-label text-label-sm">4 SIGNS · 5 MIN SESSION</span>
              </div>
            </div>

            {/* BAND 2: Unit 02 Mealtime Signs (1:1 Split on Parchment) */}
            <section id="unit-mealtime" className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">

                <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-display text-display-md-mobile md:text-display-md text-ink-coffee text-balance">
                      02 · Mealtime &amp; Water
                    </h2>
                    <p className="font-title text-title-lg text-light-on-surface-variant">
                      Everyday requests around the kitchen table
                    </p>
                  </div>

                  <div className="flex flex-col gap-gutter-md max-w-prose">
                    <div className="flex items-start gap-gutter-md">
                      <span className="font-label text-label-lg text-light-primary shrink-0">01</span>
                      <p className="font-body text-body-md text-ink-coffee text-balance">
                        Practice Water, Milk, Eat, and More using clear chin and mouth-area hand shapes.
                      </p>
                    </div>
                    <div className="flex items-start gap-gutter-md">
                      <span className="font-label text-label-lg text-light-primary shrink-0">02</span>
                      <p className="font-body text-body-md text-ink-coffee text-balance">
                        Use the live mirror check to confirm finger spacing before trying at dinner.
                      </p>
                    </div>
                  </div>

                  <div className="torn-strip bg-paper-ochre p-gutter-md rotate-1 max-w-prose">
                    <p className="font-body text-body-md text-ink-coffee">
                      Parent note: Sign Water each time you pour a glass so your child connects the gesture with real life.
                    </p>
                  </div>

                  {/* COMPONENT: button-primary */}
                  <Link to="/practice" className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-none font-label hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-coffee transition-colors duration-state-change ease-state-change">
                    <span className="font-label text-label-lg">Start Table Signs</span>
                  </Link>
                </div>

                <div className="lg:col-span-6 flex flex-col items-end gap-gutter-lg">
                  <div className="w-full max-w-md aspect-[4/3] overflow-hidden blob-cut bg-paper-ochre">
                    <img src={IMG[6]} alt="Mother and child signing mealtime words at a wooden breakfast table" className="w-full h-full object-cover" />
                  </div>

                  <div className="flex items-center gap-gutter-md bg-paper-ochre p-gutter-sm -rotate-1 shadow-[0_8px_20px_rgba(37,25,22,0.12)]">
                    <div className="w-24 h-24 overflow-hidden shrink-0">
                      <img src={IMG[3]} alt="Water sign thumbnail" className="w-full h-full object-cover" />
                    </div>
                    <div className="pr-gutter-sm max-w-[220px]">
                      <span className="font-label text-label-sm text-light-primary block">KEY SIGN</span>
                      <p className="font-body text-body-md text-ink-coffee">
                        Water uses three raised fingers tapped gently at the chin.
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </section>

            {/* SECTION HEADER BAR 2 */}
            <div className="bg-paper-ochre text-ink-coffee border-y border-ink-coffee/20 px-gutter-lg md:px-page-margin py-gutter-sm">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm">MORE FAMILY UNITS · UNITS 03 &amp; 04</span>
                <span className="font-label text-label-sm">OPEN ANY UNIT IN PRACTICE STUDIO</span>
              </div>
            </div>

            {/* BAND 3: Upcoming Lesson Units Strip */}
            <section id="more-units" className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
                <div className="flex flex-wrap items-baseline justify-between gap-gutter-md">
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-ink-coffee">
                    Continue Your Path
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Each unit pairs 4 everyday signs with calm mirror checks.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 items-stretch gap-gutter-xl">
                  {/* Unit 03: Feelings */}
                  <Link to="/practice" className="group flex flex-col sm:flex-row items-center gap-gutter-lg bg-paper-parchment p-gutter-lg shadow-[0_8px_20px_rgba(37,25,22,0.10)] hover:-rotate-1 transition-transform duration-surface-enter ease-surface-enter">
                    <div className="w-36 h-36 rounded-full overflow-hidden border-4 border-paper-ochre shrink-0">
                      <img src={IMG[7]} alt="Feelings and Smiles unit" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col items-start gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-primary">UNIT 03 · 4 SIGNS</span>
                      <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">Feelings &amp; Smiles</span>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        Happy, Sad, Help, and Love with gentle facial expression cues.
                      </p>
                    </div>
                  </Link>

                  {/* Unit 04: People at Home */}
                  <Link to="/practice" className="group flex flex-col sm:flex-row items-center gap-gutter-lg bg-paper-parchment p-gutter-lg shadow-[0_8px_20px_rgba(37,25,22,0.10)] hover:rotate-1 transition-transform duration-surface-enter ease-surface-enter">
                    <div className="w-36 h-36 overflow-hidden border-4 border-paper-ochre shrink-0">
                      <img src={IMG[4]} alt="People at Home unit" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col items-start gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-primary">UNIT 04 · 4 SIGNS</span>
                      <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">People at Home</span>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        Mother, Father, Sister, and Friend for everyday family stories.
                      </p>
                    </div>
                  </Link>
                </div>
              </div>
            </section>

          </main>
    </>
  );
}
