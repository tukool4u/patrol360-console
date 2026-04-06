import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createHealthService } from './health.js';

describe('health service', () => {
    let mockMetrics;
    let mockTwilio;
    let mockNewrelic;
    let mockPush;
    let service;

    const makeMetrics = (reads = 0, writes = 0) => ({
        reads,
        writes,
        deletes: 0,
        requestsByRoute: {},
    });

    beforeEach(() => {
        mockMetrics = {
            getToday: sinon.stub(),
            getRange: sinon.stub(),
        };
        mockTwilio = { getBalance: sinon.stub() };
        mockNewrelic = {
            getRequestVolume: sinon.stub(),
            getErrorRate: sinon.stub(),
        };
        mockPush = { getRecentPushLogs: sinon.stub() };

        mockMetrics.getToday.resolves(makeMetrics(0, 0));
        mockMetrics.getRange.resolves([]);
        mockTwilio.getBalance.resolves({ balance: 50, currency: 'USD' });
        mockNewrelic.getRequestVolume.resolves(null);
        mockNewrelic.getErrorRate.resolves(null);
        mockPush.getRecentPushLogs.resolves({ logs: [], total: 0, failures: 0, failureRate: 0 });

        service = createHealthService(mockMetrics, mockTwilio, mockNewrelic, mockPush);
    });

    describe('getHealth()', () => {
        it('calls all dependencies in parallel', async () => {
            await service.getHealth();

            expect(mockMetrics.getToday.calledOnce).to.be.true;
            expect(mockMetrics.getRange.calledWith(7)).to.be.true;
            expect(mockTwilio.getBalance.calledOnce).to.be.true;
            expect(mockNewrelic.getRequestVolume.calledWith(7)).to.be.true;
            expect(mockNewrelic.getErrorRate.calledOnce).to.be.true;
            expect(mockPush.getRecentPushLogs.calledWith(100)).to.be.true;
        });

        it('returns firestore level ok when reads are at 60% of limit', async () => {
            // 60% of 50,000 = 30,000 reads
            mockMetrics.getToday.resolves(makeMetrics(30000, 0));

            const result = await service.getHealth();

            expect(result.firestore.readPercent).to.be.closeTo(0.6, 0.001);
            expect(result.firestore.level).to.equal('ok');
        });

        it('returns firestore level warning when reads exceed 60%', async () => {
            // 65% of 50,000 = 32,500 reads
            mockMetrics.getToday.resolves(makeMetrics(32500, 0));

            const result = await service.getHealth();

            expect(result.firestore.level).to.equal('warning');
        });

        it('returns firestore level critical when reads exceed 80%', async () => {
            // 90% of 50,000 = 45,000 reads
            mockMetrics.getToday.resolves(makeMetrics(45000, 0));

            const result = await service.getHealth();

            expect(result.firestore.readPercent).to.be.closeTo(0.9, 0.001);
            expect(result.firestore.level).to.equal('critical');
        });

        it('returns firestore level critical when writes exceed 80%', async () => {
            // 85% of 20,000 = 17,000 writes
            mockMetrics.getToday.resolves(makeMetrics(0, 17000));

            const result = await service.getHealth();

            expect(result.firestore.level).to.equal('critical');
        });

        it('returns twilio level ok when balance is $50', async () => {
            mockTwilio.getBalance.resolves({ balance: 50, currency: 'USD' });

            const result = await service.getHealth();

            expect(result.twilio.level).to.equal('ok');
        });

        it('returns twilio level warning when balance is $10', async () => {
            mockTwilio.getBalance.resolves({ balance: 10, currency: 'USD' });

            const result = await service.getHealth();

            expect(result.twilio.level).to.equal('warning');
        });

        it('returns twilio level critical when balance is $3', async () => {
            mockTwilio.getBalance.resolves({ balance: 3, currency: 'USD' });

            const result = await service.getHealth();

            expect(result.twilio.level).to.equal('critical');
        });

        it('returns twilio level unknown when balance is null', async () => {
            mockTwilio.getBalance.resolves({ balance: null });

            const result = await service.getHealth();

            expect(result.twilio.level).to.equal('unknown');
        });

        it('returns push level ok when failure rate is 0', async () => {
            mockPush.getRecentPushLogs.resolves({ logs: [], total: 100, failures: 0, failureRate: 0 });

            const result = await service.getHealth();

            expect(result.push.level).to.equal('ok');
        });

        it('returns push level warning when failure rate is 8%', async () => {
            mockPush.getRecentPushLogs.resolves({ logs: [], total: 100, failures: 8, failureRate: 0.08 });

            const result = await service.getHealth();

            expect(result.push.level).to.equal('warning');
        });

        it('returns push level critical when failure rate is 15%', async () => {
            mockPush.getRecentPushLogs.resolves({ logs: [], total: 100, failures: 15, failureRate: 0.15 });

            const result = await service.getHealth();

            expect(result.push.level).to.equal('critical');
        });

        it('includes newrelic data in response', async () => {
            const fakeVolume = { results: [{ count: 500 }] };
            const fakeError = { results: [{ 'percentage(count(*), WHERE error IS true)': 1.2 }] };
            mockNewrelic.getRequestVolume.resolves(fakeVolume);
            mockNewrelic.getErrorRate.resolves(fakeError);

            const result = await service.getHealth();

            expect(result.newrelic.requestVolume).to.deep.equal(fakeVolume);
            expect(result.newrelic.errorRate).to.deep.equal(fakeError);
        });

        it('returns structured response with all sections', async () => {
            const result = await service.getHealth();

            expect(result).to.have.property('firestore');
            expect(result).to.have.property('twilio');
            expect(result).to.have.property('push');
            expect(result).to.have.property('newrelic');
        });
    });
});
