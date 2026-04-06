import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createPatrolService } from './patrols.js';

describe('patrol service', () => {
    let mockModel;
    let mockCoreFirestore;
    let mockDocRef;
    let service;

    const samplePatrol = {
        id: 'p-abc123',
        name: 'Mt. Ski Patrol',
        status: 'trial',
        adminEmail: 'admin@skipatrol.com',
        trialStartDate: '2026-04-05T00:00:00.000Z',
        trialEndDate: '2026-05-05T00:00:00.000Z',
    };

    beforeEach(() => {
        mockModel = {
            create: sinon.stub(),
            getById: sinon.stub(),
            getAll: sinon.stub(),
            update: sinon.stub(),
            updateStatus: sinon.stub(),
        };

        mockDocRef = { update: sinon.stub().resolves() };
        mockCoreFirestore = {
            collection: sinon.stub().returns({
                doc: sinon.stub().returns(mockDocRef),
            }),
        };

        service = createPatrolService(mockModel, null, mockCoreFirestore);
    });

    describe('create(data)', () => {
        it('generates a slug-based id from patrol name and calls model.create', async () => {
            mockModel.create.resolves({ id: 'test-abc123', name: 'Test' });

            const result = await service.create({ name: 'Test', adminEmail: 'a@b.com' });

            expect(mockModel.create.calledOnce).to.be.true;
            const [id] = mockModel.create.firstCall.args;
            expect(id).to.match(/^test-[0-9a-f]{6}$/);
            expect(result).to.have.property('id');
        });

        it('returns {error} on model failure', async () => {
            mockModel.create.rejects(new Error('firestore down'));

            const result = await service.create({ name: 'Test', adminEmail: 'a@b.com' });

            expect(result).to.have.property('error');
        });
    });

    describe('getById(id)', () => {
        it('returns the patrol when found', async () => {
            mockModel.getById.resolves(samplePatrol);

            const result = await service.getById('p-abc123');

            expect(result).to.deep.equal(samplePatrol);
        });

        it('returns {error: console/patrol-not-found} when not found', async () => {
            mockModel.getById.resolves(null);

            const result = await service.getById('p-nonexistent');

            expect(result).to.deep.equal({ error: 'console/patrol-not-found' });
        });
    });

    describe('getAll(filters)', () => {
        it('delegates to model.getAll', async () => {
            mockModel.getAll.resolves([samplePatrol]);

            const result = await service.getAll({ status: 'trial' });

            expect(mockModel.getAll.calledWith({ status: 'trial' })).to.be.true;
            expect(result).to.deep.equal([samplePatrol]);
        });
    });

    describe('suspend(id)', () => {
        it('calls updateStatus with suspended and suspendedDate when patrol exists', async () => {
            mockModel.getById.resolves(samplePatrol);
            mockModel.updateStatus.resolves();

            await service.suspend('p-abc123');

            expect(mockModel.updateStatus.calledOnce).to.be.true;
            const [id, status, extra] = mockModel.updateStatus.firstCall.args;
            expect(id).to.equal('p-abc123');
            expect(status).to.equal('suspended');
            expect(extra).to.have.property('suspendedDate');
            expect(extra.suspendedDate).to.be.a('string');
        });

        it('writes suspended: true to Core Firestore', async () => {
            mockModel.getById.resolves(samplePatrol);
            mockModel.updateStatus.resolves();

            await service.suspend('p-abc123');

            expect(mockCoreFirestore.collection.calledWith('patrols')).to.be.true;
            const docStub = mockCoreFirestore.collection.firstCall.returnValue.doc;
            expect(docStub.calledWith('p-abc123')).to.be.true;
            expect(mockDocRef.update.calledWith({ suspended: true })).to.be.true;
        });

        it('propagates error if Core Firestore write throws', async () => {
            mockModel.getById.resolves(samplePatrol);
            mockModel.updateStatus.resolves();
            mockDocRef.update.rejects(new Error('firestore unreachable'));

            let caught;
            try {
                await service.suspend('p-abc123');
            } catch (err) {
                caught = err;
            }
            expect(caught).to.be.an('error');
            expect(caught.message).to.equal('firestore unreachable');
        });

        it('returns {error: console/patrol-not-found} when patrol does not exist', async () => {
            mockModel.getById.resolves(null);

            const result = await service.suspend('p-nonexistent');

            expect(result).to.deep.equal({ error: 'console/patrol-not-found' });
            expect(mockModel.updateStatus.called).to.be.false;
        });

        it('fires HubSpot onStatusChange fire-and-forget on suspend', async () => {
            const mockHubspot = { onStatusChange: sinon.stub().resolves() };
            const svcWithHubspot = createPatrolService(mockModel, mockHubspot, mockCoreFirestore);
            mockModel.getById.resolves(samplePatrol);
            mockModel.updateStatus.resolves();

            await svcWithHubspot.suspend('p-abc123');

            expect(mockHubspot.onStatusChange.calledWith(samplePatrol, 'suspended')).to.be.true;
        });
    });

    describe('activate(id)', () => {
        it('calls updateStatus with active, activatedDate, and clears suspendedDate', async () => {
            mockModel.getById.resolves(samplePatrol);
            mockModel.updateStatus.resolves();

            await service.activate('p-abc123');

            expect(mockModel.updateStatus.calledOnce).to.be.true;
            const [id, status, extra] = mockModel.updateStatus.firstCall.args;
            expect(id).to.equal('p-abc123');
            expect(status).to.equal('active');
            expect(extra).to.have.property('activatedDate');
            expect(extra.suspendedDate).to.be.null;
        });

        it('writes suspended: false to Core Firestore', async () => {
            mockModel.getById.resolves(samplePatrol);
            mockModel.updateStatus.resolves();

            await service.activate('p-abc123');

            expect(mockCoreFirestore.collection.calledWith('patrols')).to.be.true;
            const docStub = mockCoreFirestore.collection.firstCall.returnValue.doc;
            expect(docStub.calledWith('p-abc123')).to.be.true;
            expect(mockDocRef.update.calledWith({ suspended: false })).to.be.true;
        });

        it('propagates error if Core Firestore write throws', async () => {
            mockModel.getById.resolves(samplePatrol);
            mockModel.updateStatus.resolves();
            mockDocRef.update.rejects(new Error('firestore unreachable'));

            let caught;
            try {
                await service.activate('p-abc123');
            } catch (err) {
                caught = err;
            }
            expect(caught).to.be.an('error');
            expect(caught.message).to.equal('firestore unreachable');
        });

        it('returns {error: console/patrol-not-found} when patrol does not exist', async () => {
            mockModel.getById.resolves(null);

            const result = await service.activate('p-nonexistent');

            expect(result).to.deep.equal({ error: 'console/patrol-not-found' });
        });

        it('fires HubSpot onStatusChange fire-and-forget on activate', async () => {
            const mockHubspot = { onStatusChange: sinon.stub().resolves() };
            const svcWithHubspot = createPatrolService(mockModel, mockHubspot, mockCoreFirestore);
            mockModel.getById.resolves(samplePatrol);
            mockModel.updateStatus.resolves();

            await svcWithHubspot.activate('p-abc123');

            expect(mockHubspot.onStatusChange.calledWith(samplePatrol, 'active')).to.be.true;
        });
    });

    describe('update(id, data)', () => {
        it('delegates to model.update', async () => {
            mockModel.update.resolves();

            await service.update('p-abc123', { name: 'New Name' });

            expect(mockModel.update.calledWith('p-abc123', { name: 'New Name' })).to.be.true;
        });
    });

    describe('extendTrial(id, newEndDate)', () => {
        it('updates trialEndDate when patrol is in trial status', async () => {
            mockModel.getById.resolves({ ...samplePatrol, status: 'trial' });
            mockModel.update.resolves();

            await service.extendTrial('p-abc123', '2026-06-05T00:00:00.000Z');

            expect(mockModel.update.calledWith('p-abc123', { trialEndDate: '2026-06-05T00:00:00.000Z' })).to.be.true;
        });

        it('returns {error: console/patrol-not-found} when patrol does not exist', async () => {
            mockModel.getById.resolves(null);

            const result = await service.extendTrial('p-nonexistent', '2026-06-05T00:00:00.000Z');

            expect(result).to.deep.equal({ error: 'console/patrol-not-found' });
        });

        it('returns {error: console/not-in-trial} when patrol is not in trial', async () => {
            mockModel.getById.resolves({ ...samplePatrol, status: 'active' });

            const result = await service.extendTrial('p-abc123', '2026-06-05T00:00:00.000Z');

            expect(result).to.deep.equal({ error: 'console/not-in-trial' });
        });
    });
});
