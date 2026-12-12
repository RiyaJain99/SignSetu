import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { chooseLearner, signOut, useAccount } from '../lib/account';

/** Header control: "Sign in" when signed out; otherwise who is practising, with a quick switch. */
export default function AccountMenu() {
  const account = useAccount();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  if (account.status === 'off' || account.status === 'loading') return null;
  if (account.status === 'signedOut')
    return (
      <Link
        to="/login"
        state={{ from: pathname }}
        className="inline-flex items-center gap-gutter-xs border-2 border-ink-coffee bg-paper-parchment px-gutter-md py-gutter-sm font-label text-label-lg text-ink-coffee hover:bg-paper-ochre transition-colors duration-state-change ease-state-change"
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">login</span>
        Sign in
      </Link>
    );

  const active = account.learners.find((l) => l.id === account.activeId);
  const label = active?.name ?? account.user?.name ?? 'Account';
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-gutter-sm border-2 border-ink-coffee bg-paper-parchment pl-gutter-xs pr-gutter-sm py-gutter-xs hover:bg-paper-ochre transition-colors duration-state-change ease-state-change"
      >
        <span aria-hidden="true" className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-primary text-light-on-primary font-headline">
          {label.charAt(0).toUpperCase()}
        </span>
        <span className="font-label text-label-lg text-ink-coffee max-w-32 truncate">{label}</span>
        <span className="material-symbols-outlined text-ink-coffee" aria-hidden="true">expand_more</span>
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-gutter-sm w-72 z-50 bg-paper-parchment border-2 border-ink-coffee shadow-[0_12px_28px_rgba(37,25,22,0.18)] flex flex-col">
          <div className="px-gutter-md pt-gutter-md pb-gutter-xs">
            <span className="font-label text-label-sm text-light-primary">WHO IS PRACTISING?</span>
          </div>
          {account.learners.map((l) => (
            <button
              key={l.id}
              type="button"
              role="menuitemradio"
              aria-checked={l.id === account.activeId}
              onClick={() => (chooseLearner(l.id), setOpen(false))}
              className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm text-left font-label text-label-lg text-ink-coffee hover:bg-paper-ochre"
            >
              <span className="material-symbols-outlined text-light-primary" aria-hidden="true">
                {l.id === account.activeId ? 'radio_button_checked' : 'radio_button_unchecked'}
              </span>
              {l.name}
            </button>
          ))}
          <div className="border-t border-ink-coffee/15 mt-gutter-xs" />
          <Link role="menuitem" to="/family" onClick={() => setOpen(false)} className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm font-label text-label-lg text-ink-coffee hover:bg-paper-ochre">
            <span className="material-symbols-outlined" aria-hidden="true">family_restroom</span>
            Family &amp; learners
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => signOut()}
            className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm text-left font-label text-label-lg text-ink-coffee hover:bg-paper-ochre"
          >
            <span className="material-symbols-outlined" aria-hidden="true">logout</span>
            Sign out
          </button>
          <div className="px-gutter-md pb-gutter-md pt-gutter-xs font-body text-body-md text-light-on-surface-variant truncate">{account.user?.email}</div>
        </div>
      )}
    </div>
  );
}
