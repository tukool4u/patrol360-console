import 'dotenv/config';
import app from './app.js';
import { getLogger } from './logger.js';

const logger = getLogger('server', { service: 'console-server' }, 'server.log');
const PORT = process.env.PORT || 4000;

const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info(`Console API listening on port ${PORT}`);
});

const shutdown = async () => {
    logger.info('Shutting down gracefully...');
    server.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
    });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.on('unhandledRejection', (e) => { logger.error(e); });
process.on('uncaughtException', (e) => { logger.error(e); process.exit(1); });
