export const createPatrolController = (service) => ({
    async list(req, res) {
        const { status, planTier } = req.query;
        const filters = {};
        if (status) filters.status = status;
        if (planTier) filters.planTier = planTier;

        const patrols = await service.getAll(filters);
        return res.status(200).json({ patrols });
    },

    async get(req, res) {
        const result = await service.getById(req.params.id);
        if (result?.error) {
            return res.status(404).json({ error: result.error });
        }
        return res.status(200).json({ patrol: result });
    },

    async create(req, res) {
        const { name, adminEmail } = req.body;

        if (!name || !adminEmail) {
            return res.status(400).json({ error: 'console/missing-required-fields' });
        }

        const result = await service.create(req.body);
        if (result?.error) {
            return res.status(500).json({ error: result.error });
        }

        return res
            .status(201)
            .set('Location', `/api/v1/patrols/${result.id}`)
            .json({ patrol: result });
    },

    async update(req, res) {
        await service.update(req.params.id, req.body);
        return res.status(200).json({ success: true });
    },

    async suspend(req, res) {
        const result = await service.suspend(req.params.id);
        if (result?.error) {
            return res.status(404).json({ error: result.error });
        }
        return res.status(200).json({ success: true });
    },

    async activate(req, res) {
        const result = await service.activate(req.params.id);
        if (result?.error) {
            return res.status(404).json({ error: result.error });
        }
        return res.status(200).json({ success: true });
    },

    async extendTrial(req, res) {
        const { newEndDate } = req.body;
        if (!newEndDate) {
            return res.status(400).json({ error: 'console/missing-new-end-date' });
        }

        const result = await service.extendTrial(req.params.id, newEndDate);
        if (result?.error) {
            const status = result.error === 'console/patrol-not-found' ? 404 : 409;
            return res.status(status).json({ error: result.error });
        }
        return res.status(200).json({ success: true });
    },
});

// Production default — lazily binds to patrolService
let _patrolController;
export const patrolController = {
    async list(req, res) {
        if (!_patrolController) {
            const { patrolService } = await import('../services/patrols.js');
            _patrolController = createPatrolController(patrolService);
        }
        return _patrolController.list(req, res);
    },
    async get(req, res) {
        if (!_patrolController) {
            const { patrolService } = await import('../services/patrols.js');
            _patrolController = createPatrolController(patrolService);
        }
        return _patrolController.get(req, res);
    },
    async create(req, res) {
        if (!_patrolController) {
            const { patrolService } = await import('../services/patrols.js');
            _patrolController = createPatrolController(patrolService);
        }
        return _patrolController.create(req, res);
    },
    async update(req, res) {
        if (!_patrolController) {
            const { patrolService } = await import('../services/patrols.js');
            _patrolController = createPatrolController(patrolService);
        }
        return _patrolController.update(req, res);
    },
    async suspend(req, res) {
        if (!_patrolController) {
            const { patrolService } = await import('../services/patrols.js');
            _patrolController = createPatrolController(patrolService);
        }
        return _patrolController.suspend(req, res);
    },
    async activate(req, res) {
        if (!_patrolController) {
            const { patrolService } = await import('../services/patrols.js');
            _patrolController = createPatrolController(patrolService);
        }
        return _patrolController.activate(req, res);
    },
    async extendTrial(req, res) {
        if (!_patrolController) {
            const { patrolService } = await import('../services/patrols.js');
            _patrolController = createPatrolController(patrolService);
        }
        return _patrolController.extendTrial(req, res);
    },
};
