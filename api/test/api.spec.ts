import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

/** Calls the real HTTP API, the way someone bypassing the pages would. */
describe('API', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const post = (path: string, body: object = {}) => http().post(`/api/${path}`).send(body);
  const stageOf = async (ref: string) => (await http().get(`/api/orders/${ref}`)).body.stage;
  const refs = (res: request.Response) => res.body.map((o: { reference: string }) => o.reference);

  beforeEach(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    await app.init(); // a fresh in-memory database, seeded from orders.json
  });
  afterEach(() => app.close());

  it('finds the late and at-risk orders in the sample data', async () => {
    expect(refs(await http().get('/api/orders?health=LATE'))).toEqual(['PT-1009', 'PT-1001', 'PT-1010', 'PT-1012']);
    expect(refs(await http().get('/api/orders?health=AT_RISK'))).toEqual(['PT-1002', 'PT-1003', 'PT-1007', 'PT-1008']);
    expect(refs(await http().get('/api/orders?stage=ON_HOLD&health=LATE'))).toEqual(['PT-1009']);
    expect(refs(await http().get('/api/orders')).at(-1)).toBe('PT-1005'); // delivered goes last
    await http().get('/api/orders?stage=NONSENSE').expect(400);
  });

  it('moves an order on and records what changed, when and who', async () => {
    const res = await post('orders/PT-1003/advance', { actor: ' Ravi ' }).expect(200);
    expect(res.body).toMatchObject({ stage: 'DOCS_CHECKED', stageSince: '2027-01-11' });
    expect(res.body.history[0]).toMatchObject({
      action: 'ADVANCED', fromStage: 'RECEIVED', toStage: 'DOCS_CHECKED', actor: 'Ravi', businessDate: '2027-01-11',
    });
  });

  it('rejects moves that break the rules and changes nothing', async () => {
    await post('orders/PT-1005/advance', { actor: 'Ravi' }).expect(409); // delivered
    await post('orders/PT-1005/hold', { actor: 'Ravi', reason: 'x' }).expect(409);
    await post('orders/PT-1004/advance', { actor: 'Ravi' }).expect(409); // on hold
    await post('orders/PT-1003/release', { actor: 'Ravi' }).expect(409); // not on hold
    await post('orders/PT-1003/hold', { actor: 'Ravi', reason: '  ' }).expect(400);
    await post('orders/PT-1003/advance', {}).expect(400); // no name
    await post('orders/PT-9999/advance', { actor: 'Ravi' }).expect(404);

    const after = (await http().get('/api/orders/PT-1003')).body;
    expect(after.stage).toBe('RECEIVED');
    expect(after.history).toHaveLength(1); // only the import
  });

  it('ignores a target stage smuggled into the request', async () => {
    await post('orders/PT-1003/advance', { actor: 'Ravi', stage: 'DELIVERED' }).expect(200);
    expect(await stageOf('PT-1003')).toBe('DOCS_CHECKED');
  });

  it('moves an order once when two people click at the same time', async () => {
    const body = { actor: 'Ravi', expectedStage: 'RECEIVED' };
    const results = await Promise.all([1, 2].map(() => post('orders/PT-1003/advance', body)));
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await stageOf('PT-1003')).toBe('DOCS_CHECKED');
  });

  describe('customer status', () => {
    const status = (reference: string, email: string) => post('status', { reference, email });

    it('matches despite untidy case and spaces', async () => {
      await status(' pt-1003 ', 'MEI.tanaka@example.com ').expect(200);
    });

    it('gives the same answer for a wrong email and a wrong reference', async () => {
      const wrongEmail = await status('PT-1003', 'someone@example.com').expect(404);
      const wrongRef = await status('PT-9999', 'mei.tanaka@example.com').expect(404);
      expect(wrongEmail.body).toEqual(wrongRef.body);
    });

    it('shows only customer-safe fields', async () => {
      const res = await status('PT-1004', 'lucas.pereira@example.com').expect(200);
      expect(Object.keys(res.body).sort()).toEqual(
        ['delayNote', 'expectedBy', 'headline', 'message', 'reference', 'service', 'steps', 'updatedOn'],
      );
      expect(JSON.stringify(res.body)).not.toContain('Passport');
    });
  });
});
