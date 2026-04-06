import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createPatrolController } from './patrols.js';

describe('patrol controller', () => {
    let mockService;
    let controller;
    let req;
    let res;

    const samplePatrol = {
        id: 'p-abc123',
        name: 'Mt. Ski Patrol',
        status: 'trial',
        adminEmail: 'admin@skipatrol.com',
    };

    beforeEach(() => {
        mockService = {
            create: sinon.stub(),
            getById: sinon.stub(),
            getAll: sinon.stub(),
            update: sinon.stub(),
            suspend: sinon.stub(),
            activate: sinon.stub(),
            extendTrial: sinon.stub(),
        };

        controller = createPatrolController(mockService);

        req = {
            params: {},
            query: {},
            body: {},
        };

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.stub().returnsThis(),
            set: sinon.stub().returnsThis(),
        };
    });

    describe('list(req, res)', () => {
        it('returns 200 with patrols array', async () => {
            req.query = { status: 'trial' };
            mockService.getAll.resolves([samplePatrol]);

            await controller.list(req, res);

            expect(mockService.getAll.calledWith({ status: 'trial' })).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;
            expect(res.json.calledWith({ patrols: [samplePatrol] })).to.be.true;
        });

        it('passes planTier filter', async () => {
            req.query = { planTier: 'premium' };
            mockService.getAll.resolves([]);

            await controller.list(req, res);

            expect(mockService.getAll.calledWith({ planTier: 'premium' })).to.be.true;
        });
    });

    describe('get(req, res)', () => {
        it('returns 200 with patrol when found', async () => {
            req.params = { id: 'p-abc123' };
            mockService.getById.resolves(samplePatrol);

            await controller.get(req, res);

            expect(res.status.calledWith(200)).to.be.true;
            expect(res.json.calledWith({ patrol: samplePatrol })).to.be.true;
        });

        it('returns 404 when not found', async () => {
            req.params = { id: 'p-nonexistent' };
            mockService.getById.resolves({ error: 'console/patrol-not-found' });

            await controller.get(req, res);

            expect(res.status.calledWith(404)).to.be.true;
            expect(res.json.calledWith({ error: 'console/patrol-not-found' })).to.be.true;
        });
    });

    describe('create(req, res)', () => {
        it('returns 400 when name is missing', async () => {
            req.body = { adminEmail: 'admin@skipatrol.com' };

            await controller.create(req, res);

            expect(res.status.calledWith(400)).to.be.true;
            expect(res.json.firstCall.args[0]).to.have.property('error');
            expect(mockService.create.called).to.be.false;
        });

        it('returns 400 when adminEmail is missing', async () => {
            req.body = { name: 'Mt. Ski Patrol' };

            await controller.create(req, res);

            expect(res.status.calledWith(400)).to.be.true;
            expect(mockService.create.called).to.be.false;
        });

        it('returns 201 with Location header on success', async () => {
            req.body = { name: 'Mt. Ski Patrol', adminEmail: 'admin@skipatrol.com' };
            mockService.create.resolves(samplePatrol);

            await controller.create(req, res);

            expect(res.status.calledWith(201)).to.be.true;
            expect(res.set.calledWith('Location', '/api/v1/patrols/p-abc123')).to.be.true;
            expect(res.json.calledWith({ patrol: samplePatrol })).to.be.true;
        });

        it('returns 500 when service returns error', async () => {
            req.body = { name: 'Mt. Ski Patrol', adminEmail: 'admin@skipatrol.com' };
            mockService.create.resolves({ error: 'firestore down' });

            await controller.create(req, res);

            expect(res.status.calledWith(500)).to.be.true;
        });
    });

    describe('suspend(req, res)', () => {
        it('returns 200 on successful suspend', async () => {
            req.params = { id: 'p-abc123' };
            mockService.suspend.resolves(undefined);

            await controller.suspend(req, res);

            expect(mockService.suspend.calledWith('p-abc123')).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;
        });

        it('returns 404 when patrol not found', async () => {
            req.params = { id: 'p-nonexistent' };
            mockService.suspend.resolves({ error: 'console/patrol-not-found' });

            await controller.suspend(req, res);

            expect(res.status.calledWith(404)).to.be.true;
            expect(res.json.calledWith({ error: 'console/patrol-not-found' })).to.be.true;
        });
    });
});
