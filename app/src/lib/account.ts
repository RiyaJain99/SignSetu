/**
 * Accounts and synced progress (Firebase Auth + Firestore).
 *
 * One account per family (email or Google). Inside it, each person who practises is a "learner"
 * (for example "Riya" and "Aarav"), with their own progress. Any device signed in to the family
 * account sees every learner, so a parent can check a child's progress from their own phone.
 *
 * Cloud layout: families/{uid} (name, email) and families/{uid}/learners/{learnerId}
 * (name, createdAt, updatedAt, progress: { store, meta }). Security rules: firestore.rules.
 */
import { useSyncExternalStore } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc, type DocumentReference } from 'firebase/firestore';
import { auth, db, firebaseReady } from './firebase';
import {
  clearGuestProgress,
  guestProgress,
  hasProgress,
  mergeProgress,
  mergeRemote,
  normalize,
  setProgressScope,
  type ProgressData,
} from './progress';

export interface Learner {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  progress: ProgressData;
}
export interface AccountState {
  /** off = no Firebase keys yet; loading = checking for a saved sign-in */
  status: 'off' | 'loading' | 'signedOut' | 'signedIn';
  user: { uid: string; name: string; email: string; photo: string | null } | null;
  learners: Learner[];
  /** learners have loaded from the cloud (or its offline cache) */
  learnersReady: boolean;
  activeId: string | null;
  /** progress made on this device while signed out that is not in the account yet */
  guestPending: ProgressData | null;
}

let state: AccountState = {
  status: firebaseReady ? 'loading' : 'off',
  user: null,
  learners: [],
  learnersReady: false,
  activeId: null,
  guestPending: null,
};
const listeners = new Set<() => void>();
function set(patch: Partial<AccountState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useAccount() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

/* ---------- writing progress to the cloud (debounced, flushed on switch / hide) ---------- */

let pending: { ref: DocumentReference; data: ProgressData } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
function flush() {
  clearTimeout(timer);
  if (!pending) return;
  const { ref, data } = pending;
  pending = null;
  // replaces the whole progress field; Firestore queues it while offline
  updateDoc(ref, { progress: data, updatedAt: serverTimestamp() }).catch((e) => console.warn('[sync] save failed', e));
}
function queueWrite(ref: DocumentReference, data: ProgressData) {
  if (pending && pending.ref.path !== ref.path) flush();
  pending = { ref, data };
  clearTimeout(timer);
  timer = setTimeout(flush, 1200);
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  window.addEventListener('pagehide', flush);
}

/* ---------- learners ---------- */

const learnersCol = (uid: string) => collection(db!, 'families', uid, 'learners');
const learnerRef = (uid: string, id: string) => doc(db!, 'families', uid, 'learners', id);
const activeKey = (uid: string) => `signsetu.learner.${uid}`;
const toMs = (t: unknown) => (t && typeof t === 'object' && 'toMillis' in t ? (t as { toMillis: () => number }).toMillis() : typeof t === 'number' ? t : Date.now());

/** Make `id` the learner whose progress the app shows and records. */
function activate(uid: string, id: string) {
  flush();
  localStorage.setItem(activeKey(uid), id);
  const ref = learnerRef(uid, id);
  setProgressScope(`${uid}/${id}`, (d) => queueWrite(ref, d));
  set({ activeId: id });
  const l = state.learners.find((x) => x.id === id);
  if (l) syncActive(uid, l);
}

/** merge the cloud copy of the active learner into this device; push back anything the cloud lacks */
function syncActive(uid: string, l: Learner) {
  const out = mergeRemote(l.progress);
  if (out) queueWrite(learnerRef(uid, l.id), out);
}

/** name used for the first learner of a new account (sign-up sets it before the profile name is saved) */
let firstName = '';
let creatingFirst = false;

function watchLearners(uid: string, user: User) {
  return onSnapshot(learnersCol(uid), { includeMetadataChanges: true }, async (snap) => {
    const learners: Learner[] = snap.docs
      .map((d) => {
        const x = d.data();
        return { id: d.id, name: String(x.name ?? 'Learner'), createdAt: toMs(x.createdAt), updatedAt: toMs(x.updatedAt), progress: normalize(x.progress) };
      })
      .sort((a, b) => a.createdAt - b.createdAt);

    // a brand-new device can have an empty offline cache: wait for the server before deciding "no learners yet"
    if (!learners.length && snap.metadata.fromCache) return;

    if (!learners.length) {
      if (creatingFirst) return;
      creatingFirst = true;
      // new account: the first learner gets whatever was practised on this device before signing in
      const guest = guestProgress();
      const name = firstName || user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Learner 1';
      setDoc(doc(db!, 'families', uid), { name: user.displayName ?? name, email: user.email ?? '', createdAt: serverTimestamp() }, { merge: true }).catch(() => {});
      await addDoc(learnersCol(uid), { name, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), progress: guest });
      if (hasProgress(guest)) clearGuestProgress();
      creatingFirst = false;
      return;
    }

    const guest = guestProgress();
    set({ learners, learnersReady: true, guestPending: hasProgress(guest) ? guest : null });
    const saved = localStorage.getItem(activeKey(uid));
    const want = learners.find((l) => l.id === state.activeId) ?? learners.find((l) => l.id === saved) ?? learners[0];
    if (want.id !== state.activeId) activate(uid, want.id);
    else syncActive(uid, want);
  });
}

export function chooseLearner(id: string) {
  if (state.user) activate(state.user.uid, id);
}

export async function addLearner(name: string) {
  // wait until the account's learners have loaded, so a new account still gets its first learner
  if (!state.user || !state.learnersReady) return;
  const ref = await addDoc(learnersCol(state.user.uid), {
    name: name.trim() || 'Learner',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    progress: normalize(undefined),
  });
  return ref.id;
}

export async function renameLearner(id: string, name: string) {
  if (!state.user || !name.trim()) return;
  await updateDoc(learnerRef(state.user.uid, id), { name: name.trim() });
}

/** Delete a learner and their progress. The last learner cannot be removed. */
export async function removeLearner(id: string) {
  if (!state.user || state.learners.length < 2) return;
  const uid = state.user.uid;
  if (state.activeId === id) activate(uid, state.learners.find((l) => l.id !== id)!.id);
  await deleteDoc(learnerRef(uid, id));
  localStorage.removeItem(`signsetu.p.${uid}/${id}.progress`);
  localStorage.removeItem(`signsetu.p.${uid}/${id}.meta`);
}

/** Add the signed-out progress on this device to a learner, then clear it from guest mode. */
export async function importGuest(id: string) {
  const l = state.learners.find((x) => x.id === id);
  if (!state.user || !l || !state.guestPending) return;
  const merged = mergeProgress(l.progress, state.guestPending);
  if (state.activeId === id) mergeRemote(merged);
  flush();
  await updateDoc(learnerRef(state.user.uid, id), { progress: merged, updatedAt: serverTimestamp() });
  clearGuestProgress();
  set({ guestPending: null });
}

export function discardGuest() {
  clearGuestProgress();
  set({ guestPending: null });
}

/* ---------- auth ---------- */

let stopLearners: (() => void) | null = null;
if (auth) {
  onAuthStateChanged(auth, (user) => {
    stopLearners?.();
    stopLearners = null;
    if (!user) {
      flush();
      setProgressScope(null);
      set({ status: 'signedOut', user: null, learners: [], learnersReady: false, activeId: null, guestPending: null });
      return;
    }
    set({
      status: 'signedIn',
      user: { uid: user.uid, name: user.displayName || firstName || user.email?.split('@')[0] || '', email: user.email ?? '', photo: user.photoURL },
      learners: [],
      learnersReady: false,
      activeId: null,
    });
    // show this device's copy straight away (offline too) while the cloud copy loads
    const saved = localStorage.getItem(activeKey(user.uid));
    if (saved) activate(user.uid, saved);
    stopLearners = watchLearners(user.uid, user);
  });
}

/** Friendly text for Firebase error codes. */
export function authMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'That email address does not look right.',
    'auth/missing-password': 'Please type a password.',
    'auth/weak-password': 'Use at least 6 characters for the password.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in instead.',
    'auth/invalid-credential': 'Email or password is wrong. Check them, or reset your password.',
    'auth/wrong-password': 'Email or password is wrong. Check them, or reset your password.',
    'auth/user-not-found': 'No account with this email yet. Create one instead.',
    'auth/too-many-requests': 'Too many tries. Wait a minute, then try again.',
    'auth/network-request-failed': 'No internet connection. You can keep practising and sign in later.',
    'auth/popup-closed-by-user': 'The Google window was closed before signing in.',
    'auth/cancelled-popup-request': 'The Google window was closed before signing in.',
    'auth/unauthorized-domain': 'This web address is not allowed to sign in yet. Add it under Authentication > Settings > Authorized domains in Firebase.',
    'auth/operation-not-allowed': 'This sign-in method is switched off. Turn it on under Authentication > Sign-in method in Firebase.',
    'auth/configuration-not-found': 'Sign-in is not switched on yet. Turn on Email/Password and Google under Authentication > Sign-in method in Firebase.',
  };
  return map[code] ?? `Something went wrong (${code || String(e)}). Please try again.`;
}

export async function signUp(name: string, email: string, password: string) {
  firstName = name.trim().split(' ')[0];
  const cred = await createUserWithEmailAndPassword(auth!, email.trim(), password);
  if (name.trim()) {
    await updateProfile(cred.user, { displayName: name.trim() });
    if (state.user) set({ user: { ...state.user, name: name.trim() } });
  }
}

export async function signIn(email: string, password: string) {
  await signInWithEmailAndPassword(auth!, email.trim(), password);
}

export async function signInGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth!, provider);
  } catch (e) {
    // installed app / strict browsers may block pop-ups: go to Google in the same tab instead
    if ((e as { code?: string }).code === 'auth/popup-blocked') await signInWithRedirect(auth!, provider);
    else throw e;
  }
}

export async function resetPassword(email: string) {
  await sendPasswordResetEmail(auth!, email.trim());
}

export async function signOut() {
  flush();
  await fbSignOut(auth!);
}

/** Guests who chose "practise without an account" are not sent to the sign-in page again. */
const GUEST_OK = 'signsetu.guest.ok';
export const guestChosen = () => localStorage.getItem(GUEST_OK) === '1';
export const chooseGuest = () => localStorage.setItem(GUEST_OK, '1');
