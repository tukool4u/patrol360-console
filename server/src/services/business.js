import { DateTime } from 'luxon';

export const createBusinessService = (patrolModel) => ({
    async getBusiness() {
        const patrols = await patrolModel.getAll();
        const now = DateTime.utc();

        const counts = { active: 0, trial: 0, suspended: 0, other: 0 };
        const expiringTrials = [];
        const expiredTrials = [];

        for (const patrol of patrols) {
            const status = patrol.status ?? 'other';
            if (counts[status] !== undefined) {
                counts[status]++;
            } else {
                counts.other++;
            }

            if (patrol.status === 'trial' && patrol.trialEndDate) {
                const end = DateTime.fromISO(patrol.trialEndDate, { zone: 'utc' });
                const daysLeft = Math.ceil(end.diff(now, 'days').days);

                if (daysLeft < 0) {
                    expiredTrials.push({ ...patrol, daysLeft });
                } else if (daysLeft <= 14) {
                    expiringTrials.push({ ...patrol, daysLeft });
                }
            }
        }

        // Sort expiring by urgency (fewest days left first)
        expiringTrials.sort((a, b) => a.daysLeft - b.daysLeft);
        // Sort expired by most overdue first
        expiredTrials.sort((a, b) => a.daysLeft - b.daysLeft);

        return {
            counts,
            total: patrols.length,
            expiringTrials,
            expiredTrials,
        };
    },
});

// Production default — lazily binds to patrolModel
let _businessService;
export const businessService = {
    async getBusiness(...args) {
        if (!_businessService) {
            const { patrolModel } = await import('../models/patrol.js');
            _businessService = createBusinessService(patrolModel);
        }
        return _businessService.getBusiness(...args);
    },
};
