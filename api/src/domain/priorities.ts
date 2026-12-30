import { OrderStage } from './stages';
import { workingDaysBetween } from './working-days';

/**
 * Part 2: "I have 40 open orders and time to work on 10. Which 10?"
 *
 * 1. Each order's real deadline is the EARLIER of our due date and the date
 *    the customer needs the document.
 * 2. Orders the team can move themselves come first, soonest deadline first.
 * 3. Orders waiting on someone else are "chase" orders. They only fill slots
 *    left over, because working on them may not move them.
 */
export interface Rankable {
  reference: string;
  stage: OrderStage;
  dueOn: string;
  neededBy: string | null;
  holdReason: string | null;
  receivedOn: string;
}

export interface RankedOrder<T> {
  order: T;
  kind: 'WORK' | 'CHASE';
  deadline: string;
  why: string;
}

/** Assumption: Submitted waits on the authority, On hold waits on an answer. */
const WAITING_ON_OTHERS: OrderStage[] = ['SUBMITTED', 'ON_HOLD'];

const NEXT_ACTION: Record<OrderStage, string> = {
  RECEIVED: 'Check the documents',
  DOCS_CHECKED: 'Submit the application',
  SUBMITTED: 'Chase the authority',
  ISSUED: 'Deliver the document',
  ON_HOLD: 'Chase what is blocking it',
  DELIVERED: '',
};

export function effectiveDeadline(o: { dueOn: string; neededBy: string | null }): string {
  return o.neededBy && o.neededBy < o.dueOn ? o.neededBy : o.dueOn;
}

function explain(o: Rankable, deadline: string, today: string): string {
  const action =
    o.stage === 'ON_HOLD' && !o.holdReason
      ? 'Find out why it is on hold (no reason recorded)'
      : NEXT_ACTION[o.stage];
  const source = deadline === o.dueOn ? 'our due date' : 'the date the customer needs it';
  const days = (n: number) => `${n} working day${n === 1 ? '' : 's'}`;

  if (deadline < today) return `${action}: ${days(workingDaysBetween(deadline, today))} past ${source}.`;
  if (deadline === today) return `${action}: today is ${source}.`;
  return `${action}: ${days(workingDaysBetween(today, deadline))} until ${source}.`;
}

export function rankOrders<T extends Rankable>(orders: T[], today: string, capacity: number) {
  const picks: RankedOrder<T>[] = orders
    .filter((o) => o.stage !== 'DELIVERED')
    .map((order) => {
      const deadline = effectiveDeadline(order);
      return {
        order,
        deadline,
        kind: WAITING_ON_OTHERS.includes(order.stage) ? ('CHASE' as const) : ('WORK' as const),
        why: explain(order, deadline, today),
      };
    })
    // Same deadline: the customer who has waited longest goes first.
    .sort(
      (a, b) =>
        a.deadline.localeCompare(b.deadline) ||
        a.order.receivedOn.localeCompare(b.order.receivedOn) ||
        a.order.reference.localeCompare(b.order.reference),
    );

  const queue = [
    ...picks.filter((p) => p.kind === 'WORK'),
    ...picks.filter((p) => p.kind === 'CHASE'),
  ];
  return { today: queue.slice(0, capacity), later: queue.slice(capacity) };
}
