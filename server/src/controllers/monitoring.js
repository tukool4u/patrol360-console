const FAILURE_STATUSES_SMS = ['failed', 'undelivered'];
const FAILURE_STATUSES_VOICE = ['failed', 'busy', 'no-answer'];

export const createMonitoringController = (twilioService, pushService) => ({
    async sms(req, res) {
        const messages = await twilioService.getRecentMessages(100);
        if (messages?.error) {
            return res.status(500).json({ error: messages.error });
        }
        const items = Array.isArray(messages) ? messages : [];
        const total = items.length;
        const failures = items.filter((m) => FAILURE_STATUSES_SMS.includes(m.status)).length;
        const failureRate = total > 0 ? failures / total : 0;
        return res.status(200).json({ total, failures, failureRate, items });
    },

    async voice(req, res) {
        const calls = await twilioService.getRecentCalls(100);
        if (calls?.error) {
            return res.status(500).json({ error: calls.error });
        }
        const items = Array.isArray(calls) ? calls : [];
        const total = items.length;
        const failures = items.filter((c) => FAILURE_STATUSES_VOICE.includes(c.status)).length;
        const failureRate = total > 0 ? failures / total : 0;
        return res.status(200).json({ total, failures, failureRate, items });
    },

    async push(req, res) {
        const result = await pushService.getRecentPushLogs();
        if (result?.error) {
            return res.status(500).json({ error: result.error });
        }
        return res.status(200).json(result);
    },
});

// Production default — lazily binds to twilioService and pushService
let _monitoringController;
const getController = async () => {
    if (!_monitoringController) {
        const { twilioService } = await import('../services/twilio.js');
        const { pushService } = await import('../services/push.js');
        _monitoringController = createMonitoringController(twilioService, pushService);
    }
    return _monitoringController;
};

export const monitoring = {
    async sms(req, res) { return (await getController()).sms(req, res); },
    async voice(req, res) { return (await getController()).voice(req, res); },
    async push(req, res) { return (await getController()).push(req, res); },
};
