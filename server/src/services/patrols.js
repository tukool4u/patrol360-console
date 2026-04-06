import { DateTime } from 'luxon';
import { randomBytes } from 'crypto';
import { getLogger } from '../logger.js';

const logger = getLogger('patrols', { service: 'console-patrols' }, 'server.log');

export const createPatrolService = (model, hubspot = null) => ({
    async create(data) {
        const id = `p-${randomBytes(8).toString('hex')}`;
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
    },

    async activate(id) {
        const patrol = await model.getById(id);
        if (!patrol) return { error: 'console/patrol-not-found' };

        await model.updateStatus(id, 'active', {
            activatedDate: DateTime.utc().toISO(),
            suspendedDate: null,
        });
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
    async create(...args) {
        if (!_patrolService) {
            const { patrolModel } = await import('../models/patrol.js');
            const { hubspotService } = await import('./hubspot.js');
            _patrolService = createPatrolService(patrolModel, hubspotService);
        }
        return _patrolService.create(...args);
    },
    async getById(...args) {
        if (!_patrolService) {
            const { patrolModel } = await import('../models/patrol.js');
            _patrolService = createPatrolService(patrolModel);
        }
        return _patrolService.getById(...args);
    },
    async getAll(...args) {
        if (!_patrolService) {
            const { patrolModel } = await import('../models/patrol.js');
            _patrolService = createPatrolService(patrolModel);
        }
        return _patrolService.getAll(...args);
    },
    async update(...args) {
        if (!_patrolService) {
            const { patrolModel } = await import('../models/patrol.js');
            _patrolService = createPatrolService(patrolModel);
        }
        return _patrolService.update(...args);
    },
    async suspend(...args) {
        if (!_patrolService) {
            const { patrolModel } = await import('../models/patrol.js');
            _patrolService = createPatrolService(patrolModel);
        }
        return _patrolService.suspend(...args);
    },
    async activate(...args) {
        if (!_patrolService) {
            const { patrolModel } = await import('../models/patrol.js');
            _patrolService = createPatrolService(patrolModel);
        }
        return _patrolService.activate(...args);
    },
    async extendTrial(...args) {
        if (!_patrolService) {
            const { patrolModel } = await import('../models/patrol.js');
            _patrolService = createPatrolService(patrolModel);
        }
        return _patrolService.extendTrial(...args);
    },
};
