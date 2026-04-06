import { DateTime } from 'luxon';

export const createReminderModel = (firestore) => {
    const collection = () => firestore.collection('reminders');

    return {
        async create(data) {
            const now = DateTime.utc().toISO();
            const doc = {
                patrolId: data.patrolId,
                type: 'trial_expiry',
                daysRemaining: data.daysRemaining,
                scheduledFor: data.scheduledFor,
                status: 'pending',
                channel: data.channel,
                createdAt: now,
            };
            const ref = await collection().add(doc);
            return { id: ref.id, ...doc };
        },

        async getByPatrolAndDays(patrolId, daysRemaining) {
            const snap = await collection()
                .where('patrolId', '==', patrolId)
                .where('daysRemaining', '==', daysRemaining)
                .where('type', '==', 'trial_expiry')
                .get();
            return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        },

        async getPending() {
            const snap = await collection()
                .where('status', '==', 'pending')
                .orderBy('scheduledFor')
                .get();
            return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        },

        async updateStatus(id, status) {
            await collection().doc(id).update({ status });
        },
    };
};

// Production default — lazily binds to consoleFirestore
let _reminderModel;
export const reminderModel = {
    async create(...args) {
        if (!_reminderModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _reminderModel = createReminderModel(consoleFirestore);
        }
        return _reminderModel.create(...args);
    },
    async getByPatrolAndDays(...args) {
        if (!_reminderModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _reminderModel = createReminderModel(consoleFirestore);
        }
        return _reminderModel.getByPatrolAndDays(...args);
    },
    async getPending(...args) {
        if (!_reminderModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _reminderModel = createReminderModel(consoleFirestore);
        }
        return _reminderModel.getPending(...args);
    },
    async updateStatus(...args) {
        if (!_reminderModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _reminderModel = createReminderModel(consoleFirestore);
        }
        return _reminderModel.updateStatus(...args);
    },
};
