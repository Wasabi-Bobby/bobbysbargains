import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getFunctions } from 'firebase/functions'

const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Until .env.local is filled in, the site runs on sample data instead of crashing
export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId)

const app = isFirebaseConfigured ? initializeApp(config) : null

// App Check proves requests come from YOUR site, not a script hitting the API directly.
// Turn it on by adding VITE_RECAPTCHA_SITE_KEY; then enforce it in the Firebase console.
const appCheckKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY
if (app && appCheckKey) {
    if (import.meta.env.DEV) {
        // Local dev: prints a debug token in the browser console to register in the console
        self.FIREBASE_APPCHECK_DEBUG_TOKEN = true
    }
    initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(appCheckKey),
        isTokenAutoRefreshEnabled: true,
    })
}

export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null
export const storage = app ? getStorage(app) : null
export const functions = app ? getFunctions(app) : null
