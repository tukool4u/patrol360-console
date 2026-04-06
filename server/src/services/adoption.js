import { DateTime } from 'luxon';
import { adoptionThresholds } from '../config/adoptionThresholds.js';

const computeLevel = (feature, count) => {
    const t = adoptionThresholds[feature];
    if (!t) return 'inactive';
    if (count >= t.active) return 'active';
    if (count >= t.low) return 'low';
    return 'inactive';
};

export const createAdoptionService = (coreFirestore, patrolModel) => {
    const countDocs = async (collectionName, patrolId, dateField, days) => {
        const since = DateTime.utc().minus({ days }).toJSDate();
        const snap = await coreFirestore
            .collection(collectionName)
            .where('patrolId', '==', patrolId)
            .where(dateField, '>=', since)
            .get();
        return snap.size;
    };

    return {
        async getPatrolAdoption(patrolId) {
            const [
                managerCount,
                schedulerCount,
                certifyCount,
                swapCount,
                reportsCount,
                notificationsCount,
                membersSnap,
            ] = await Promise.all([
                countDocs('shifts', patrolId, 'createdAt', 30),
                countDocs('events', patrolId, 'createdAt', 30),
                countDocs('certifications', patrolId, 'createdAt', 30),
                countDocs('swaps', patrolId, 'createdAt', 30),
                countDocs('reports', patrolId, 'createdAt', 30),
                countDocs('notifications', patrolId, 'createdAt', 30),
                coreFirestore.collection('patrols').doc(patrolId).collection('members').get(),
            ]);

            // Core: profile completion percentage
            const totalMembers = membersSnap.size;
            const completeMembers = membersSnap.docs.filter((d) => d.data().profileComplete === true).length;
            const coreCount = totalMembers > 0 ? Math.round((completeMembers / totalMembers) * 100) : 0;

            const features = { managerCount, schedulerCount, coreCount, certifyCount, swapCount, reportsCount, notificationsCount };
            const countMap = {
                manager: managerCount,
                scheduler: schedulerCount,
                core: coreCount,
                certify: certifyCount,
                swap: swapCount,
                reports: reportsCount,
                notifications: notificationsCount,
            };

            const adoption = {};
            for (const [feature, count] of Object.entries(countMap)) {
                adoption[feature] = { count, level: computeLevel(feature, count) };
            }

            return adoption;
        },

        async getOverview() {
            const patrols = await patrolModel.getAll();

            const results = await Promise.all(
                patrols.map(async (patrol) => {
                    const adoption = await this.getPatrolAdoption(patrol.id);
                    return {
                        patrolId: patrol.id,
                        patrolName: patrol.name,
                        status: patrol.status,
                        planTier: patrol.planTier,
                        adoption,
                    };
                })
            );

            return results;
        },
    };
};

// Production default — lazily binds to coreFirestore and patrolModel
let _adoptionService;
export const adoptionService = {
    async getPatrolAdoption(...args) {
        if (!_adoptionService) {
            const { coreFirestore } = await import('../firebase.js');
            const { patrolModel } = await import('../models/patrol.js');
            _adoptionService = createAdoptionService(coreFirestore, patrolModel);
        }
        return _adoptionService.getPatrolAdoption(...args);
    },
    async getOverview(...args) {
        if (!_adoptionService) {
            const { coreFirestore } = await import('../firebase.js');
            const { patrolModel } = await import('../models/patrol.js');
            _adoptionService = createAdoptionService(coreFirestore, patrolModel);
        }
        return _adoptionService.getOverview(...args);
    },
};
