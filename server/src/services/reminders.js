import { DateTime } from 'luxon';

const DEFAULT_INTERVALS = [14, 7, 2];

export const createReminderService = (patrolModel, reminderModel, configModel = null) => ({
    async checkAndCreateReminders() {
        let intervals = DEFAULT_INTERVALS;

        if (configModel) {
            try {
                const config = await configModel.get('trialReminders');
                if (config?.intervals) {
                    intervals = config.intervals;
                }
            } catch {
                // fall back to defaults
            }
        }

        const patrols = await patrolModel.getAll({ status: 'trial' });
        const now = DateTime.utc();
        let created = 0;

        for (const patrol of patrols) {
            if (!patrol.trialEndDate) continue;

            const end = DateTime.fromISO(patrol.trialEndDate, { zone: 'utc' });
            const daysLeft = Math.ceil(end.diff(now, 'days').days);

            if (!intervals.includes(daysLeft)) continue;

            const existing = await reminderModel.getByPatrolAndDays(patrol.id, daysLeft);
            if (existing.length > 0) continue;

            await reminderModel.create({
                patrolId: patrol.id,
                daysRemaining: daysLeft,
                scheduledFor: now.toISO(),
                channel: 'email',
            });
            created++;
        }

        return { created };
    },

    async getPending() {
        return reminderModel.getPending();
    },
});

// Production default — lazily binds to models
let _reminderService;
export const reminderService = {
    async checkAndCreateReminders(...args) {
        if (!_reminderService) {
            const { patrolModel } = await import('../models/patrol.js');
            const { reminderModel } = await import('../models/reminder.js');
            _reminderService = createReminderService(patrolModel, reminderModel);
        }
        return _reminderService.checkAndCreateReminders(...args);
    },
    async getPending(...args) {
        if (!_reminderService) {
            const { patrolModel } = await import('../models/patrol.js');
            const { reminderModel } = await import('../models/reminder.js');
            _reminderService = createReminderService(patrolModel, reminderModel);
        }
        return _reminderService.getPending(...args);
    },
};
