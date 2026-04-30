import { getApps, initializeApp, type AppOptions } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;

const appOptions: AppOptions = projectId ? { projectId } : {};

const app = getApps().length ? getApps()[0] : initializeApp(appOptions);

export const firebaseAdminAuth = getAuth(app);
