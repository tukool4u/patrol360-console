export const createPatrollersService = (coreFirestore, coreAuth) => ({
    async search(query) {
        try {
            const q = query.toLowerCase();
            const patrolsSnap = await coreFirestore.collection('patrols').get();

            const results = [];
            await Promise.all(
                patrolsSnap.docs.map(async (patrolDoc) => {
                    const patrolData = patrolDoc.data();
                    const membersSnap = await coreFirestore
                        .collection('patrols')
                        .doc(patrolDoc.id)
                        .collection('members')
                        .get();

                    for (const memberDoc of membersSnap.docs) {
                        const m = memberDoc.data();
                        const fullName = `${m.firstName || ''} ${m.lastName || ''}`.toLowerCase();
                        const email = (m.email || '').toLowerCase();
                        if (fullName.includes(q) || email.includes(q)) {
                            results.push({
                                uid: memberDoc.id,
                                firstName: m.firstName || '',
                                lastName: m.lastName || '',
                                email: m.email || '',
                                patrolId: patrolDoc.id,
                                patrolName: patrolData.name || '',
                                role: m.role || '',
                                status: m.status || '',
                            });
                        }
                    }
                })
            );

            return results;
        } catch (err) {
            return { error: err.message };
        }
    },

    async getByUid(uid) {
        try {
            let authRecord;
            try {
                const user = await coreAuth.getUser(uid);
                authRecord = {
                    email: user.email || '',
                    emailVerified: user.emailVerified,
                    disabled: user.disabled,
                    lastSignInTime: user.metadata?.lastSignInTime || null,
                };
            } catch (authErr) {
                authRecord = { error: authErr.message };
            }

            const patrolsSnap = await coreFirestore.collection('patrols').get();
            const memberships = [];

            await Promise.all(
                patrolsSnap.docs.map(async (patrolDoc) => {
                    const memberDoc = await coreFirestore
                        .collection('patrols')
                        .doc(patrolDoc.id)
                        .collection('members')
                        .doc(uid)
                        .get();

                    if (memberDoc.exists) {
                        const m = memberDoc.data();
                        memberships.push({
                            patrolId: patrolDoc.id,
                            patrolName: patrolDoc.data().name || '',
                            role: m.role || '',
                            status: m.status || '',
                        });
                    }
                })
            );

            return { uid, auth: authRecord, memberships };
        } catch (err) {
            return { error: err.message };
        }
    },

    async updateAuth(uid, action) {
        try {
            if (action === 'disable') {
                await coreAuth.updateUser(uid, { disabled: true });
                return { success: true };
            }
            if (action === 'enable') {
                await coreAuth.updateUser(uid, { disabled: false });
                return { success: true };
            }
            if (action === 'resetPassword') {
                const user = await coreAuth.getUser(uid);
                const link = await coreAuth.generatePasswordResetLink(user.email);
                return { link };
            }
            return { error: 'patrollers/invalid-action' };
        } catch (err) {
            return { error: err.message };
        }
    },

    async removeFromPatrol(uid, patrolId) {
        try {
            await coreFirestore
                .collection('patrols')
                .doc(patrolId)
                .collection('members')
                .doc(uid)
                .delete();
            return { success: true };
        } catch (err) {
            return { error: err.message };
        }
    },
});

// Production default — lazily binds to coreFirestore and coreAuth
let _patrollersService;
const getService = async () => {
    if (!_patrollersService) {
        const { coreFirestore, coreAuth } = await import('../firebase.js');
        _patrollersService = createPatrollersService(coreFirestore, coreAuth);
    }
    return _patrollersService;
};

export const patrollersService = {
    async search(...args) { return (await getService()).search(...args); },
    async getByUid(...args) { return (await getService()).getByUid(...args); },
    async updateAuth(...args) { return (await getService()).updateAuth(...args); },
    async removeFromPatrol(...args) { return (await getService()).removeFromPatrol(...args); },
};
