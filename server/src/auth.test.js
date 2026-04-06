import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createSuperAdminAuth } from './auth.js';

describe('superAdminAuth middleware', () => {
    let mockAuth;
    let middleware;
    let req;
    let res;
    let next;

    const SUPER_ADMIN_UID = 'test-super-admin-uid';

    const validDecoded = {
        uid: SUPER_ADMIN_UID,
        superAdmin: true,
        firebase: {
            sign_in_second_factor: 'phone'
        }
    };

    beforeEach(() => {
        process.env.SUPER_ADMIN_UID = SUPER_ADMIN_UID;

        mockAuth = { verifyIdToken: sinon.stub() };
        middleware = createSuperAdminAuth(mockAuth);

        req = {
            headers: { authorization: 'Bearer valid-token' },
            ip: '127.0.0.1'
        };

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.stub().returnsThis()
        };

        next = sinon.stub();
    });

    it('returns 403 when no Authorization header', async () => {
        req.headers = {};

        await middleware(req, res, next);

        expect(res.status.calledWith(403)).to.be.true;
        expect(res.json.calledWith({ error: 'forbidden' })).to.be.true;
        expect(next.called).to.be.false;
    });

    it('returns 403 when token verification fails', async () => {
        mockAuth.verifyIdToken.rejects(new Error('invalid token'));

        await middleware(req, res, next);

        expect(res.status.calledWith(403)).to.be.true;
        expect(res.json.calledWith({ error: 'forbidden' })).to.be.true;
        expect(next.called).to.be.false;
    });

    it('returns 403 when superAdmin claim is missing (layer 1)', async () => {
        mockAuth.verifyIdToken.resolves({ ...validDecoded, superAdmin: false });

        await middleware(req, res, next);

        expect(res.status.calledWith(403)).to.be.true;
        expect(res.json.calledWith({ error: 'forbidden' })).to.be.true;
        expect(next.called).to.be.false;
    });

    it('returns 403 when UID does not match SUPER_ADMIN_UID (layer 2)', async () => {
        mockAuth.verifyIdToken.resolves({ ...validDecoded, uid: 'different-uid' });

        await middleware(req, res, next);

        expect(res.status.calledWith(403)).to.be.true;
        expect(res.json.calledWith({ error: 'forbidden' })).to.be.true;
        expect(next.called).to.be.false;
    });

    it('returns 403 when MFA not verified (layer 3)', async () => {
        mockAuth.verifyIdToken.resolves({
            ...validDecoded,
            firebase: {}
        });

        await middleware(req, res, next);

        expect(res.status.calledWith(403)).to.be.true;
        expect(res.json.calledWith({ error: 'forbidden' })).to.be.true;
        expect(next.called).to.be.false;
    });

    it('calls next() and sets req.user when all 3 layers pass', async () => {
        mockAuth.verifyIdToken.resolves(validDecoded);

        await middleware(req, res, next);

        expect(next.calledOnce).to.be.true;
        expect(req.user).to.deep.equal(validDecoded);
        expect(res.status.called).to.be.false;
    });
});
