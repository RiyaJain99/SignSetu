import { Link } from 'react-router-dom';
import { SIGNS, THEMES, type Sign } from '../data/signs';

/** Placeholder lesson list; will be restyled to match the team's UI designs. */
export default function Home() {
  const themes = Object.keys(THEMES) as Sign['theme'][];
  return (
    <div className="page">
      <h1>SignSetu</h1>
      <p className="muted">Learn everyday Indian Sign Language with feedback on every sign.</p>
      {themes.map((t) => (
        <section key={t}>
          <h2>
            {THEMES[t].en} <span className="muted">/ {THEMES[t].hi}</span>
          </h2>
          <div className="grid">
            {SIGNS.filter((s) => s.theme === t).map((s) => (
              <Link key={s.id} to={`/capture?sign=${s.id}`} className="tile">
                <b>{s.en}</b>
                <span>{s.hi}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
