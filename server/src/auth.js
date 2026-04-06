import { getLogger } from './logger.js';

const logger = getLogger('auth', { service: 'console-auth' }, 'auth.log');

export const createSuperAdminAuth = (auth) => async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        logger.info({ message: 'No auth token', code: 'auth/no-token', ip: req.ip });
        return res.status(403).json({ error: 'forbidden' });
    }

    try {
        const decoded = await auth.verifyIdToken(token);

        // Layer 1: Custom claim check
        if (decoded.superAdmin !== true) {
            logger.info({ message: 'Missing superAdmin claim', code: 'auth/no-claim', uid: decoded.uid });
            return res.status(403).json({ error: 'forbidden' });
        }

        // Layer 2: UID allowlist
        if (decoded.uid !== process.env.SUPER_ADMIN_UID) {
            logger.info({ message: 'UID not in allowlist', code: 'auth/uid-mismatch', uid: decoded.uid });
            return res.status(403).json({ error: 'forbidden' });
        }

        // Layer 3: MFA verification (skipped in development — emulator doesn't support TOTP)
        if (process.env.NODE_ENV !== 'development' && !decoded.firebase?.sign_in_second_factor) {
            logger.info({ message: 'MFA not verified', code: 'auth/no-mfa', uid: decoded.uid });
            return res.status(403).json({ error: 'forbidden' });
        }

        req.user = decoded;
        next();
    } catch (error) {
        logger.info({ message: 'Token verification failed', code: 'auth/invalid-token', ip: req.ip, error: error.message });
        return res.status(403).json({ error: 'forbidden' });
    }
};

// Production default instance — lazily bound so firebase.js is only imported
// when this named export is actually used (not when tests import createSuperAdminAuth).
let _superAdminAuth;
export const superAdminAuth = async (req, res, next) => {
    if (!_superAdminAuth) {
        const { consoleAuth } = await import('./firebase.js');
        _superAdminAuth = createSuperAdminAuth(consoleAuth);
    }
    return _superAdminAuth(req, res, next);
};
