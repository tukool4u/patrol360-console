import { DateTime } from 'luxon';

export const createPatrolModel = (firestore) => {
    const collection = () => firestore.collection('patrols');

    return {
        async create(id, data) {
            const now = DateTime.utc().toISO();
            const trialStart = data.trialStartDate || now;
            const trialEnd = DateTime.fromISO(trialStart, { zone: 'utc' })
                .plus({ days: 30 })
                .toISO();

            const doc = {
                name: data.name,
                region: data.region ?? null,
                division: data.division ?? null,
                status: 'trial',
                planTier: data.planTier ?? null,
                trialStartDate: trialStart,
                trialEndDate: trialEnd,
                activatedDate: null,
                suspendedDate: null,
                adminEmail: data.adminEmail,
                adminUid: null,
                hubspot: { companyId: null, contactId: null, dealId: null },
                createdAt: now,
                updatedAt: now,
            };

            await collection().doc(id).set(doc);
            return { id, ...doc };
        },

        async getById(id) {
            const snap = await collection().doc(id).get();
            if (!snap.exists) return null;
            return { id: snap.id, ...snap.data() };
        },

        async getAll(filters = {}) {
            let query = collection().orderBy('createdAt', 'desc');

            if (filters.status) {
                query = query.where('status', '==', filters.status);
            }
            if (filters.planTier) {
                query = query.where('planTier', '==', filters.planTier);
            }

            const snap = await query.get();
            return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        },

        async update(id, data) {
            const payload = { ...data, updatedAt: DateTime.utc().toISO() };
            await collection().doc(id).update(payload);
        },

        async updateStatus(id, status, extra = {}) {
            const payload = {
                status,
                ...extra,
                updatedAt: DateTime.utc().toISO(),
            };
            await collection().doc(id).update(payload);
        },
    };
};

// Production default — lazily binds to consoleFirestore so firebase.js is only
// imported when this named export is actually used (not during tests).
let _patrolModel;
export const patrolModel = {
    async create(...args) {
        if (!_patrolModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _patrolModel = createPatrolModel(consoleFirestore);
        }
        return _patrolModel.create(...args);
    },
    async getById(...args) {
        if (!_patrolModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _patrolModel = createPatrolModel(consoleFirestore);
        }
        return _patrolModel.getById(...args);
    },
    async getAll(...args) {
        if (!_patrolModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _patrolModel = createPatrolModel(consoleFirestore);
        }
        return _patrolModel.getAll(...args);
    },
    async update(...args) {
        if (!_patrolModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _patrolModel = createPatrolModel(consoleFirestore);
        }
        return _patrolModel.update(...args);
    },
    async updateStatus(...args) {
        if (!_patrolModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _patrolModel = createPatrolModel(consoleFirestore);
        }
        return _patrolModel.updateStatus(...args);
    },
};
