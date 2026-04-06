import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createBusinessService } from './business.js';

describe('business service', () => {
    let mockModel;
    let service;

    const now = new Date('2026-04-05T12:00:00.000Z');
    let clock;

    beforeEach(() => {
        mockModel = { getAll: sinon.stub() };
        service = createBusinessService(mockModel);
    });

    const makePatrol = (overrides = {}) => ({
        id: 'p-test',
        name: 'Test Patrol',
        status: 'trial',
        trialEndDate: null,
        ...overrides,
    });

    describe('getBusiness()', () => {
        it('counts patrols by status', async () => {
            mockModel.getAll.resolves([
                makePatrol({ status: 'active' }),
                makePatrol({ status: 'active' }),
                makePatrol({ status: 'trial', trialEndDate: '2026-04-20T00:00:00.000Z' }),
                makePatrol({ status: 'suspended' }),
            ]);

            const result = await service.getBusiness();

            expect(result.counts.active).to.equal(2);
            expect(result.counts.trial).to.equal(1);
            expect(result.counts.suspended).to.equal(1);
            expect(result.total).to.equal(4);
        });

        it('identifies trials expiring within 14 days', async () => {
            mockModel.getAll.resolves([
                makePatrol({
                    id: 'p-expiring',
                    status: 'trial',
                    // 10 days from now
                    trialEndDate: '2026-04-15T12:00:00.000Z',
                }),
            ]);

            const result = await service.getBusiness();

            expect(result.expiringTrials).to.have.length(1);
            expect(result.expiringTrials[0].id).to.equal('p-expiring');
            expect(result.expiringTrials[0].daysLeft).to.be.within(9, 11);
        });

        it('identifies expired trials (daysLeft < 0)', async () => {
            mockModel.getAll.resolves([
                makePatrol({
                    id: 'p-expired',
                    status: 'trial',
                    // 5 days ago
                    trialEndDate: '2026-03-31T12:00:00.000Z',
                }),
            ]);

            const result = await service.getBusiness();

            expect(result.expiredTrials).to.have.length(1);
            expect(result.expiredTrials[0].id).to.equal('p-expired');
            expect(result.expiredTrials[0].daysLeft).to.be.below(0);
        });

        it('does not include trials with more than 14 days remaining in expiringTrials', async () => {
            mockModel.getAll.resolves([
                makePatrol({
                    id: 'p-far',
                    status: 'trial',
                    // 30 days from now
                    trialEndDate: '2026-05-05T12:00:00.000Z',
                }),
            ]);

            const result = await service.getBusiness();

            expect(result.expiringTrials).to.have.length(0);
            expect(result.expiredTrials).to.have.length(0);
        });

        it('sorts expiring trials by urgency (fewest days left first)', async () => {
            mockModel.getAll.resolves([
                makePatrol({
                    id: 'p-8days',
                    status: 'trial',
                    trialEndDate: '2026-04-13T12:00:00.000Z',
                }),
                makePatrol({
                    id: 'p-3days',
                    status: 'trial',
                    trialEndDate: '2026-04-08T12:00:00.000Z',
                }),
                makePatrol({
                    id: 'p-12days',
                    status: 'trial',
                    trialEndDate: '2026-04-17T12:00:00.000Z',
                }),
            ]);

            const result = await service.getBusiness();

            expect(result.expiringTrials[0].id).to.equal('p-3days');
            expect(result.expiringTrials[1].id).to.equal('p-8days');
            expect(result.expiringTrials[2].id).to.equal('p-12days');
        });

        it('handles empty patrol list', async () => {
            mockModel.getAll.resolves([]);

            const result = await service.getBusiness();

            expect(result.total).to.equal(0);
            expect(result.counts.active).to.equal(0);
            expect(result.counts.trial).to.equal(0);
            expect(result.counts.suspended).to.equal(0);
            expect(result.expiringTrials).to.have.length(0);
            expect(result.expiredTrials).to.have.length(0);
        });

        it('handles active patrols without trialEndDate', async () => {
            mockModel.getAll.resolves([
                makePatrol({ id: 'p-active', status: 'active', trialEndDate: null }),
            ]);

            const result = await service.getBusiness();

            expect(result.counts.active).to.equal(1);
            expect(result.expiringTrials).to.have.length(0);
        });

        it('returns counts and total in response', async () => {
            mockModel.getAll.resolves([makePatrol({ status: 'active' })]);

            const result = await service.getBusiness();

            expect(result).to.have.property('counts');
            expect(result).to.have.property('total');
            expect(result).to.have.property('expiringTrials');
            expect(result).to.have.property('expiredTrials');
        });
    });
});
