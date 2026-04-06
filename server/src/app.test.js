import { describe, it } from 'mocha';
import { expect } from 'chai';
import request from 'supertest';
import app from './app.js';

describe('app', () => {
    describe('GET /health', () => {
        it('should return 200 with status ok', async () => {
            const res = await request(app).get('/health');
            expect(res.status).to.equal(200);
            expect(res.body).to.deep.equal({ status: 'ok' });
        });
    });

    describe('unknown route', () => {
        it('should return 404', async () => {
            const res = await request(app).get('/nonexistent');
            expect(res.status).to.equal(404);
        });
    });
});
