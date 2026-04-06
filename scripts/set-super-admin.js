/**
 * Sets the superAdmin custom claim on a user in the Firebase Auth emulator.
 *
 * Usage: FIREBASE_AUTH_EMULATOR_HOST=localhost:9099 node scripts/set-super-admin.js <uid>
 *
 * Run this from the repo root after creating a user in the emulator UI.
 */

import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const uid = process.argv[2];
if (!uid) {
    console.error('Usage: node scripts/set-super-admin.js <uid>');
    process.exit(1);
}

const app = initializeApp({
    credential: applicationDefault(),
    projectId: process.env.GCLOUD_PROJECT || 'patrol-core'
}, 'setup');

const auth = getAuth(app);

try {
    await auth.setCustomUserClaims(uid, { superAdmin: true });
    const user = await auth.getUser(uid);
    console.log(`✔ superAdmin claim set for ${user.email} (${uid})`);
    console.log('  Claims:', user.customClaims);
    console.log(`\nUpdate your .env:\n  SUPER_ADMIN_UID=${uid}`);
} catch (e) {
    console.error('Failed:', e.message);
    process.exit(1);
}

process.exit(0);
