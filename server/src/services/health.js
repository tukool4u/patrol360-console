// Spark free tier limits (per day)
const SPARK_READ_LIMIT = 50000;
const SPARK_WRITE_LIMIT = 20000;

const computeLevel = (percent) => {
    if (percent > 0.8) return 'critical';
    if (percent > 0.6) return 'warning';
    return 'ok';
};

const computeBalanceLevel = (balance) => {
    if (balance === null || balance === undefined) return 'unknown';
    if (balance < 5) return 'critical';
    if (balance < 20) return 'warning';
    return 'ok';
};

const computeFailureRateLevel = (rate) => {
    if (rate > 0.1) return 'critical';
    if (rate > 0.05) return 'warning';
    return 'ok';
};

export const createHealthService = (metricsModel, twilioService, newrelicService, pushService) => ({
    async getHealth() {
        const [today, range, twilioBalance, requestVolume, errorRate, pushLogs] =
            await Promise.all([
                metricsModel.getToday(),
                metricsModel.getRange(7),
                twilioService.getBalance(),
                newrelicService.getRequestVolume(7),
                newrelicService.getErrorRate(),
                pushService.getRecentPushLogs(100),
            ]);

        const readPercent = today.reads / SPARK_READ_LIMIT;
        const writePercent = today.writes / SPARK_WRITE_LIMIT;

        const firestoreLevel =
            computeLevel(readPercent) === 'critical' || computeLevel(writePercent) === 'critical'
                ? 'critical'
                : computeLevel(readPercent) === 'warning' || computeLevel(writePercent) === 'warning'
                  ? 'warning'
                  : 'ok';

        const twilioBalance_ = twilioBalance?.balance ?? null;
        const twilioLevel = computeBalanceLevel(twilioBalance_);

        const pushFailureRate = pushLogs?.failureRate ?? 0;
        const pushLevel = computeFailureRateLevel(pushFailureRate);

        return {
            firestore: {
                today,
                range,
                readPercent,
                writePercent,
                readLimit: SPARK_READ_LIMIT,
                writeLimit: SPARK_WRITE_LIMIT,
                level: firestoreLevel,
            },
            twilio: {
                balance: twilioBalance_,
                currency: twilioBalance?.currency ?? null,
                level: twilioLevel,
                error: twilioBalance?.error ?? null,
            },
            push: {
                total: pushLogs?.total ?? 0,
                failures: pushLogs?.failures ?? 0,
                failureRate: pushFailureRate,
                level: pushLevel,
                error: pushLogs?.error ?? null,
            },
            newrelic: {
                requestVolume,
                errorRate,
            },
        };
    },
});

// Production default — lazily binds dependencies
let _healthService;
export const healthService = {
    async getHealth(...args) {
        if (!_healthService) {
            const [
                { metricsModel },
                { twilioService },
                { newrelicService },
                { pushService },
            ] = await Promise.all([
                import('../models/metrics.js'),
                import('./twilio.js'),
                import('./newrelic.js'),
                import('./push.js'),
            ]);
            _healthService = createHealthService(metricsModel, twilioService, newrelicService, pushService);
        }
        return _healthService.getHealth(...args);
    },
};
