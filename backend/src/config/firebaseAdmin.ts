import { cert, getApps, initializeApp, type AppOptions } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

const appOptions: AppOptions =
  projectId && clientEmail && privateKey
    ? {
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      }
    : projectId
      ? { projectId }
      : {};

const app = getApps().length ? getApps()[0] : initializeApp(appOptions);

export const firebaseAdminAuth = getAuth(app);
