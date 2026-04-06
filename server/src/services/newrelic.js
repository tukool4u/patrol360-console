export const createNewRelicService = (accountId, queryKey) => ({
    async query(nrql) {
        if (!accountId || !queryKey) return null;
        try {
            const url = `https://insights-api.newrelic.com/v1/accounts/${accountId}/query?nrql=${encodeURIComponent(nrql)}`;
            const res = await fetch(url, {
                headers: { 'X-Query-Key': queryKey },
            });
            if (!res.ok) {
                const text = await res.text().catch(() => '');
                throw new Error(`New Relic ${res.status}: ${text}`);
            }
            return res.json();
        } catch (err) {
            return { error: err.message };
        }
    },

    async getRequestVolume(days = 7) {
        if (!accountId || !queryKey) return null;
        const nrql = `SELECT count(*) FROM Transaction FACET request.uri SINCE ${days} days ago`;
        return this.query(nrql);
    },

    async getErrorRate() {
        if (!accountId || !queryKey) return null;
        const nrql = `SELECT percentage(count(*), WHERE error IS true) FROM Transaction SINCE 1 day ago`;
        return this.query(nrql);
    },
});

// Production default — uses env vars directly
let _newrelicService;
const getService = () => {
    if (!_newrelicService) {
        _newrelicService = createNewRelicService(
            process.env.NEW_RELIC_ACCOUNT_ID,
            process.env.NEW_RELIC_QUERY_KEY
        );
    }
    return _newrelicService;
};

export const newrelicService = {
    query: (...args) => getService().query(...args),
    getRequestVolume: (...args) => getService().getRequestVolume(...args),
    getErrorRate: (...args) => getService().getErrorRate(...args),
};
