import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, doc, setDoc, collection, addDoc, serverTimestamp, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

/**
 * Returns true if Firebase/Firestore environment variables are configured with valid values.
 */
export function isFirestoreConfigured(): boolean {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;

  if (!apiKey || !projectId) return false;
  if (apiKey === 'your-api-key' || projectId === 'your-project-id') return false;

  return true;
}

// Initialize Firebase App singleton safely
const app: FirebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Cloud Firestore singleton
export const db: Firestore = getFirestore(app);

/**
 * Recursively strips keys with undefined values because Firestore rejects objects containing undefined.
 */
export function cleanFirestorePayload<T>(obj: T): T {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(cleanFirestorePayload) as unknown as T;
  }
  if (obj instanceof Date || typeof (obj as any).toMillis === 'function') {
    return obj;
  }
  const cleaned: Record<string, any> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      cleaned[key] = cleanFirestorePayload(val);
    }
  }
  return cleaned as T;
}

/**
 * Database helper that writes to Cloud Firestore, falling back to console log if credentials are unset.
 */
export async function logDatabase(collectionName: string, data: any) {
  if (!isFirestoreConfigured()) {
    console.warn(`[Firestore Unconfigured] Falling back to Console Log for Collection: ${collectionName}`);
    console.log(`[DB Write Log]`, data);
    return { error: null, fallback: true, data };
  }

  try {
    const rawPayload = {
      ...data,
      server_timestamp: serverTimestamp(),
    };
    const payload = cleanFirestorePayload(rawPayload);

    if (collectionName === 'sessions' || collectionName === 'demographics' || collectionName === 'design_feedback_survey') {
      const docId = data.session_id;
      if (!docId) {
        throw new Error(`Missing session_id for ${collectionName} write.`);
      }
      await setDoc(doc(db, collectionName, docId), payload, { merge: true });
    } else {
      await addDoc(collection(db, collectionName), payload);
    }
    return { error: null, payload };
  } catch (err) {
    console.error(`Firestore write error on ${collectionName}:`, err);
    return { error: err };
  }
}
