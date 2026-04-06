import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';

const firebaseConfig = JSON.parse(atob(import.meta.env.VITE_FIREBASE_CONFIG));
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

if (import.meta.env.DEV) {
    const emulatorHost = import.meta.env.VITE_EMULATOR_AUTH_HOST;
    if (emulatorHost) {
        connectAuthEmulator(auth, emulatorHost, { disableWarnings: false });
    }
}

export { auth };
