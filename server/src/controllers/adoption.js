export const createAdoptionController = (service) => ({
    async overview(req, res) {
        const result = await service.getOverview();
        return res.status(200).json({ adoptions: result });
    },

    async patrolAdoption(req, res) {
        const result = await service.getPatrolAdoption(req.params.id);
        return res.status(200).json({ adoption: result });
    },
});

// Production default — lazily binds to adoptionService
let _adoptionController;
export const adoption = {
    async overview(req, res) {
        if (!_adoptionController) {
            const { adoptionService } = await import('../services/adoption.js');
            _adoptionController = createAdoptionController(adoptionService);
        }
        return _adoptionController.overview(req, res);
    },
    async patrolAdoption(req, res) {
        if (!_adoptionController) {
            const { adoptionService } = await import('../services/adoption.js');
            _adoptionController = createAdoptionController(adoptionService);
        }
        return _adoptionController.patrolAdoption(req, res);
    },
};
