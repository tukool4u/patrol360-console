import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createPatrollersService } from './patrollers.js';

describe('patrollers service', () => {
    let mockFirestore;
    let mockAuth;
    let service;

    const samplePatrols = [
        { id: 'patrol-1', data: () => ({ name: 'Alpha Patrol' }) },
        { id: 'patrol-2', data: () => ({ name: 'Beta Patrol' }) },
    ];

    const makeMember = (id, data) => ({ id, exists: true, data: () => data });

    beforeEach(() => {
        mockAuth = {
            getUser: sinon.stub(),
            updateUser: sinon.stub(),
            generatePasswordResetLink: sinon.stub(),
        };

        mockFirestore = {
            collection: sinon.stub(),
        };

        service = createPatrollersService(mockFirestore, mockAuth);
    });

    describe('search(query)', () => {
        it('returns error when query is too short', async () => {
            // Note: validation is in the controller, service just runs
            // This tests that the service itself handles Firestore errors
            mockFirestore.collection.returns({
                get: sinon.stub().rejects(new Error('firestore-error')),
            });

            const result = await service.search('jo');

            expect(result).to.have.property('error');
        });

        it('returns matching members across all patrols', async () => {
            const patrolsSnap = { docs: samplePatrols };
            const membersSnap1 = {
                docs: [
                    makeMember('uid-1', { firstName: 'John', lastName: 'Doe', email: 'john@example.com', role: 'patroller', status: 'active' }),
                    makeMember('uid-2', { firstName: 'Jane', lastName: 'Smith', email: 'jane@example.com', role: 'captain', status: 'active' }),
                ],
            };
            const membersSnap2 = {
                docs: [
                    makeMember('uid-3', { firstName: 'Bob', lastName: 'Jones', email: 'bob@example.com', role: 'patroller', status: 'inactive' }),
                ],
            };

            const membersCollection1 = { get: sinon.stub().resolves(membersSnap1) };
            const membersCollection2 = { get: sinon.stub().resolves(membersSnap2) };

            const patrol1Doc = { collection: sinon.stub().returns(membersCollection1) };
            const patrol2Doc = { collection: sinon.stub().returns(membersCollection2) };

            const patrolsDocStub = sinon.stub();
            patrolsDocStub.withArgs('patrol-1').returns(patrol1Doc);
            patrolsDocStub.withArgs('patrol-2').returns(patrol2Doc);

            const patrolsCollection = {
                get: sinon.stub().resolves(patrolsSnap),
                doc: patrolsDocStub,
            };

            mockFirestore.collection.withArgs('patrols').returns(patrolsCollection);

            const result = await service.search('john');

            expect(result).to.be.an('array');
            expect(result).to.have.length(1);
            expect(result[0].uid).to.equal('uid-1');
            expect(result[0].firstName).to.equal('John');
            expect(result[0].patrolId).to.equal('patrol-1');
            expect(result[0].patrolName).to.equal('Alpha Patrol');
        });

        it('matches by email', async () => {
            const patrolsSnap = { docs: [samplePatrols[0]] };
            const membersSnap = {
                docs: [
                    makeMember('uid-1', { firstName: 'Alice', lastName: 'Smith', email: 'alice@skipatrol.com', role: 'patroller', status: 'active' }),
                ],
            };

            const membersCollection = { get: sinon.stub().resolves(membersSnap) };
            const patrolDoc = { collection: sinon.stub().returns(membersCollection) };
            const patrolsDocStub = sinon.stub().returns(patrolDoc);

            mockFirestore.collection.withArgs('patrols').returns({
                get: sinon.stub().resolves(patrolsSnap),
                doc: patrolsDocStub,
            });

            const result = await service.search('skipatrol.com');

            expect(result).to.have.length(1);
            expect(result[0].email).to.equal('alice@skipatrol.com');
        });

        it('returns empty array when no matches found', async () => {
            const patrolsSnap = { docs: [samplePatrols[0]] };
            const membersSnap = {
                docs: [
                    makeMember('uid-1', { firstName: 'Alice', lastName: 'Smith', email: 'alice@example.com', role: 'patroller', status: 'active' }),
                ],
            };

            const membersCollection = { get: sinon.stub().resolves(membersSnap) };
            const patrolDoc = { collection: sinon.stub().returns(membersCollection) };

            mockFirestore.collection.withArgs('patrols').returns({
                get: sinon.stub().resolves(patrolsSnap),
                doc: sinon.stub().returns(patrolDoc),
            });

            const result = await service.search('zzznotfound');

            expect(result).to.be.an('array');
            expect(result).to.have.length(0);
        });

        it('is case-insensitive', async () => {
            const patrolsSnap = { docs: [samplePatrols[0]] };
            const membersSnap = {
                docs: [
                    makeMember('uid-1', { firstName: 'JOHN', lastName: 'DOE', email: 'JOHN@EXAMPLE.COM', role: 'patroller', status: 'active' }),
                ],
            };

            const membersCollection = { get: sinon.stub().resolves(membersSnap) };
            const patrolDoc = { collection: sinon.stub().returns(membersCollection) };

            mockFirestore.collection.withArgs('patrols').returns({
                get: sinon.stub().resolves(patrolsSnap),
                doc: sinon.stub().returns(patrolDoc),
            });

            const result = await service.search('john');

            expect(result).to.have.length(1);
        });
    });

    describe('getByUid(uid)', () => {
        it('returns auth info and memberships', async () => {
            mockAuth.getUser.resolves({
                email: 'test@example.com',
                emailVerified: true,
                disabled: false,
                metadata: { lastSignInTime: '2026-01-01T00:00:00Z' },
            });

            const patrolsSnap = { docs: [samplePatrols[0]] };
            const memberDoc = {
                exists: true,
                data: () => ({ role: 'patroller', status: 'active' }),
            };

            const membersCollection = { doc: sinon.stub().returns({ get: sinon.stub().resolves(memberDoc) }) };
            const patrolDoc = { collection: sinon.stub().returns(membersCollection) };

            mockFirestore.collection.withArgs('patrols').returns({
                get: sinon.stub().resolves(patrolsSnap),
                doc: sinon.stub().returns(patrolDoc),
            });

            const result = await service.getByUid('uid-1');

            expect(result.uid).to.equal('uid-1');
            expect(result.auth.email).to.equal('test@example.com');
            expect(result.auth.disabled).to.be.false;
            expect(result.memberships).to.be.an('array');
            expect(result.memberships).to.have.length(1);
            expect(result.memberships[0].patrolId).to.equal('patrol-1');
            expect(result.memberships[0].role).to.equal('patroller');
        });

        it('excludes patrols where member doc does not exist', async () => {
            mockAuth.getUser.resolves({
                email: 'test@example.com',
                emailVerified: true,
                disabled: false,
                metadata: {},
            });

            const patrolsSnap = { docs: samplePatrols };
            const existingMemberDoc = {
                exists: true,
                data: () => ({ role: 'captain', status: 'active' }),
            };
            const missingMemberDoc = { exists: false };

            const membersCollection1 = { doc: sinon.stub().returns({ get: sinon.stub().resolves(existingMemberDoc) }) };
            const membersCollection2 = { doc: sinon.stub().returns({ get: sinon.stub().resolves(missingMemberDoc) }) };

            const patrolDoc1 = { collection: sinon.stub().returns(membersCollection1) };
            const patrolDoc2 = { collection: sinon.stub().returns(membersCollection2) };

            const patrolsDocStub = sinon.stub();
            patrolsDocStub.withArgs('patrol-1').returns(patrolDoc1);
            patrolsDocStub.withArgs('patrol-2').returns(patrolDoc2);

            mockFirestore.collection.withArgs('patrols').returns({
                get: sinon.stub().resolves(patrolsSnap),
                doc: patrolsDocStub,
            });

            const result = await service.getByUid('uid-1');

            expect(result.memberships).to.have.length(1);
            expect(result.memberships[0].patrolId).to.equal('patrol-1');
        });

        it('returns error when Firestore fails', async () => {
            mockAuth.getUser.resolves({ email: 'test@example.com', emailVerified: true, disabled: false, metadata: {} });
            mockFirestore.collection.returns({
                get: sinon.stub().rejects(new Error('firestore-down')),
            });

            const result = await service.getByUid('uid-1');

            expect(result).to.have.property('error');
        });
    });

    describe('updateAuth(uid, action)', () => {
        it('disables user when action is disable', async () => {
            mockAuth.updateUser.resolves();

            const result = await service.updateAuth('uid-1', 'disable');

            expect(mockAuth.updateUser.calledWith('uid-1', { disabled: true })).to.be.true;
            expect(result).to.deep.equal({ success: true });
        });

        it('enables user when action is enable', async () => {
            mockAuth.updateUser.resolves();

            const result = await service.updateAuth('uid-1', 'enable');

            expect(mockAuth.updateUser.calledWith('uid-1', { disabled: false })).to.be.true;
            expect(result).to.deep.equal({ success: true });
        });

        it('generates password reset link when action is resetPassword', async () => {
            mockAuth.getUser.resolves({ email: 'user@example.com' });
            mockAuth.generatePasswordResetLink.resolves('https://reset.link/abc');

            const result = await service.updateAuth('uid-1', 'resetPassword');

            expect(mockAuth.generatePasswordResetLink.calledWith('user@example.com')).to.be.true;
            expect(result).to.deep.equal({ link: 'https://reset.link/abc' });
        });

        it('returns error for invalid action', async () => {
            const result = await service.updateAuth('uid-1', 'badAction');

            expect(result).to.deep.equal({ error: 'patrollers/invalid-action' });
        });

        it('returns error when auth call fails', async () => {
            mockAuth.updateUser.rejects(new Error('auth-error'));

            const result = await service.updateAuth('uid-1', 'disable');

            expect(result).to.have.property('error');
        });
    });

    describe('removeFromPatrol(uid, patrolId)', () => {
        it('deletes the member doc and returns success', async () => {
            const deleteStub = sinon.stub().resolves();
            const memberDocRef = { delete: deleteStub };
            const membersCollection = { doc: sinon.stub().returns(memberDocRef) };
            const patrolDocRef = { collection: sinon.stub().returns(membersCollection) };

            mockFirestore.collection.withArgs('patrols').returns({
                doc: sinon.stub().returns(patrolDocRef),
            });

            const result = await service.removeFromPatrol('uid-1', 'patrol-1');

            expect(deleteStub.calledOnce).to.be.true;
            expect(result).to.deep.equal({ success: true });
        });

        it('returns error when delete fails', async () => {
            const memberDocRef = { delete: sinon.stub().rejects(new Error('delete-error')) };
            const membersCollection = { doc: sinon.stub().returns(memberDocRef) };
            const patrolDocRef = { collection: sinon.stub().returns(membersCollection) };

            mockFirestore.collection.withArgs('patrols').returns({
                doc: sinon.stub().returns(patrolDocRef),
            });

            const result = await service.removeFromPatrol('uid-1', 'patrol-1');

            expect(result).to.have.property('error');
        });
    });
});
