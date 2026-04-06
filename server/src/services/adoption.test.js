import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createAdoptionService } from './adoption.js';

describe('adoption service', () => {
    let mockCoreFirestore;
    let mockPatrolModel;
    let service;

    const makeCollection = (docs = []) => ({
        where: sinon.stub().returnsThis(),
        get: sinon.stub().resolves({ size: docs.length, docs }),
    });

    const makeMembersSnap = (members = []) => ({
        size: members.length,
        docs: members.map((m) => ({ data: () => m })),
    });

    const samplePatrols = [
        { id: 'p-1', name: 'Alpha Patrol', status: 'active', planTier: 'pro' },
        { id: 'p-2', name: 'Beta Patrol', status: 'trial', planTier: null },
    ];

    beforeEach(() => {
        // Build a mock Firestore that returns configurable results per collection
        const collectionStubs = {};
        const memberSubSnap = makeMembersSnap([
            { profileComplete: true },
            { profileComplete: true },
            { profileComplete: false },
        ]);

        const makeCollectionChain = (size = 0) => {
            const stub = {
                where: sinon.stub().returnsThis(),
                get: sinon.stub().resolves({ size, docs: [] }),
            };
            return stub;
        };

        // Default: each collection returns 5 docs
        mockCoreFirestore = {
            collection: sinon.stub().callsFake((name) => {
                if (name === 'patrols') {
                    return {
                        doc: sinon.stub().returns({
                            collection: sinon.stub().returns({
                                get: sinon.stub().resolves(memberSubSnap),
                            }),
                        }),
                    };
                }
                return makeCollectionChain(5);
            }),
        };

        mockPatrolModel = {
            getAll: sinon.stub().resolves(samplePatrols),
        };

        service = createAdoptionService(mockCoreFirestore, mockPatrolModel);
    });

    describe('getPatrolAdoption(patrolId)', () => {
        it('queries all required collections for a given patrolId', async () => {
            await service.getPatrolAdoption('p-1');

            const collectionCalls = mockCoreFirestore.collection.args.map((a) => a[0]);
            expect(collectionCalls).to.include('shifts');
            expect(collectionCalls).to.include('events');
            expect(collectionCalls).to.include('certifications');
            expect(collectionCalls).to.include('swaps');
            expect(collectionCalls).to.include('reports');
            expect(collectionCalls).to.include('notifications');
            expect(collectionCalls).to.include('patrols');
        });

        it('returns an object with all 7 feature keys', async () => {
            const result = await service.getPatrolAdoption('p-1');

            expect(result).to.have.all.keys('manager', 'scheduler', 'core', 'certify', 'swap', 'reports', 'notifications');
        });

        it('each feature has count and level properties', async () => {
            const result = await service.getPatrolAdoption('p-1');

            for (const [, value] of Object.entries(result)) {
                expect(value).to.have.property('count').that.is.a('number');
                expect(value).to.have.property('level').that.is.oneOf(['active', 'low', 'inactive']);
            }
        });

        it('returns active level when count meets active threshold', async () => {
            // shifts collection returns 10 docs (active threshold for manager)
            mockCoreFirestore.collection.callsFake((name) => {
                if (name === 'patrols') {
                    return {
                        doc: sinon.stub().returns({
                            collection: sinon.stub().returns({
                                get: sinon.stub().resolves(makeMembersSnap([])),
                            }),
                        }),
                    };
                }
                const size = name === 'shifts' ? 10 : 0;
                return {
                    where: sinon.stub().returnsThis(),
                    get: sinon.stub().resolves({ size, docs: [] }),
                };
            });

            const result = await service.getPatrolAdoption('p-1');

            expect(result.manager.count).to.equal(10);
            expect(result.manager.level).to.equal('active');
        });

        it('returns low level when count is between low and active thresholds', async () => {
            // shifts = 5, which is between low (1) and active (10) for manager
            mockCoreFirestore.collection.callsFake((name) => {
                if (name === 'patrols') {
                    return {
                        doc: sinon.stub().returns({
                            collection: sinon.stub().returns({
                                get: sinon.stub().resolves(makeMembersSnap([])),
                            }),
                        }),
                    };
                }
                const size = name === 'shifts' ? 5 : 0;
                return {
                    where: sinon.stub().returnsThis(),
                    get: sinon.stub().resolves({ size, docs: [] }),
                };
            });

            const result = await service.getPatrolAdoption('p-1');

            expect(result.manager.count).to.equal(5);
            expect(result.manager.level).to.equal('low');
        });

        it('returns inactive level when count is 0', async () => {
            mockCoreFirestore.collection.callsFake((name) => {
                if (name === 'patrols') {
                    return {
                        doc: sinon.stub().returns({
                            collection: sinon.stub().returns({
                                get: sinon.stub().resolves(makeMembersSnap([])),
                            }),
                        }),
                    };
                }
                return {
                    where: sinon.stub().returnsThis(),
                    get: sinon.stub().resolves({ size: 0, docs: [] }),
                };
            });

            const result = await service.getPatrolAdoption('p-1');

            expect(result.manager.level).to.equal('inactive');
            expect(result.notifications.level).to.equal('inactive');
        });

        it('computes core completion as percentage of members with profileComplete=true', async () => {
            // 2 out of 3 members have profileComplete=true → 67%
            const members = [
                { profileComplete: true },
                { profileComplete: true },
                { profileComplete: false },
            ];
            mockCoreFirestore.collection.callsFake((name) => {
                if (name === 'patrols') {
                    return {
                        doc: sinon.stub().returns({
                            collection: sinon.stub().returns({
                                get: sinon.stub().resolves(makeMembersSnap(members)),
                            }),
                        }),
                    };
                }
                return {
                    where: sinon.stub().returnsThis(),
                    get: sinon.stub().resolves({ size: 0, docs: [] }),
                };
            });

            const result = await service.getPatrolAdoption('p-1');

            expect(result.core.count).to.equal(67);
        });

        it('returns core count of 0 when there are no members', async () => {
            mockCoreFirestore.collection.callsFake((name) => {
                if (name === 'patrols') {
                    return {
                        doc: sinon.stub().returns({
                            collection: sinon.stub().returns({
                                get: sinon.stub().resolves(makeMembersSnap([])),
                            }),
                        }),
                    };
                }
                return {
                    where: sinon.stub().returnsThis(),
                    get: sinon.stub().resolves({ size: 0, docs: [] }),
                };
            });

            const result = await service.getPatrolAdoption('p-1');

            expect(result.core.count).to.equal(0);
        });

        it('returns active level for core when profile completion >= 80%', async () => {
            const members = Array.from({ length: 5 }, () => ({ profileComplete: true }));
            mockCoreFirestore.collection.callsFake((name) => {
                if (name === 'patrols') {
                    return {
                        doc: sinon.stub().returns({
                            collection: sinon.stub().returns({
                                get: sinon.stub().resolves(makeMembersSnap(members)),
                            }),
                        }),
                    };
                }
                return {
                    where: sinon.stub().returnsThis(),
                    get: sinon.stub().resolves({ size: 0, docs: [] }),
                };
            });

            const result = await service.getPatrolAdoption('p-1');

            expect(result.core.count).to.equal(100);
            expect(result.core.level).to.equal('active');
        });
    });

    describe('getOverview()', () => {
        it('calls patrolModel.getAll and returns one entry per patrol', async () => {
            const result = await service.getOverview();

            expect(mockPatrolModel.getAll.calledOnce).to.be.true;
            expect(result).to.have.length(2);
        });

        it('each overview entry has patrolId, patrolName, status, planTier, adoption', async () => {
            const result = await service.getOverview();

            for (const entry of result) {
                expect(entry).to.have.property('patrolId');
                expect(entry).to.have.property('patrolName');
                expect(entry).to.have.property('status');
                expect(entry).to.have.property('planTier');
                expect(entry).to.have.property('adoption');
            }
        });

        it('maps patrol fields correctly from the model', async () => {
            const result = await service.getOverview();

            const alpha = result.find((r) => r.patrolId === 'p-1');
            expect(alpha.patrolName).to.equal('Alpha Patrol');
            expect(alpha.status).to.equal('active');
            expect(alpha.planTier).to.equal('pro');
        });

        it('includes adoption sub-object with all feature keys for each patrol', async () => {
            const result = await service.getOverview();

            for (const entry of result) {
                expect(entry.adoption).to.have.all.keys(
                    'manager', 'scheduler', 'core', 'certify', 'swap', 'reports', 'notifications'
                );
            }
        });
    });
});
