import { initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore'

export class FirebaseConfigError extends Error {
  constructor(missing: string[]) {
    super(`Firebase is not configured. Set ${missing.join(', ')} in .env.local (see .env.example).`)
    this.name = 'FirebaseConfigError'
  }
}

interface FirebaseServices {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

const env = import.meta.env
const useEmulators = env.VITE_FIREBASE_USE_EMULATORS === 'true'

function readConfig(): FirebaseOptions {
  const config = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  }
  if (useEmulators && !config.apiKey) return { apiKey: 'demo-key', projectId: 'demo-nextep', authDomain: 'localhost' }
  const required = { VITE_FIREBASE_API_KEY: config.apiKey, VITE_FIREBASE_PROJECT_ID: config.projectId, VITE_FIREBASE_APP_ID: config.appId }
  const missing = Object.entries(required).filter(([, v]) => !v).map(([k]) => k)
  if (missing.length) throw new FirebaseConfigError(missing)
  return config
}

let services: FirebaseServices | null = null

/** Lazily initialises Firebase; throws FirebaseConfigError when env variables are missing. */
export function getFirebase(): FirebaseServices {
  if (services) return services
  const app = initializeApp(readConfig())
  const auth = getAuth(app)
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  if (useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9199', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8180)
  }
  services = { app, auth, db }
  return services
}
