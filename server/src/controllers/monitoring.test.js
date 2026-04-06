import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createMonitoringController } from './monitoring.js';

describe('monitoring controller', () => {
    let mockTwilioService;
    let mockPushService;
    let controller;
    let req;
    let res;

    beforeEach(() => {
        mockTwilioService = {
            getRecentMessages: sinon.stub(),
            getRecentCalls: sinon.stub(),
        };

        mockPushService = {
            getRecentPushLogs: sinon.stub(),
        };

        controller = createMonitoringController(mockTwilioService, mockPushService);

        req = {};
        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.stub().returnsThis(),
        };
    });

    describe('sms(req, res)', () => {
        it('returns 200 with total, failures, failureRate, items', async () => {
            const messages = [
                { to: '+1555000001', status: 'delivered', dateSent: '2026-01-01' },
                { to: '+1555000002', status: 'failed', dateSent: '2026-01-01' },
                { to: '+1555000003', status: 'sent', dateSent: '2026-01-01' },
                { to: '+1555000004', status: 'undelivered', dateSent: '2026-01-01' },
            ];
            mockTwilioService.getRecentMessages.resolves(messages);

            await controller.sms(req, res);

            expect(mockTwilioService.getRecentMessages.calledWith(100)).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;

            const body = res.json.firstCall.args[0];
            expect(body.total).to.equal(4);
            expect(body.failures).to.equal(2);
            expect(body.failureRate).to.be.closeTo(0.5, 0.001);
            expect(body.items).to.deep.equal(messages);
        });

        it('returns failureRate of 0 when no messages', async () => {
            mockTwilioService.getRecentMessages.resolves([]);

            await controller.sms(req, res);

            const body = res.json.firstCall.args[0];
            expect(body.total).to.equal(0);
            expect(body.failureRate).to.equal(0);
        });

        it('returns 500 when twilio service errors', async () => {
            mockTwilioService.getRecentMessages.resolves({ error: 'twilio-down' });

            await controller.sms(req, res);

            expect(res.status.calledWith(500)).to.be.true;
        });

        it('counts only failed and undelivered as failures', async () => {
            const messages = [
                { status: 'delivered' },
                { status: 'failed' },
                { status: 'sent' },
                { status: 'queued' },
                { status: 'undelivered' },
            ];
            mockTwilioService.getRecentMessages.resolves(messages);

            await controller.sms(req, res);

            const body = res.json.firstCall.args[0];
            expect(body.failures).to.equal(2);
        });
    });

    describe('voice(req, res)', () => {
        it('returns 200 with total, failures, failureRate, items', async () => {
            const calls = [
                { to: '+1555000001', status: 'completed', duration: '120' },
                { to: '+1555000002', status: 'failed', duration: '0' },
                { to: '+1555000003', status: 'busy', duration: '0' },
                { to: '+1555000004', status: 'no-answer', duration: '0' },
            ];
            mockTwilioService.getRecentCalls.resolves(calls);

            await controller.voice(req, res);

            expect(mockTwilioService.getRecentCalls.calledWith(100)).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;

            const body = res.json.firstCall.args[0];
            expect(body.total).to.equal(4);
            expect(body.failures).to.equal(3);
            expect(body.failureRate).to.be.closeTo(0.75, 0.001);
        });

        it('returns failureRate of 0 when no calls', async () => {
            mockTwilioService.getRecentCalls.resolves([]);

            await controller.voice(req, res);

            const body = res.json.firstCall.args[0];
            expect(body.failureRate).to.equal(0);
        });

        it('returns 500 when twilio service errors', async () => {
            mockTwilioService.getRecentCalls.resolves({ error: 'twilio-down' });

            await controller.voice(req, res);

            expect(res.status.calledWith(500)).to.be.true;
        });

        it('counts failed, busy, and no-answer as failures', async () => {
            const calls = [
                { status: 'completed' },
                { status: 'failed' },
                { status: 'busy' },
                { status: 'no-answer' },
                { status: 'in-progress' },
            ];
            mockTwilioService.getRecentCalls.resolves(calls);

            await controller.voice(req, res);

            const body = res.json.firstCall.args[0];
            expect(body.failures).to.equal(3);
        });
    });

    describe('push(req, res)', () => {
        it('returns 200 with push log data', async () => {
            const pushData = {
                logs: [{ id: 'log-1', status: 'sent', sentAt: '2026-01-01' }],
                total: 1,
                failures: 0,
                failureRate: 0,
            };
            mockPushService.getRecentPushLogs.resolves(pushData);

            await controller.push(req, res);

            expect(mockPushService.getRecentPushLogs.calledOnce).to.be.true;
            expect(res.status.calledWith(200)).to.be.true;
            expect(res.json.calledWith(pushData)).to.be.true;
        });

        it('returns 500 when push service errors', async () => {
            mockPushService.getRecentPushLogs.resolves({ error: 'firestore-down' });

            await controller.push(req, res);

            expect(res.status.calledWith(500)).to.be.true;
        });
    });
});
