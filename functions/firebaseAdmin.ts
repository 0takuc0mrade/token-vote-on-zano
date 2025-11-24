import * as dotenv from 'dotenv';
dotenv.config();
// This file is for your SERVER-SIDE Firebase Functions.
// It uses the "firebase-admin" package.
import {
  initializeApp,
  getApps,
  App,
  cert,
  ServiceAccount,
} from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Your service account key.
const serviceAccount: ServiceAccount = {
  projectId: process.env.MY_PROJECT_ID,
  clientEmail: process.env.MY_CLIENT_EMAIL,
  // Replace escaped newlines with actual newlines
  privateKey: (process.env.MY_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
};

// This "singleton" pattern prevents re-initializing the app
const adminApp: App = !getApps().length
  ? initializeApp({
      credential: cert(serviceAccount),
    })
  : getApps()[0]; // Get the default app

const adminDb = getFirestore(adminApp);

export { adminApp, adminDb };
