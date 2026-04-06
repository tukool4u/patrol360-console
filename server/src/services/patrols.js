import { DateTime } from 'luxon';
import { randomBytes } from 'crypto';
import { getLogger } from '../logger.js';

const logger = getLogger('patrols', { service: 'console-patrols' }, 'server.log');

export const createPatrolService = (model, hubspot = null, coreFirestore = null) => ({
    async create(data) {
        const slug = data.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const id = `${slug}-${randomBytes(3).toString('hex')}`;
        try {
            const patrol = await model.create(id, data);

            if (hubspot) {
                hubspot.onPatrolCreate(patrol)
                    .then(async (hubspotIds) => {
                        if (hubspotIds?.companyId || hubspotIds?.contactId || hubspotIds?.dealId) {
                            await model.update(patrol.id, { hubspot: hubspotIds });
                        }
                    })
                    .catch((err) => {
                        logger.error({ message: 'HubSpot onPatrolCreate fire-and-forget failed', error: err.message });
                    });
            }

            return patrol;
        } catch (error) {
            return { error: error.message };
        }
    },

    async getById(id) {
        const patrol = await model.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };
        return patrol;
    },

    async getAll(filters = {}) {
        return model.getAll(filters);
    },

    async update(id, data) {
        return model.update(id, data);
    },

    async suspend(id) {
        const patrol = await model.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };

        await model.updateStatus(id, 'suspended', {
            suspendedDate: DateTime.utc().toISO(),
        });

        if (coreFirestore) {
            await coreFirestore.collection('patrols').doc(id).update({ suspended: true });
        }

        if (hubspot) {
            hubspot.onStatusChange(patrol, 'suspended').catch((err) => {
                logger.error({ message: 'HubSpot onStatusChange fire-and-forget failed', error: err.message });
            });
        }
    },

    async activate(id) {
        const patrol = await model.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };

        await model.updateStatus(id, 'active', {
            activatedDate: DateTime.utc().toISO(),
            suspendedDate: null,
        });

        if (coreFirestore) {
            await coreFirestore.collection('patrols').doc(id).update({ suspended: false });
        }

        if (hubspot) {
            hubspot.onStatusChange(patrol, 'active').catch((err) => {
                logger.error({ message: 'HubSpot onStatusChange fire-and-forget failed', error: err.message });
            });
        }
    },

    async extendTrial(id, newEndDate) {
        const patrol = await model.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };
        if (patrol.status !== 'trial') return { error: 'console/not-in-trial' };

        await model.update(id, { trialEndDate: newEndDate });
    },
});

// Production default — lazily binds to patrolModel so models/patrol.js is only
// imported when this named export is actually used (not during tests).
let _patrolService;
export const patrolService = {
    async _init() {
        if (!_patrolService) {
            const { patrolModel } = await import('../models/patrol.js');
            const { hubspotService } = await import('./hubspot.js');
            const { coreFirestore } = await import('../firebase.js');
            _patrolService = createPatrolService(patrolModel, hubspotService, coreFirestore);
        }
    },
    async create(...args) {
        await this._init();
        return _patrolService.create(...args);
    },
    async getById(...args) {
        await this._init();
        return _patrolService.getById(...args);
    },
    async getAll(...args) {
        await this._init();
        return _patrolService.getAll(...args);
    },
    async update(...args) {
        await this._init();
        return _patrolService.update(...args);
    },
    async suspend(...args) {
        await this._init();
        return _patrolService.suspend(...args);
    },
    async activate(...args) {
        await this._init();
        return _patrolService.activate(...args);
    },
    async extendTrial(...args) {
        await this._init();
        return _patrolService.extendTrial(...args);
    },
};
