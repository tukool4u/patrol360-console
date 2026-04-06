const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH = process.env.TWILIO_AUTH_TOKEN;

const twilioFetch = async (url) => {
    if (!TWILIO_SID || !TWILIO_AUTH) return null;
    const credentials = Buffer.from(`${TWILIO_SID}:${TWILIO_AUTH}`).toString('base64');
    const res = await fetch(url, {
        headers: { Authorization: `Basic ${credentials}` },
    });
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Twilio ${res.status}: ${text}`);
    }
    return res.json();
};

export const createTwilioService = (sid, authToken) => ({
    async getBalance() {
        if (!sid || !authToken) return { balance: null };
        try {
            const credentials = Buffer.from(`${sid}:${authToken}`).toString('base64');
            const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Balance.json`;
            const res = await fetch(url, {
                headers: { Authorization: `Basic ${credentials}` },
            });
            if (!res.ok) {
                const text = await res.text().catch(() => '');
                throw new Error(`Twilio ${res.status}: ${text}`);
            }
            const data = await res.json();
            return { balance: parseFloat(data.balance), currency: data.currency };
        } catch (err) {
            return { error: err.message };
        }
    },

    async getRecentMessages(limit = 50) {
        if (!sid || !authToken) return { balance: null };
        try {
            const credentials = Buffer.from(`${sid}:${authToken}`).toString('base64');
            const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json?PageSize=${limit}`;
            const res = await fetch(url, {
                headers: { Authorization: `Basic ${credentials}` },
            });
            if (!res.ok) {
                const text = await res.text().catch(() => '');
                throw new Error(`Twilio ${res.status}: ${text}`);
            }
            const data = await res.json();
            return data.messages ?? [];
        } catch (err) {
            return { error: err.message };
        }
    },

    async getRecentCalls(limit = 50) {
        if (!sid || !authToken) return { balance: null };
        try {
            const credentials = Buffer.from(`${sid}:${authToken}`).toString('base64');
            const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json?PageSize=${limit}`;
            const res = await fetch(url, {
                headers: { Authorization: `Basic ${credentials}` },
            });
            if (!res.ok) {
                const text = await res.text().catch(() => '');
                throw new Error(`Twilio ${res.status}: ${text}`);
            }
            const data = await res.json();
            return data.calls ?? [];
        } catch (err) {
            return { error: err.message };
        }
    },
});

// Production default — uses env vars directly
let _twilioService;
const getService = () => {
    if (!_twilioService) {
        _twilioService = createTwilioService(
            process.env.TWILIO_ACCOUNT_SID,
            process.env.TWILIO_AUTH_TOKEN
        );
    }
    return _twilioService;
};

export const twilioService = {
    getBalance: (...args) => getService().getBalance(...args),
    getRecentMessages: (...args) => getService().getRecentMessages(...args),
    getRecentCalls: (...args) => getService().getRecentCalls(...args),
};

// Keep the standalone fetch helper for tests that mock it
export { twilioFetch };
