export const createConfigModel = (firestore) => {
    const collection = () => firestore.collection('config');

    return {
        async get(docId) {
            const snap = await collection().doc(docId).get();
            if (!snap.exists) return null;
            return snap.data();
        },

        async set(docId, data) {
            await collection().doc(docId).set(data, { merge: true });
        },
    };
};

// Production default — lazily binds to consoleFirestore
let _configModel;
export const configModel = {
    async get(...args) {
        if (!_configModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _configModel = createConfigModel(consoleFirestore);
        }
        return _configModel.get(...args);
    },
    async set(...args) {
        if (!_configModel) {
            const { consoleFirestore } = await import('../firebase.js');
            _configModel = createConfigModel(consoleFirestore);
        }
        return _configModel.set(...args);
    },
};
