export const createHubspotController = (patrolService, hubspotSvc, patrolModel) => ({
    async sync(req, res) {
        const patrol = await patrolService.getById(req.params.patrolId);
        if (patrol?.error) {
            return res.status(404).json({ error: patrol.error });
        }

        const hubspotIds = await hubspotSvc.onPatrolCreate(patrol);

        await patrolModel.update(patrol.id, { hubspot: hubspotIds });

        return res.status(200).json({ hubspot: hubspotIds });
    },
});

// Production default — lazily binds to dependencies
let _hubspotController;
export const hubspotController = {
    async sync(req, res) {
        if (!_hubspotController) {
            const { patrolService } = await import('../services/patrols.js');
            const { hubspotService } = await import('../services/hubspot.js');
            const { patrolModel } = await import('../models/patrol.js');
            _hubspotController = createHubspotController(patrolService, hubspotService, patrolModel);
        }
        return _hubspotController.sync(req, res);
    },
};
