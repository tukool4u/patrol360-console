const VALID_ACTIONS = ['disable', 'enable', 'resetPassword'];

export const createPatrollersController = (service) => ({
    async search(req, res) {
        const q = req.query.q || '';
        if (q.length < 2) {
            return res.status(400).json({ error: 'patrollers/query-too-short' });
        }
        const result = await service.search(q);
        if (result?.error) {
            return res.status(500).json({ error: result.error });
        }
        return res.status(200).json({ patrollers: result });
    },

    async get(req, res) {
        const result = await service.getByUid(req.params.uid);
        if (result?.error) {
            return res.status(500).json({ error: result.error });
        }
        return res.status(200).json({ patroller: result });
    },

    async update(req, res) {
        const { action } = req.body;
        if (!action || !VALID_ACTIONS.includes(action)) {
            return res.status(400).json({ error: 'patrollers/invalid-action' });
        }
        const result = await service.updateAuth(req.params.uid, action);
        if (result?.error) {
            return res.status(500).json({ error: result.error });
        }
        return res.status(200).json(result);
    },

    async removeFromPatrol(req, res) {
        const { patrolId } = req.body;
        if (!patrolId) {
            return res.status(400).json({ error: 'patrollers/missing-patrol-id' });
        }
        const result = await service.removeFromPatrol(req.params.uid, patrolId);
        if (result?.error) {
            return res.status(500).json({ error: result.error });
        }
        return res.status(200).json(result);
    },
});

// Production default — lazily binds to patrollersService
let _patrollersController;
const getController = async () => {
    if (!_patrollersController) {
        const { patrollersService } = await import('../services/patrollers.js');
        _patrollersController = createPatrollersController(patrollersService);
    }
    return _patrollersController;
};

export const patrollers = {
    async search(req, res) { return (await getController()).search(req, res); },
    async get(req, res) { return (await getController()).get(req, res); },
    async update(req, res) { return (await getController()).update(req, res); },
    async removeFromPatrol(req, res) { return (await getController()).removeFromPatrol(req, res); },
};
