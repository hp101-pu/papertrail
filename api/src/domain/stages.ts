/** The stage rules. No framework or database code, so they are easy to test. */
export const STAGES = ['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED'] as const;
export type Stage = (typeof STAGES)[number];

export const ALL_STAGES = [...STAGES, 'ON_HOLD'] as const;
export type OrderStage = (typeof ALL_STAGES)[number];

/** Thrown when a move breaks a rule. The API turns it into a 409 response. */
export class RuleError extends Error {}

export interface StageState {
  stage: OrderStage;
  heldFrom: Stage | null;
  holdReason: string | null;
}

export function advance(order: StageState): StageState {
  if (order.stage === 'ON_HOLD') {
    throw new RuleError('This order is on hold. Take it off hold before moving it on.');
  }
  if (order.stage === 'DELIVERED') {
    throw new RuleError('This order is already delivered, so there is no next stage.');
  }
  const next = STAGES[STAGES.indexOf(order.stage) + 1];
  return { stage: next, heldFrom: null, holdReason: null };
}

export function putOnHold(order: StageState, reason: string): StageState {
  if (order.stage === 'ON_HOLD') throw new RuleError('This order is already on hold.');
  if (order.stage === 'DELIVERED') {
    throw new RuleError('A delivered order cannot be put on hold.');
  }
  if (!reason.trim()) throw new RuleError('A reason is required to put an order on hold.');
  return { stage: 'ON_HOLD', heldFrom: order.stage, holdReason: reason.trim() };
}

export function takeOffHold(order: StageState): StageState {
  if (order.stage !== 'ON_HOLD') throw new RuleError('This order is not on hold.');
  if (!order.heldFrom) {
    throw new RuleError('This order has no record of the stage it was held from.');
  }
  return { stage: order.heldFrom, heldFrom: null, holdReason: null };
}
