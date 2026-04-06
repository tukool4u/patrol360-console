import cron from 'node-cron';
import { getLogger } from '../logger.js';
import { reminderService } from '../services/reminders.js';

const logger = getLogger('cron', { service: 'console-cron' }, 'cron.log');

const startTrialReminderCron = () => {
    cron.schedule('0 8 * * *', async () => {
        logger.info({ message: 'Trial reminder cron started' });
        const result = await reminderService.checkAndCreateReminders();
        logger.info({ message: 'Trial reminder cron completed', result });
    });
    logger.info({ message: 'Trial reminder cron scheduled (daily 8:00 AM)' });
};

export { startTrialReminderCron };
