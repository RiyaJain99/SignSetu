import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMode } from '../components/mode';
import { IMG } from '../data/images';
import { useNavigate } from 'react-router-dom';

const ITEMS: [string, string][] = [["greetings", "namaste"], ["daily", "water"], ["greetings", "thank you"], ["family", "mother"], ["daily", "help"], ["family", "play"]];

/* Ported from the team's Stitch design (SignDictionary). */
export default function SignDictionary() {
  const { mode } = useMode();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const show = (cat: string, word: string) => (filter === 'all' || cat === filter) && (!q.trim() || word.includes(q.trim().toLowerCase()));
  const visible = ITEMS.filter(([c, w]) => show(c, w)).length;
  return (
    <>
      <main className="flex-1">

            {/* BAND 1: Search & Featured Sign Preview (1:1 Split) */}
            <section id="dictionary-search" className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">

                <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">
                      ISL WORD BOOK · 06 CORE SIGNS
                    </span>
                    {/* COMPONENT: typography-display */}
                    <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">Look Up Any Sign</h1>
                  </div>

                  <div id="panel-child" hidden={mode !== "child"} role="tabpanel" aria-labelledby="tab-child" tabIndex={0} className="w-full max-w-prose">
                    <p className="font-body text-body-lg text-ink-coffee text-pretty">
                      Search by everyday word or tap a category below to see hand shape, palm direction, and a live mirror link.
                    </p>
                  </div>
                  <div id="panel-parent" hidden={mode !== "parent"} role="tabpanel" aria-labelledby="tab-parent" tabIndex={0} className="w-full max-w-prose">
                    <p className="font-body text-body-lg text-ink-coffee text-pretty">
                      Parent tip: Look up a word right before you need it at home—such as Water, Help, or Play—and practice once together.
                    </p>
                  </div>

                  {/* Unboxed Bottom-Underlined Search Field */}
                  <div className="w-full max-w-md flex flex-col gap-gutter-xs">
                    <label htmlFor="sign-search-input" className="font-label text-label-sm text-ink-coffee">
                      SEARCH ISL WORD
                    </label>
                    <div className="flex items-center gap-gutter-sm border-b-2 border-ink-coffee pb-gutter-xs">
                      <span className="material-symbols-outlined text-title-md text-ink-coffee" aria-hidden="true">search</span>
                      <input id="sign-search-input" value={q} onChange={(e) => setQ(e.target.value)} type="text" placeholder="Try Namaste, Water, Help, Play..." className="w-full bg-transparent border-0 p-0 font-body text-body-md text-ink-coffee placeholder:text-light-on-surface-variant focus:ring-0" />
                    </div>
                  </div>

                  {/* Category Filter Buttons */}
                  <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter signs by topic">
                    <button type="button" data-filter="all" aria-pressed={filter === "all"} onClick={() => setFilter("all")} className={`dict-filter px-gutter-md py-gutter-xs border-2 border-ink-coffee font-label text-label-sm ${filter === "all" ? "bg-ink-coffee text-paper-parchment" : "bg-paper-parchment text-ink-coffee hover:bg-paper-ochre"}`}>
                      <span className="font-label text-label-sm">All (6)</span>
                    </button>
                    <button type="button" data-filter="greetings" aria-pressed={filter === "greetings"} onClick={() => setFilter("greetings")} className={`dict-filter px-gutter-md py-gutter-xs bg-paper-parchment text-ink-coffee border-2 border-ink-coffee font-label text-label-sm hover:bg-paper-ochre ${filter === "greetings" ? "bg-ink-coffee text-paper-parchment" : "bg-paper-parchment text-ink-coffee hover:bg-paper-ochre"}`}>
                      <span className="font-label text-label-sm">Greetings</span>
                    </button>
                    <button type="button" data-filter="daily" aria-pressed={filter === "daily"} onClick={() => setFilter("daily")} className={`dict-filter px-gutter-md py-gutter-xs bg-paper-parchment text-ink-coffee border-2 border-ink-coffee font-label text-label-sm hover:bg-paper-ochre ${filter === "daily" ? "bg-ink-coffee text-paper-parchment" : "bg-paper-parchment text-ink-coffee hover:bg-paper-ochre"}`}>
                      <span className="font-label text-label-sm">Daily Needs</span>
                    </button>
                    <button type="button" data-filter="family" aria-pressed={filter === "family"} onClick={() => setFilter("family")} className={`dict-filter px-gutter-md py-gutter-xs bg-paper-parchment text-ink-coffee border-2 border-ink-coffee font-label text-label-sm hover:bg-paper-ochre ${filter === "family" ? "bg-ink-coffee text-paper-parchment" : "bg-paper-parchment text-ink-coffee hover:bg-paper-ochre"}`}>
                      <span className="font-label text-label-sm">Family &amp; Play</span>
                    </button>
                  </div>
                </div>

                {/* Right Column: Featured Dictionary Entry Print */}
                <div className="lg:col-span-6 flex items-center justify-center">
                  <div className="w-full max-w-md bg-paper-parchment p-gutter-lg rotate-1 shadow-[0_12px_28px_rgba(37,25,22,0.16)] flex flex-col gap-gutter-md">
                    <div className="aspect-[4/3] overflow-hidden bg-paper-ochre">
                      <img id="preview-img" src={IMG[8]} alt="Help sign in Indian Sign Language" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <h2 id="preview-title" className="font-headline text-headline-md text-ink-coffee">Help</h2>
                      <span id="preview-category" className="font-label text-label-sm text-light-primary">DAILY NEEDS</span>
                    </div>
                    <p id="preview-desc" className="font-body text-body-md text-ink-coffee">
                      Rest a closed fist gently on top of your open upward palm and lift both hands slightly together.
                    </p>
                    <Link to="/practice" className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-none font-label hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-coffee transition-colors duration-state-change ease-state-change">
                      <span className="font-label text-label-lg">Practice in Mirror</span>
                    </Link>
                  </div>
                </div>

              </div>
            </section>

            {/* SECTION HEADER BAR */}
            <div className="bg-ink-coffee text-paper-parchment px-gutter-lg md:px-page-margin py-gutter-sm">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
                <span id="dict-count-label" className="font-label text-label-sm">SHOWING {visible} ISL SIGN{visible === 1 ? "" : "S"}</span>
                <span className="font-label text-label-sm">SELECT ANY ENTRY TO PREVIEW</span>
              </div>
            </div>

            {/* BAND 2: Cut-Paper Sign Directory Grid */}
            <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
              <div className="max-w-7xl mx-auto">
                <div id="dict-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 items-stretch gap-gutter-xl">

                  <button type="button" hidden={!show("greetings", "namaste")} onClick={() => navigate(`/practice?sign=${encodeURIComponent("namaste")}`)} data-cat="greetings" data-word="namaste" data-title="Namaste" data-cat-label="GREETINGS" data-desc="Bring both palms together gently at chest height with fingers pointing upward." className="dict-item group text-left flex flex-col gap-gutter-md p-gutter-md bg-paper-peach/60 hover:bg-paper-ochre transition-colors duration-state-change ease-state-change">
                    <div className="w-full aspect-[4/3] overflow-hidden">
                      <img src={IMG[1]} alt="Namaste sign" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">Namaste</span>
                      <span className="font-label text-label-sm text-light-primary">GREETINGS</span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">Palms together at chest height</span>
                  </button>

                  <button type="button" hidden={!show("daily", "water")} onClick={() => navigate(`/practice?sign=${encodeURIComponent("water")}`)} data-cat="daily" data-word="water" data-title="Water" data-cat-label="DAILY NEEDS" data-desc="Raise three fingers in a W shape and tap the side of your chin lightly twice." className="dict-item group text-left flex flex-col gap-gutter-md p-gutter-md bg-paper-peach/60 hover:bg-paper-ochre transition-colors duration-state-change ease-state-change">
                    <div className="w-full aspect-[4/3] overflow-hidden">
                      <img src={IMG[3]} alt="Water sign" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">Water</span>
                      <span className="font-label text-label-sm text-light-primary">DAILY NEEDS</span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">Three fingers tapped at chin</span>
                  </button>

                  <button type="button" hidden={!show("greetings", "thank you")} onClick={() => navigate(`/practice?sign=${encodeURIComponent("thank you")}`)} data-cat="greetings" data-word="thank you" data-title="Thank You" data-cat-label="GREETINGS" data-desc="Touch fingertips lightly to your chin, then glide your open palm forward." className="dict-item group text-left flex flex-col gap-gutter-md p-gutter-md bg-paper-peach/60 hover:bg-paper-ochre transition-colors duration-state-change ease-state-change">
                    <div className="w-full aspect-[4/3] overflow-hidden">
                      <img src={IMG[2]} alt="Thank You sign" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">Thank You</span>
                      <span className="font-label text-label-sm text-light-primary">GREETINGS</span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">Open palm forward from chin</span>
                  </button>

                  <button type="button" hidden={!show("family", "mother")} onClick={() => navigate(`/practice?sign=${encodeURIComponent("mother")}`)} data-cat="family" data-word="mother" data-title="Mother" data-cat-label="FAMILY & PLAY" data-desc="Tap your cheek gently twice with an open hand and a warm expression." className="dict-item group text-left flex flex-col gap-gutter-md p-gutter-md bg-paper-peach/60 hover:bg-paper-ochre transition-colors duration-state-change ease-state-change">
                    <div className="w-full aspect-[4/3] overflow-hidden">
                      <img src={IMG[4]} alt="Mother sign" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">Mother</span>
                      <span className="font-label text-label-sm text-light-primary">FAMILY &amp; PLAY</span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">Gentle tap near the cheek</span>
                  </button>

                  <button type="button" hidden={!show("daily", "help")} onClick={() => navigate(`/practice?sign=${encodeURIComponent("help")}`)} data-cat="daily" data-word="help" data-title="Help" data-cat-label="DAILY NEEDS" data-desc="Rest a closed fist gently on top of your open upward palm and lift both hands slightly together." className="dict-item group text-left flex flex-col gap-gutter-md p-gutter-md bg-paper-peach/60 hover:bg-paper-ochre transition-colors duration-state-change ease-state-change">
                    <div className="w-full aspect-[4/3] overflow-hidden">
                      <img src={IMG[8]} alt="Help sign" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">Help</span>
                      <span className="font-label text-label-sm text-light-primary">DAILY NEEDS</span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">Closed fist lifted on open palm</span>
                  </button>

                  <button type="button" hidden={!show("family", "play")} onClick={() => navigate(`/practice?sign=${encodeURIComponent("play")}`)} data-cat="family" data-word="play" data-title="Play" data-cat-label="FAMILY & PLAY" data-desc="Extend thumb and pinky on both hands and twist gently outward with a smile." className="dict-item group text-left flex flex-col gap-gutter-md p-gutter-md bg-paper-peach/60 hover:bg-paper-ochre transition-colors duration-state-change ease-state-change">
                    <div className="w-full aspect-[4/3] overflow-hidden">
                      <img src={IMG[9]} alt="Play sign" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <span className="font-title text-title-lg text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">Play</span>
                      <span className="font-label text-label-sm text-light-primary">FAMILY &amp; PLAY</span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">Both hands twist gently outward</span>
                  </button>

                </div>
              </div>
            </section>

          </main>
    </>
  );
}
