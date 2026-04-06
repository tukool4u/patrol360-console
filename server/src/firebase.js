import { cert, initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const usingEmulator = !!process.env.FIRESTORE_EMULATOR_HOST;

const getCredential = (path) => {
    if (usingEmulator) return applicationDefault();
    return cert(path);
};

// Console Firebase project — Auth + Firestore (read/write)
const consoleApp = initializeApp({
    credential: getCredential(process.env.CONSOLE_SERVICE_KEY_PATH),
    projectId: process.env.CONSOLE_FIREBASE_PROJECT_ID
}, 'console');

// Core Firebase project — Firestore (read-only) + Auth (for patroller lookup)
const coreApp = initializeApp({
    credential: getCredential(process.env.CORE_SERVICE_KEY_PATH),
    projectId: process.env.CORE_FIREBASE_PROJECT_ID
}, 'core');

export const consoleAuth = getAuth(consoleApp);
export const consoleFirestore = getFirestore(consoleApp);
export const coreAuth = getAuth(coreApp);
export const coreFirestore = getFirestore(coreApp);
