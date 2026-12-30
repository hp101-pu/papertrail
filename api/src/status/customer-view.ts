import { dueDate, Service, SERVICES } from '../domain/deadlines';
import { OrderStage, Stage, STAGES } from '../domain/stages';

const STEP_LABELS: Record<Stage, string> = {
  RECEIVED: 'Order received',
  DOCS_CHECKED: 'Documents checked',
  SUBMITTED: 'Sent to the authority',
  ISSUED: 'Document issued',
  DELIVERED: 'Delivered',
};

const MESSAGES: Record<OrderStage, { headline: string; message: string }> = {
  RECEIVED: {
    headline: 'We have your order',
    message: 'Next, we will check that your documents are complete.',
  },
  DOCS_CHECKED: {
    headline: 'Your documents have been checked',
    message: 'Next, we will send your application to the authority.',
  },
  SUBMITTED: {
    headline: 'Your application is with the authority',
    message: 'We are waiting for them to issue your document.',
  },
  ISSUED: {
    headline: 'Your document has been issued',
    message: 'Next, we will deliver it to you.',
  },
  DELIVERED: { headline: 'Your order is complete', message: 'Your document has been delivered.' },
  ON_HOLD: {
    headline: 'Your order is paused',
    message:
      'We need to sort something out before we can continue. Contact us with your order reference if you would like to know more.',
  },
};

interface CustomerOrder {
  reference: string;
  service: Service;
  receivedOn: string;
  stage: OrderStage;
  stageSince: string;
  heldFrom: Stage | null;
}

/**
 * What a customer may see. This builds a new object field by field, so a column
 * added to the orders table later can't leak by accident. Left out on purpose:
 * hold reasons, staff names, history, late / at risk labels and warnings.
 */
export function customerView(order: CustomerOrder, today: string) {
  const reached = STAGES.indexOf(order.stage === 'ON_HOLD' ? order.heldFrom! : order.stage);
  const due = dueDate(order.service, order.receivedOn);
  const open = order.stage !== 'DELIVERED';
  const overdue = open && due < today;

  return {
    reference: order.reference,
    service: SERVICES[order.service].label,
    ...MESSAGES[order.stage],
    updatedOn: order.stageSince,
    // No date while paused or overdue: we would be promising something we can't back up.
    expectedBy: open && !overdue && order.stage !== 'ON_HOLD' ? due : null,
    delayNote: overdue
      ? "This is taking longer than we planned, and we're sorry for the wait."
      : null,
    steps: STAGES.map((stage, i) => ({ label: STEP_LABELS[stage], done: i <= reached })),
  };
}
