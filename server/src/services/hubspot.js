import { getLogger } from '../logger.js';

const logger = getLogger('hubspot', { service: 'console-hubspot' }, 'server.log');

const BASE_URL = 'https://api.hubapi.com';

const STAGE_MAP = {
    closedWon: 'closedwon',
    closedLost: 'closedlost',
    churned: 'closedlost',
    reactivated: 'appointmentscheduled',
    trialStarted: 'appointmentscheduled',
};

const STATUS_CHANGE_MAP = {
    'trial→active': 'closedWon',
    'trial→suspended': 'closedLost',
    'active→suspended': 'churned',
    'suspended→active': 'reactivated',
};

const getApiKey = () => process.env.HUBSPOT_API_KEY;

const headers = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getApiKey()}`,
});

export const createHubspotService = () => ({
    async createCompany(patrol) {
        if (!getApiKey()) return null;
        try {
            const res = await globalThis.fetch(`${BASE_URL}/crm/v3/objects/companies`, {
                method: 'POST',
                headers: headers(),
                body: JSON.stringify({
                    properties: {
                        name: patrol.name,
                        city: patrol.region ?? '',
                        industry: 'Ski Patrol',
                    },
                }),
            });
            if (!res.ok) {
                logger.warn({ message: 'HubSpot createCompany failed', status: res.status });
                return null;
            }
            const data = await res.json();
            return data.id ?? null;
        } catch (err) {
            logger.error({ message: 'HubSpot createCompany error', error: err.message });
            return null;
        }
    },

    async createContact(email, patrol) {
        if (!getApiKey()) return null;
        try {
            const res = await globalThis.fetch(`${BASE_URL}/crm/v3/objects/contacts`, {
                method: 'POST',
                headers: headers(),
                body: JSON.stringify({
                    properties: {
                        email,
                        firstname: `${patrol.name} Admin`,
                    },
                }),
            });
            if (!res.ok) {
                logger.warn({ message: 'HubSpot createContact failed', status: res.status });
                return null;
            }
            const data = await res.json();
            return data.id ?? null;
        } catch (err) {
            logger.error({ message: 'HubSpot createContact error', error: err.message });
            return null;
        }
    },

    async createDeal(patrol) {
        if (!getApiKey()) return null;
        try {
            const res = await globalThis.fetch(`${BASE_URL}/crm/v3/objects/deals`, {
                method: 'POST',
                headers: headers(),
                body: JSON.stringify({
                    properties: {
                        dealname: `${patrol.name} — ${patrol.planTier}`,
                        dealstage: 'appointmentscheduled',
                        pipeline: 'default',
                    },
                }),
            });
            if (!res.ok) {
                logger.warn({ message: 'HubSpot createDeal failed', status: res.status });
                return null;
            }
            const data = await res.json();
            return data.id ?? null;
        } catch (err) {
            logger.error({ message: 'HubSpot createDeal error', error: err.message });
            return null;
        }
    },

    async associateContactToCompany(contactId, companyId) {
        if (!getApiKey()) return null;
        try {
            const res = await globalThis.fetch(
                `${BASE_URL}/crm/v3/objects/contacts/${contactId}/associations/companies/${companyId}/contact_to_company`,
                {
                    method: 'PUT',
                    headers: headers(),
                }
            );
            if (!res.ok) {
                logger.warn({ message: 'HubSpot associateContactToCompany failed', status: res.status });
                return null;
            }
            return true;
        } catch (err) {
            logger.error({ message: 'HubSpot associateContactToCompany error', error: err.message });
            return null;
        }
    },

    async updateDealStage(dealId, stageKey) {
        if (!getApiKey()) return null;
        const dealstage = STAGE_MAP[stageKey];
        if (!dealstage) {
            logger.warn({ message: 'HubSpot updateDealStage unknown stageKey', stageKey });
            return null;
        }
        try {
            const res = await globalThis.fetch(`${BASE_URL}/crm/v3/objects/deals/${dealId}`, {
                method: 'PATCH',
                headers: headers(),
                body: JSON.stringify({ properties: { dealstage } }),
            });
            if (!res.ok) {
                logger.warn({ message: 'HubSpot updateDealStage failed', status: res.status });
                return null;
            }
            return true;
        } catch (err) {
            logger.error({ message: 'HubSpot updateDealStage error', error: err.message });
            return null;
        }
    },

    async onPatrolCreate(patrol) {
        if (!getApiKey()) return { companyId: null, contactId: null, dealId: null };

        const [companyId, dealId] = await Promise.all([
            this.createCompany(patrol),
            this.createDeal(patrol),
        ]);

        const contactId = await this.createContact(patrol.adminEmail, patrol);

        if (contactId && companyId) {
            await this.associateContactToCompany(contactId, companyId);
        }

        return { companyId, contactId, dealId };
    },

    async onStatusChange(patrol, newStatus) {
        if (!getApiKey()) return null;
        const key = `${patrol.status}→${newStatus}`;
        const stageKey = STATUS_CHANGE_MAP[key];
        if (!stageKey) {
            logger.warn({ message: 'HubSpot onStatusChange no mapping', transition: key });
            return null;
        }
        const dealId = patrol.hubspot?.dealId;
        if (!dealId) {
            logger.warn({ message: 'HubSpot onStatusChange no dealId', patrolId: patrol.id });
            return null;
        }
        return this.updateDealStage(dealId, stageKey);
    },
});

// Production default singleton
export const hubspotService = createHubspotService();
