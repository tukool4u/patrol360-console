export const createDashboardController = (healthService, businessService) => ({
    async health(req, res) {
        try {
            const data = await healthService.getHealth();
            return res.status(200).json(data);
        } catch (err) {
            return res.status(500).json({ error: err.message });
        }
    },

    async business(req, res) {
        try {
            const data = await businessService.getBusiness();
            return res.status(200).json(data);
        } catch (err) {
            return res.status(500).json({ error: err.message });
        }
    },
});

// Production default — lazily binds to services
let _dashboardController;
export const dashboardController = {
    async health(req, res) {
        if (!_dashboardController) {
            const [{ healthService }, { businessService }] = await Promise.all([
                import('../services/health.js'),
                import('../services/business.js'),
            ]);
            _dashboardController = createDashboardController(healthService, businessService);
        }
        return _dashboardController.health(req, res);
    },
    async business(req, res) {
        if (!_dashboardController) {
            const [{ healthService }, { businessService }] = await Promise.all([
                import('../services/health.js'),
                import('../services/business.js'),
            ]);
            _dashboardController = createDashboardController(healthService, businessService);
        }
        return _dashboardController.business(req, res);
    },
};
