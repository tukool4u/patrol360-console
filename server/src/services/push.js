import { DateTime } from 'luxon';

export const createPushService = (firestore) => ({
    async getRecentPushLogs(limit = 50) {
        try {
            const since = DateTime.utc().minus({ days: 7 }).toISO();
            const snap = await firestore
                .collection('notificationLogs')
                .where('sentAt', '>=', since)
                .orderBy('sentAt', 'desc')
                .limit(limit)
                .get();

            const logs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            const total = logs.length;
            const failures = logs.filter((l) => l.status === 'failed' || l.error).length;
            const failureRate = total > 0 ? failures / total : 0;

            return { logs, total, failures, failureRate };
        } catch (err) {
            return { error: err.message };
        }
    },
});

// Production default — lazily binds to coreFirestore
let _pushService;
export const pushService = {
    async getRecentPushLogs(...args) {
        if (!_pushService) {
            const { coreFirestore } = await import('../firebase.js');
            _pushService = createPushService(coreFirestore);
        }
        return _pushService.getRecentPushLogs(...args);
    },
};
