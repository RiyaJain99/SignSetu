import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BTN_PRIMARY, BTN_SECONDARY, Kicker, TornNote } from '../components/ui';
import { authMessage, chooseGuest, resetPassword, signIn, signInGoogle, signUp, useAccount } from '../lib/account';

const FIELD =
  'w-full bg-paper-parchment border-2 border-ink-coffee px-gutter-md py-gutter-sm font-body text-body-md text-ink-coffee placeholder:text-light-on-surface-variant/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary';

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Sign in / create a family account. Progress then syncs to every device signed in to it. */
export default function Login() {
  const account = useAccount();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/learn';
  const [tab, setTab] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (account.status === 'signedIn') nav(from === '/login' ? '/learn' : from, { replace: true });
  }, [account.status, from, nav]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNote('');
    try {
      await fn();
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(() => (tab === 'up' ? signUp(name, email, password) : signIn(email, password)));
  };
  const forgot = () => {
    if (!email.trim()) return setError('Type your email above first, then tap "Forgot password?" again.');
    run(async () => {
      await resetPassword(email);
      setNote(`We sent a reset link to ${email.trim()}. Check your inbox (and spam).`);
    });
  };
  const guest = () => {
    chooseGuest();
    nav(from === '/login' ? '/learn' : from, { replace: true });
  };

  const off = account.status === 'off';

  return (
    <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section min-h-[calc(100vh-var(--hdr,0px))]">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <Kicker>YOUR FAMILY ACCOUNT</Kicker>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">
              {tab === 'up' ? 'Learn Together, On Any Device' : 'Welcome Back To SignSetu'}
            </h1>
          </div>
          <TornNote>
            One account for the whole family. Add each child as a learner, practise on the tablet, and check their progress later from your own phone.
          </TornNote>
          <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-ink-coffee">
            {[
              ['cloud_sync', 'Progress is saved online and follows you to every device.'],
              ['family_restroom', 'A separate learner for each child, all under one sign-in.'],
              ['wifi_off', 'Works offline too. It catches up when you are back online.'],
            ].map(([icon, text]) => (
              <li key={icon} className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-light-primary" aria-hidden="true">{icon}</span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 w-full max-w-xl lg:justify-self-end">
          <div className="bg-paper-parchment border-2 border-ink-coffee p-gutter-lg md:p-gutter-xl shadow-[0_12px_28px_rgba(37,25,22,0.14)] flex flex-col gap-gutter-lg">
            {off ? (
              <div className="flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-md text-ink-coffee">Accounts are not switched on yet</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Add the Firebase keys to <code>app/.env.local</code> and restart the app. The steps are in <code>docs/firebase-setup.md</code>. Until then, progress is saved on this device.
                </p>
              </div>
            ) : (
              <>
                <div role="tablist" aria-label="Sign in or create an account" className="grid grid-cols-2 border-2 border-ink-coffee">
                  {(['in', 'up'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={tab === t}
                      onClick={() => (setTab(t), setError(''), setNote(''))}
                      className={`py-gutter-sm font-label text-label-lg transition-colors duration-state-change ease-state-change ${tab === t ? 'bg-ink-coffee text-paper-parchment' : 'bg-paper-parchment text-ink-coffee hover:bg-paper-ochre'}`}
                    >
                      {t === 'in' ? 'Sign in' : 'Create account'}
                    </button>
                  ))}
                </div>

                <button type="button" disabled={busy || account.status === 'loading'} onClick={() => run(signInGoogle)} className={`${BTN_SECONDARY} w-full`}>
                  <GoogleMark />
                  <span className="font-label text-label-lg">Continue with Google</span>
                </button>

                <div className="flex items-center gap-gutter-md" aria-hidden="true">
                  <span className="flex-1 h-px bg-ink-coffee/25" />
                  <span className="font-label text-label-sm text-light-on-surface-variant">OR WITH EMAIL</span>
                  <span className="flex-1 h-px bg-ink-coffee/25" />
                </div>

                <form onSubmit={submit} className="flex flex-col gap-gutter-md" noValidate>
                  {tab === 'up' && (
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-lg text-ink-coffee">Your name</span>
                      <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Riya" />
                    </label>
                  )}
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-ink-coffee">Email</span>
                    <input className={FIELD} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="flex items-center justify-between">
                      <span className="font-label text-label-lg text-ink-coffee">Password</span>
                      <button type="button" onClick={() => setShow(!show)} className="font-label text-label-sm text-light-primary underline underline-offset-4">
                        {show ? 'Hide' : 'Show'}
                      </button>
                    </span>
                    <input
                      className={FIELD}
                      type={show ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={tab === 'up' ? 'new-password' : 'current-password'}
                      minLength={6}
                      required
                    />
                    {tab === 'up' && <span className="font-body text-body-md text-light-on-surface-variant">At least 6 characters.</span>}
                  </label>

                  {error && (
                    <p role="alert" className="bg-light-error-container text-light-on-error-container border-l-4 border-light-error px-gutter-md py-gutter-sm font-body text-body-md">
                      {error}
                    </p>
                  )}
                  {note && (
                    <p role="status" className="bg-success/10 text-success border-l-4 border-success px-gutter-md py-gutter-sm font-body text-body-md">
                      {note}
                    </p>
                  )}

                  <button type="submit" disabled={busy || account.status === 'loading'} className={`${BTN_PRIMARY} w-full`}>
                    <span className="material-symbols-outlined" aria-hidden="true">{tab === 'up' ? 'person_add' : 'login'}</span>
                    <span className="font-label text-label-lg">{busy ? 'Please wait…' : tab === 'up' ? 'Create account' : 'Sign in'}</span>
                  </button>
                  {tab === 'in' && (
                    <button type="button" onClick={forgot} className="self-start font-label text-label-sm text-light-on-surface-variant underline underline-offset-4 hover:text-ink-coffee">
                      Forgot password?
                    </button>
                  )}
                </form>
              </>
            )}

            <div className="border-t border-ink-coffee/15 pt-gutter-md flex flex-col gap-gutter-xs">
              <button type="button" onClick={guest} className="self-start font-label text-label-lg text-ink-coffee underline decoration-accent decoration-2 underline-offset-4">
                Practise without an account
              </button>
              <span className="font-body text-body-md text-light-on-surface-variant">Progress stays on this device. You can sign in later and bring it with you.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
