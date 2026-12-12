/**
 * Firebase setup. Keys come from app/.env.local (see docs/firebase-setup.md), never from the repo.
 * Without keys the app runs exactly as before: guest mode, progress kept on this device only.
 */
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, memoryLocalCache, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
};

/** true once the four required keys are set in app/.env.local */
export const firebaseReady = !!(config.apiKey && config.authDomain && config.projectId && config.appId);

let auth: Auth | null = null;
let db: Firestore | null = null;

if (firebaseReady) {
  const app = initializeApp(config);
  auth = getAuth(app);
  // offline first: reads come from the on-device cache, writes queue up until the network is back
  let cache;
  try {
    cache = persistentLocalCache({ tabManager: persistentMultipleTabManager() });
  } catch {
    cache = memoryLocalCache();
  }
  db = initializeFirestore(app, { localCache: cache });
  // local testing against the Firebase emulators (VITE_FIREBASE_EMULATOR=1)
  if (env.VITE_FIREBASE_EMULATOR === '1') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
}

export { auth, db };
