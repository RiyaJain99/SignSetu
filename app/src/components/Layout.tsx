import { useEffect, useRef, type ReactNode } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useMode } from './mode';
import AccountMenu from './AccountMenu';
import { guestChosen, useAccount } from '../lib/account';
import { useProgress } from '../lib/progress';

const LINKS = [
  { to: '/learn', label: 'Learn' },
  { to: '/practice', label: 'Practice Studio' },
  { to: '/spell', label: 'Fingerspell' },
  { to: '/sentences', label: 'Sentences' },
  { to: '/quiz', label: 'Quiz' },
  { to: '/dictionary', label: 'Sign Dictionary' },
  { to: '/progress', label: 'Progress' },
  { to: '/guide', label: 'Parent Guide' },
];


/** First visit: show the sign-in page. Anyone can still choose to practise without an account. */
export function SignInGate({ children }: { children: ReactNode }) {
  const { status } = useAccount();
  const { pathname } = useLocation();
  if (status === 'signedOut' && pathname !== '/login' && !guestChosen()) return <Navigate to="/login" state={{ from: pathname }} replace />;
  return children;
}

export default function Layout() {
  const { mode, setMode } = useMode();
  const { mastered } = useProgress();
  const header = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // expose the header height so each band can fill the rest of the screen
  useEffect(() => {
    const el = header.current!;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--hdr', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // new page: start at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="min-h-screen flex flex-col bg-paper-peach text-ink-coffee font-body antialiased">
      <header ref={header} className="sticky top-0 z-50 bg-paper-parchment border-b border-ink-coffee/15 px-gutter-lg md:px-page-margin py-gutter-md">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
          <NavLink to="/learn" className="inline-flex items-center gap-gutter-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
              <circle cx="16" cy="16" r="15" fill="#C84B31" />
              <path d="M11 19V11.5C11 10.67 11.67 10 12.5 10C13.33 10 14 10.67 14 11.5V16M14 15V9.5C14 8.67 14.67 8 15.5 8C16.33 8 17 8.67 17 9.5V15.5M17 15V10.5C17 9.67 17.67 9 18.5 9C19.33 9 20 9.67 20 10.5V17.5C20 21.09 17.5 23.5 14.5 23.5C12.2 23.5 10.5 22 9.5 19.5L8.2 16.8C7.85 16.05 8.15 15.15 8.9 14.8C9.65 14.45 10.5 14.75 10.85 15.5L11 19Z" stroke="#FBF6EE" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-headline text-headline-md text-ink-coffee">SignSetu</span>
          </NavLink>

          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-gutter-lg">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-gutter-xs font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                    isActive
                      ? 'text-ink-coffee underline decoration-accent decoration-2 underline-offset-4'
                      : 'text-light-on-surface-variant hover:text-ink-coffee hover:underline underline-offset-4'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span aria-hidden="true" className="inline-block w-2.5 h-2.5 bg-accent rounded-full" />}
                    <span>{l.label}</span>
                    {l.to === '/progress' && mastered > 0 && (
                      <span role="status" aria-label={`${mastered} signs mastered`} className="inline-flex items-center justify-center min-w-6 h-6 px-gutter-sm bg-light-primary text-light-on-primary rounded-full font-label">
                        <span className="font-label text-label-sm">{mastered}</span>
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div role="tablist" aria-label="Practice mode" className="inline-flex items-center border-2 border-ink-coffee bg-paper-parchment">
            {(['child', 'parent'] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                tabIndex={mode === m ? 0 : -1}
                type="button"
                onClick={() => setMode(m)}
                className={`px-gutter-md py-gutter-sm font-label transition-colors duration-state-change ease-state-change ${mode === m ? 'bg-ink-coffee text-paper-parchment' : 'bg-paper-parchment text-ink-coffee hover:bg-paper-ochre'}`}
              >
                <span className="font-label text-label-lg">{m === 'child' ? 'Child Turn' : 'Parent Coach'}</span>
              </button>
            ))}
          </div>

          <AccountMenu />
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-paper-parchment border-t border-ink-coffee/15 px-gutter-lg md:px-page-margin py-gutter-lg">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
          <span className="font-label text-label-sm text-ink-coffee">SignSetu · Indian Sign Language Family Studio</span>
          <span className="font-body text-body-md text-light-on-surface-variant">Built for Deaf children and their parents learning together.</span>
        </div>
      </footer>
    </div>
  );
}
