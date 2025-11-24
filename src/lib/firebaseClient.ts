// This file is for your CLIENT-SIDE React components.
// It uses the "firebase/app" package.
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';

import { getAuth, connectAuthEmulator } from 'firebase/auth';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// This "singleton" pattern prevents re-initializing the app
const clientApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();

const clientDb = getFirestore(clientApp);
const clientFunctions = getFunctions(clientApp);

const clientAuth = getAuth(clientApp);

// CRITICAL: Connect to Emulators if running locally
// This tells the app: "If I'm on localhost, ignore the cloud and talk to the local emulator"
if (location.hostname === 'localhost') {
  console.log('🔌 Connecting to Firebase Emulators...');
  // Connect to Firestore Emulator (Port 8080 as per your logs)
  connectFirestoreEmulator(clientDb, '127.0.0.1', 8080);
  // Connect to Functions Emulator (Port 5001 as per your logs)
  connectFunctionsEmulator(clientFunctions, '127.0.0.1', 5001);

  connectAuthEmulator(clientAuth, 'http://127.0.0.1:9099');
}

export { clientApp, clientDb, clientFunctions, clientAuth };
