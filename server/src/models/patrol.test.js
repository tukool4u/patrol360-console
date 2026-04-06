import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createPatrolModel } from './patrol.js';

describe('patrol model', () => {
    let mockFirestore;
    let mockCollection;
    let mockDoc;
    let patrolModel;

    const now = new Date('2026-04-05T00:00:00.000Z');

    const sampleData = {
        name: 'Mt. Ski Patrol',
        region: 'West',
        division: 'Rocky Mountain',
        planTier: 'standard',
        trialStartDate: now.toISOString(),
        adminEmail: 'admin@skipatrol.com',
    };

    beforeEach(() => {
        mockDoc = {
            set: sinon.stub().resolves(),
            get: sinon.stub(),
            update: sinon.stub().resolves(),
        };

        mockCollection = {
            doc: sinon.stub().returns(mockDoc),
            orderBy: sinon.stub(),
            where: sinon.stub(),
            get: sinon.stub(),
        };

        // Support chaining: where().where().orderBy().get()
        mockCollection.where.returns(mockCollection);
        mockCollection.orderBy.returns(mockCollection);

        mockFirestore = {
            collection: sinon.stub().returns(mockCollection),
        };

        patrolModel = createPatrolModel(mockFirestore);
    });

    describe('create(id, data)', () => {
        it('creates a patrol document with defaults', async () => {
            await patrolModel.create('p-abc123', sampleData);

            expect(mockFirestore.collection.calledWith('patrols')).to.be.true;
            expect(mockCollection.doc.calledWith('p-abc123')).to.be.true;
            expect(mockDoc.set.calledOnce).to.be.true;

            const setArg = mockDoc.set.firstCall.args[0];
            expect(setArg.name).to.equal('Mt. Ski Patrol');
            expect(setArg.status).to.equal('trial');
            expect(setArg.adminUid).to.be.null;
            expect(setArg.activatedDate).to.be.null;
            expect(setArg.suspendedDate).to.be.null;
            expect(setArg.hubspot).to.deep.equal({ companyId: null, contactId: null, dealId: null });
            expect(setArg.trialEndDate).to.be.a('string');
            expect(setArg.createdAt).to.be.a('string');
            expect(setArg.updatedAt).to.be.a('string');
        });

        it('sets trialEndDate to 30 days after trialStartDate', async () => {
            await patrolModel.create('p-abc123', sampleData);

            const setArg = mockDoc.set.firstCall.args[0];
            const start = new Date(setArg.trialStartDate);
            const end = new Date(setArg.trialEndDate);
            const diffDays = (end - start) / (1000 * 60 * 60 * 24);
            expect(diffDays).to.equal(30);
        });
    });

    describe('getById(id)', () => {
        it('returns patrol data when document exists', async () => {
            const docData = { name: 'Test Patrol', status: 'trial' };
            mockDoc.get.resolves({ exists: true, id: 'p-abc123', data: () => docData });

            const result = await patrolModel.getById('p-abc123');

            expect(result).to.deep.equal({ id: 'p-abc123', ...docData });
            expect(mockCollection.doc.calledWith('p-abc123')).to.be.true;
        });

        it('returns null when document does not exist', async () => {
            mockDoc.get.resolves({ exists: false });

            const result = await patrolModel.getById('p-nonexistent');

            expect(result).to.be.null;
        });
    });

    describe('getAll(filters)', () => {
        it('returns all patrols ordered by createdAt desc with no filters', async () => {
            const docs = [
                { id: 'p-1', data: () => ({ name: 'Patrol A' }) },
                { id: 'p-2', data: () => ({ name: 'Patrol B' }) },
            ];
            mockCollection.get.resolves({ docs });

            const result = await patrolModel.getAll({});

            expect(mockCollection.orderBy.calledWith('createdAt', 'desc')).to.be.true;
            expect(result).to.have.length(2);
            expect(result[0]).to.deep.equal({ id: 'p-1', name: 'Patrol A' });
        });

        it('applies status filter when provided', async () => {
            mockCollection.get.resolves({ docs: [] });

            await patrolModel.getAll({ status: 'active' });

            expect(mockCollection.where.calledWith('status', '==', 'active')).to.be.true;
        });

        it('applies planTier filter when provided', async () => {
            mockCollection.get.resolves({ docs: [] });

            await patrolModel.getAll({ planTier: 'premium' });

            expect(mockCollection.where.calledWith('planTier', '==', 'premium')).to.be.true;
        });
    });

    describe('update(id, data)', () => {
        it('calls doc.update with data plus updatedAt', async () => {
            await patrolModel.update('p-abc123', { name: 'Updated Name' });

            expect(mockCollection.doc.calledWith('p-abc123')).to.be.true;
            expect(mockDoc.update.calledOnce).to.be.true;

            const updateArg = mockDoc.update.firstCall.args[0];
            expect(updateArg.name).to.equal('Updated Name');
            expect(updateArg.updatedAt).to.be.a('string');
        });
    });

    describe('updateStatus(id, status, extra)', () => {
        it('updates status, extra fields, and updatedAt', async () => {
            const extra = { suspendedDate: '2026-04-05T00:00:00.000Z' };
            await patrolModel.updateStatus('p-abc123', 'suspended', extra);

            expect(mockDoc.update.calledOnce).to.be.true;
            const updateArg = mockDoc.update.firstCall.args[0];
            expect(updateArg.status).to.equal('suspended');
            expect(updateArg.suspendedDate).to.equal('2026-04-05T00:00:00.000Z');
            expect(updateArg.updatedAt).to.be.a('string');
        });
    });
});
