import { DateTime } from 'luxon';

export const createMetricsModel = (firestore) => {
    const collection = () => firestore.collection('metrics');

    return {
        async getToday() {
            const key = DateTime.utc().toISODate();
            const snap = await collection().doc(key).get();
            if (!snap.exists) {
                return { reads: 0, writes: 0, deletes: 0, requestsByRoute: {} };
            }
            const data = snap.data();
            return {
                reads: data.reads ?? 0,
                writes: data.writes ?? 0,
                deletes: data.deletes ?? 0,
                requestsByRoute: data.requestsByRoute ?? {},
            };
        },

        async getRange(days = 7) {
            const results = [];
            for (let i = 0; i < days; i++) {
                const date = DateTime.utc().minus({ days: i }).toISODate();
                const snap = await collection().doc(date).get();
                if (snap.exists) {
                    const data = snap.data();
                    results.push({
                        date,
                        reads: data.reads ?? 0,
                        writes: data.writes ?? 0,
                        deletes: data.deletes ?? 0,
                        requestsByRoute: data.requestsByRoute ?? {},
                    });
                } else {
                    results.push({ date, reads: 0, writes: 0, deletes: 0, requestsByRoute: {} });
                }
            }
            return results;
        },
    };
};

// Production default — lazily binds to consoleFirestore
let _metricsModel;
export const metricsModel = {
    async getToday(...args) {
        if (!_metricsModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _metricsModel = createMetricsModel(consoleFirestore);
        }
        return _metricsModel.getToday(...args);
    },
    async getRange(...args) {
        if (!_metricsModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _metricsModel = createMetricsModel(consoleFirestore);
        }
        return _metricsModel.getRange(...args);
    },
};
