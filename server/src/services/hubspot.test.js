import { describe, it, beforeEach, afterEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { createHubspotService } from './hubspot.js';

describe('hubspot service', () => {
    let service;
    let fetchStub;

    const samplePatrol = {
        id: 'p-abc123',
        name: 'Mt. Ski Patrol',
        region: 'Rockies',
        planTier: 'pro',
        status: 'trial',
        adminEmail: 'admin@skipatrol.com',
        hubspot: { companyId: null, contactId: null, dealId: null },
    };

    beforeEach(() => {
        process.env.HUBSPOT_API_KEY = 'test-key';
        service = createHubspotService();
        fetchStub = sinon.stub(globalThis, 'fetch');
    });

    afterEach(() => {
        sinon.restore();
        delete process.env.HUBSPOT_API_KEY;
    });

    const makeResponse = (body, ok = true, status = 200) => ({
        ok,
        status,
        json: async () => body,
    });

    describe('createCompany(patrol)', () => {
        it('POSTs to companies endpoint and returns company ID', async () => {
            fetchStub.resolves(makeResponse({ id: 'hs-company-1' }));

            const id = await service.createCompany(samplePatrol);

            expect(id).to.equal('hs-company-1');
            expect(fetchStub.calledOnce).to.be.true;
            const [url, opts] = fetchStub.firstCall.args;
            expect(url).to.include('/crm/v3/objects/companies');
            expect(opts.method).to.equal('POST');
            const body = JSON.parse(opts.body);
            expect(body.properties.name).to.equal('Mt. Ski Patrol');
            expect(body.properties.industry).to.equal('Ski Patrol');
            expect(body.properties.city).to.equal('Rockies');
        });

        it('returns null when HUBSPOT_API_KEY is not set', async () => {
            delete process.env.HUBSPOT_API_KEY;

            const id = await service.createCompany(samplePatrol);

            expect(id).to.be.null;
            expect(fetchStub.called).to.be.false;
        });

        it('returns null when API responds with non-OK status', async () => {
            fetchStub.resolves(makeResponse({}, false, 400));

            const id = await service.createCompany(samplePatrol);

            expect(id).to.be.null;
        });

        it('returns null when fetch throws', async () => {
            fetchStub.rejects(new Error('network error'));

            const id = await service.createCompany(samplePatrol);

            expect(id).to.be.null;
        });
    });

    describe('updateDealStage(dealId, stageKey)', () => {
        it('PATCHes deal with mapped stage for closedWon', async () => {
            fetchStub.resolves(makeResponse({ id: 'deal-1' }));

            const result = await service.updateDealStage('deal-1', 'closedWon');

            expect(result).to.be.true;
            const [url, opts] = fetchStub.firstCall.args;
            expect(url).to.include('/crm/v3/objects/deals/deal-1');
            expect(opts.method).to.equal('PATCH');
            const body = JSON.parse(opts.body);
            expect(body.properties.dealstage).to.equal('closedwon');
        });

        it('PATCHes deal with mapped stage for closedLost', async () => {
            fetchStub.resolves(makeResponse({ id: 'deal-1' }));

            const result = await service.updateDealStage('deal-1', 'closedLost');

            expect(result).to.be.true;
            const body = JSON.parse(fetchStub.firstCall.args[1].body);
            expect(body.properties.dealstage).to.equal('closedlost');
        });

        it('PATCHes deal with mapped stage for churned → closedlost', async () => {
            fetchStub.resolves(makeResponse({ id: 'deal-1' }));

            const result = await service.updateDealStage('deal-1', 'churned');

            expect(result).to.be.true;
            const body = JSON.parse(fetchStub.firstCall.args[1].body);
            expect(body.properties.dealstage).to.equal('closedlost');
        });

        it('PATCHes deal with mapped stage for reactivated → appointmentscheduled', async () => {
            fetchStub.resolves(makeResponse({ id: 'deal-1' }));

            const result = await service.updateDealStage('deal-1', 'reactivated');

            expect(result).to.be.true;
            const body = JSON.parse(fetchStub.firstCall.args[1].body);
            expect(body.properties.dealstage).to.equal('appointmentscheduled');
        });

        it('returns null for unknown stageKey', async () => {
            const result = await service.updateDealStage('deal-1', 'unknownStage');

            expect(result).to.be.null;
            expect(fetchStub.called).to.be.false;
        });

        it('returns null when HUBSPOT_API_KEY is not set', async () => {
            delete process.env.HUBSPOT_API_KEY;

            const result = await service.updateDealStage('deal-1', 'closedWon');

            expect(result).to.be.null;
            expect(fetchStub.called).to.be.false;
        });

        it('returns null when API responds with non-OK status', async () => {
            fetchStub.resolves(makeResponse({}, false, 500));

            const result = await service.updateDealStage('deal-1', 'closedWon');

            expect(result).to.be.null;
        });
    });
});
