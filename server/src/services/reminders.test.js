import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import sinon from 'sinon';
import { DateTime } from 'luxon';
import { createReminderService } from './reminders.js';

describe('reminders service', () => {
    let mockPatrolModel;
    let mockReminderModel;
    let service;

    // Use relative dates so tests don't break across days
    const now = DateTime.utc();
    const inDays = (d) => now.plus({ days: d }).toISO();

    const makePatrol = (id, trialEndDate, status = 'trial') => ({
        id,
        name: `Patrol ${id}`,
        status,
        trialEndDate,
    });

    beforeEach(() => {
        mockPatrolModel = {
            getAll: sinon.stub(),
        };
        mockReminderModel = {
            create: sinon.stub(),
            getByPatrolAndDays: sinon.stub(),
            getPending: sinon.stub(),
        };

        mockReminderModel.create.resolves({ id: 'r-1' });
        mockReminderModel.getByPatrolAndDays.resolves([]);
        mockReminderModel.getPending.resolves([]);

        service = createReminderService(mockPatrolModel, mockReminderModel);
    });

    describe('checkAndCreateReminders()', () => {
        it('creates a reminder when daysLeft matches a default interval (14)', async () => {
            mockPatrolModel.getAll.resolves([
                makePatrol('p-1', inDays(14)),
            ]);

            const result = await service.checkAndCreateReminders();

            expect(result.created).to.equal(1);
            expect(mockReminderModel.create.calledOnce).to.be.true;
            const [data] = mockReminderModel.create.firstCall.args;
            expect(data.patrolId).to.equal('p-1');
            expect(data.daysRemaining).to.equal(14);
            expect(data.channel).to.equal('email');
        });

        it('creates a reminder when daysLeft matches interval 7', async () => {
            mockPatrolModel.getAll.resolves([
                makePatrol('p-2', inDays(7)),
            ]);

            const result = await service.checkAndCreateReminders();

            expect(result.created).to.equal(1);
            const [data] = mockReminderModel.create.firstCall.args;
            expect(data.daysRemaining).to.equal(7);
        });

        it('creates a reminder when daysLeft matches interval 2', async () => {
            mockPatrolModel.getAll.resolves([
                makePatrol('p-3', inDays(2)),
            ]);

            const result = await service.checkAndCreateReminders();

            expect(result.created).to.equal(1);
            const [data] = mockReminderModel.create.firstCall.args;
            expect(data.daysRemaining).to.equal(2);
        });

        it('skips if reminder already exists for that patrol + daysLeft', async () => {
            mockPatrolModel.getAll.resolves([
                makePatrol('p-1', inDays(14)),
            ]);
            mockReminderModel.getByPatrolAndDays.resolves([{ id: 'r-existing' }]);

            const result = await service.checkAndCreateReminders();

            expect(result.created).to.equal(0);
            expect(mockReminderModel.create.called).to.be.false;
        });

        it('skips patrols with no trialEndDate', async () => {
            mockPatrolModel.getAll.resolves([
                makePatrol('p-no-end', null),
            ]);

            const result = await service.checkAndCreateReminders();

            expect(result.created).to.equal(0);
            expect(mockReminderModel.create.called).to.be.false;
        });

        it('skips patrols whose daysLeft does not match any interval', async () => {
            // 20 days left — not in [14, 7, 2]
            mockPatrolModel.getAll.resolves([
                makePatrol('p-far', inDays(20)),
            ]);

            const result = await service.checkAndCreateReminders();

            expect(result.created).to.equal(0);
            expect(mockReminderModel.create.called).to.be.false;
        });

        it('creates multiple reminders for multiple matching patrols', async () => {
            mockPatrolModel.getAll.resolves([
                makePatrol('p-14', inDays(14)),
                makePatrol('p-7', inDays(7)),
            ]);

            const result = await service.checkAndCreateReminders();

            expect(result.created).to.equal(2);
            expect(mockReminderModel.create.callCount).to.equal(2);
        });

        it('queries patrolModel with status trial filter', async () => {
            mockPatrolModel.getAll.resolves([]);

            await service.checkAndCreateReminders();

            expect(mockPatrolModel.getAll.calledWith({ status: 'trial' })).to.be.true;
        });

        it('returns {created: 0} when no trial patrols exist', async () => {
            mockPatrolModel.getAll.resolves([]);

            const result = await service.checkAndCreateReminders();

            expect(result).to.deep.equal({ created: 0 });
        });
    });

    describe('getPending()', () => {
        it('delegates to reminderModel.getPending', async () => {
            const fakeReminders = [{ id: 'r-1', status: 'pending' }];
            mockReminderModel.getPending.resolves(fakeReminders);

            const result = await service.getPending();

            expect(mockReminderModel.getPending.calledOnce).to.be.true;
            expect(result).to.deep.equal(fakeReminders);
        });
    });
});
