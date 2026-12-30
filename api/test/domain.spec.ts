import { dueDate, healthOf } from '../src/domain/deadlines';
import { Rankable, rankOrders } from '../src/domain/priorities';
import { advance, putOnHold, RuleError, StageState, takeOffHold } from '../src/domain/stages';

const TODAY = '2027-01-11'; // a Monday

describe('due dates', () => {
  it.each([
    ['received on a weekday', 'FINGERPRINT', '2027-01-05', '2027-01-08'],
    ['received on a Friday, so day 1 is Monday', 'FINGERPRINT', '2027-01-08', '2027-01-13'],
    ['received on a Saturday, so day 1 is Monday', 'POLICE_CERT', '2027-01-02', '2027-01-15'],
    ['crosses New Year, holidays ignored', 'APOSTILLE', '2026-12-31', '2027-01-11'],
  ] as const)('%s', (_name, service, received, expected) => {
    expect(dueDate(service, received)).toBe(expected);
  });
});

describe('late and at risk', () => {
  const health = (due: string, today = TODAY) => healthOf('SUBMITTED', due, today, 2);

  it('is late only once the due date has passed', () => {
    expect(health('2027-01-08')).toBe('LATE');
    expect(health('2027-01-11')).toBe('AT_RISK');
  });
  it('is at risk up to 2 working days ahead, not 3', () => {
    expect(health('2027-01-13')).toBe('AT_RISK');
    expect(health('2027-01-14')).toBe('ON_TRACK');
  });
  it('skips the weekend when looking ahead from a Friday', () => {
    expect(health('2027-01-19', '2027-01-15')).toBe('AT_RISK');
  });
  it('never marks a delivered order late', () => {
    expect(healthOf('DELIVERED', '2026-12-30', TODAY, 2)).toBe('DONE');
  });
  it('keeps the clock running while on hold', () => {
    expect(healthOf('ON_HOLD', '2027-01-06', TODAY, 2)).toBe('LATE');
  });
});

describe('stage rules', () => {
  const at = (stage: StageState['stage'], heldFrom: StageState['heldFrom'] = null) => ({
    stage,
    heldFrom,
    holdReason: null,
  });

  it('moves one step at a time and stops at Delivered', () => {
    expect(advance(at('RECEIVED')).stage).toBe('DOCS_CHECKED');
    expect(advance(at('ISSUED')).stage).toBe('DELIVERED');
    expect(() => advance(at('DELIVERED'))).toThrow(RuleError);
  });
  it('cannot advance while on hold', () => {
    expect(() => advance(at('ON_HOLD', 'SUBMITTED'))).toThrow(RuleError);
  });
  it.each(['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED'] as const)(
    'returns to %s after a hold',
    (stage) => {
      const held = putOnHold(at(stage), 'Waiting for a new scan');
      expect(held).toEqual({ stage: 'ON_HOLD', heldFrom: stage, holdReason: 'Waiting for a new scan' });
      expect(takeOffHold(held)).toEqual({ stage, heldFrom: null, holdReason: null });
    },
  );
  it('refuses holds that make no sense', () => {
    expect(() => putOnHold(at('DELIVERED'), 'x')).toThrow(RuleError);
    expect(() => putOnHold(at('ON_HOLD', 'RECEIVED'), 'x')).toThrow(RuleError);
    expect(() => putOnHold(at('RECEIVED'), '   ')).toThrow(RuleError);
    expect(() => takeOffHold(at('RECEIVED'))).toThrow(RuleError);
  });
});

describe("today's picks", () => {
  const order = (reference: string, over: Partial<Rankable>): Rankable => ({
    reference,
    stage: 'RECEIVED',
    dueOn: '2027-01-20',
    neededBy: null,
    holdReason: null,
    receivedOn: '2027-01-05',
    ...over,
  });
  const refs = (orders: Rankable[], capacity = 10) =>
    rankOrders(orders, TODAY, capacity).today.map((p) => p.order.reference);

  it("uses the customer's date when it is sooner than ours", () => {
    expect(refs([order('A', { dueOn: '2027-01-15' }), order('B', { neededBy: '2027-01-14' })])).toEqual(['B', 'A']);
  });
  it('fills slots with orders the team can move before ones to chase', () => {
    const orders = [
      order('late-but-waiting', { stage: 'SUBMITTED', dueOn: '2027-01-04' }),
      order('can-move', {}),
    ];
    expect(refs(orders, 1)).toEqual(['can-move']);
    expect(refs(orders, 2)).toEqual(['can-move', 'late-but-waiting']);
  });
  it('leaves out delivered orders and never exceeds capacity', () => {
    const orders = Array.from({ length: 40 }, (_, i) => order(`PT-${i}`, {}));
    expect(refs([order('done', { stage: 'DELIVERED' }), ...orders])).toHaveLength(10);
  });
});
