import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createPatrollersController } from './patrollers.js';

describe('patrollers controller', () => {
    let mockService;
    let controller;
    let req;
    let res;

    beforeEach(() => {
        mockService = {
            search: sinon.stub(),
            getByUid: sinon.stub(),
            updateAuth: sinon.stub(),
            removeFromPatrol: sinon.stub(),
        };

        controller = createPatrollersController(mockService);

        req = {
            params: {},
            query: {},
            body: {},
        };

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.stub().returnsThis(),
        };
    });

    describe('search(req, res)', () => {
        it('returns 400 when q param is missing', async () => {
            req.query = {};

            await controller.search(req, res);

            expect(res.status.calledWith(400)).to.be.true;
            expect(res.json.firstCall.args[0]).to.have.property('error');
            expect(mockService.search.called).to.be.false;
        });

        it('returns 400 when q param is less than 2 chars', async () => {
            req.query = { q: 'a' };

            await controller.search(req, res);

            expect(res.status.calledWith(400)).to.be.true;
            expect(mockService.search.called).to.be.false;
        });

        it('returns 200 with patrollers array on success', async () => {
            req.query = { q: 'john' };
            const patrollers = [{ uid: 'uid-1', firstName: 'John', lastName: 'Doe' }];
            mockService.search.resolves(patrollers);

            await controller.search(req, res);

            expect(mockService.search.calledWith('john')).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;
            expect(res.json.calledWith({ patrollers })).to.be.true;
        });

        it('returns 500 when service returns error', async () => {
            req.query = { q: 'john' };
            mockService.search.resolves({ error: 'firestore-down' });

            await controller.search(req, res);

            expect(res.status.calledWith(500)).to.be.true;
        });
    });

    describe('get(req, res)', () => {
        it('returns 200 with patroller on success', async () => {
            req.params = { uid: 'uid-1' };
            const patroller = { uid: 'uid-1', auth: {}, memberships: [] };
            mockService.getByUid.resolves(patroller);

            await controller.get(req, res);

            expect(mockService.getByUid.calledWith('uid-1')).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;
            expect(res.json.calledWith({ patroller })).to.be.true;
        });

        it('returns 500 when service returns error', async () => {
            req.params = { uid: 'uid-1' };
            mockService.getByUid.resolves({ error: 'auth-error' });

            await controller.get(req, res);

            expect(res.status.calledWith(500)).to.be.true;
        });
    });

    describe('update(req, res)', () => {
        it('returns 400 when action is missing', async () => {
            req.params = { uid: 'uid-1' };
            req.body = {};

            await controller.update(req, res);

            expect(res.status.calledWith(400)).to.be.true;
            expect(mockService.updateAuth.called).to.be.false;
        });

        it('returns 400 when action is invalid', async () => {
            req.params = { uid: 'uid-1' };
            req.body = { action: 'badAction' };

            await controller.update(req, res);

            expect(res.status.calledWith(400)).to.be.true;
            expect(mockService.updateAuth.called).to.be.false;
        });

        it('returns 200 on disable success', async () => {
            req.params = { uid: 'uid-1' };
            req.body = { action: 'disable' };
            mockService.updateAuth.resolves({ success: true });

            await controller.update(req, res);

            expect(mockService.updateAuth.calledWith('uid-1', 'disable')).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;
        });

        it('returns 200 on enable success', async () => {
            req.params = { uid: 'uid-1' };
            req.body = { action: 'enable' };
            mockService.updateAuth.resolves({ success: true });

            await controller.update(req, res);

            expect(res.status.calledWith(200)).to.be.true;
        });

        it('returns 200 with link on resetPassword', async () => {
            req.params = { uid: 'uid-1' };
            req.body = { action: 'resetPassword' };
            mockService.updateAuth.resolves({ link: 'https://reset.link/abc' });

            await controller.update(req, res);

            expect(res.status.calledWith(200)).to.be.true;
            expect(res.json.calledWith({ link: 'https://reset.link/abc' })).to.be.true;
        });

        it('returns 500 when service returns error', async () => {
            req.params = { uid: 'uid-1' };
            req.body = { action: 'disable' };
            mockService.updateAuth.resolves({ error: 'auth-failed' });

            await controller.update(req, res);

            expect(res.status.calledWith(500)).to.be.true;
        });
    });

    describe('removeFromPatrol(req, res)', () => {
        it('returns 400 when patrolId is missing', async () => {
            req.params = { uid: 'uid-1' };
            req.body = {};

            await controller.removeFromPatrol(req, res);

            expect(res.status.calledWith(400)).to.be.true;
            expect(mockService.removeFromPatrol.called).to.be.false;
        });

        it('returns 200 on success', async () => {
            req.params = { uid: 'uid-1' };
            req.body = { patrolId: 'patrol-1' };
            mockService.removeFromPatrol.resolves({ success: true });

            await controller.removeFromPatrol(req, res);

            expect(mockService.removeFromPatrol.calledWith('uid-1', 'patrol-1')).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;
        });

        it('returns 500 when service returns error', async () => {
            req.params = { uid: 'uid-1' };
            req.body = { patrolId: 'patrol-1' };
            mockService.removeFromPatrol.resolves({ error: 'firestore-error' });

            await controller.removeFromPatrol(req, res);

            expect(res.status.calledWith(500)).to.be.true;
        });
    });
});
