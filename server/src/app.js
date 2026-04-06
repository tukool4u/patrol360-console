import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { getLogger } from './logger.js';
import { superAdminAuth } from './auth.js';
import patrolRoutes from './routes/patrols.js';
import dashboardRoutes from './routes/dashboard.js';
import hubspotRoutes from './routes/hubspot.js';
import adoptionRoutes from './routes/adoption.js';
import patrollerRoutes from './routes/patrollers.js';
import monitoringRoutes from './routes/monitoring.js';
import { startTrialReminderCron } from './cron/trialReminders.js';

const logger = getLogger('app', { service: 'console-app' }, 'server.log');

const app = express();

// Middleware
app.use(morgan('combined', {
    stream: { write: (msg) => logger.info(msg.trim()) },
    skip: (req) => req.url === '/health'
}));
app.use(express.json());
app.use(cors({ exposedHeaders: ['Location'] }));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5000,
    message: 'Too many requests, please try again later.'
});
app.use('/api', limiter);

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

// Patrol routes
app.use('/api/v1/patrols', superAdminAuth, patrolRoutes);

// Dashboard routes
app.use('/api/v1/dashboard', superAdminAuth, dashboardRoutes);

// HubSpot routes
app.use('/api/v1/hubspot', superAdminAuth, hubspotRoutes);

// Adoption routes
app.use('/api/v1/adoption', superAdminAuth, adoptionRoutes);

// Patroller routes
app.use('/api/v1/patrollers', superAdminAuth, patrollerRoutes);

// Monitoring routes
app.use('/api/v1/monitoring', superAdminAuth, monitoringRoutes);

if (process.env.NODE_ENV !== 'test') {
    startTrialReminderCron();
}

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'not-found' });
});

export default app;
