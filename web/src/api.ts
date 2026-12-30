export type Stage = 'RECEIVED' | 'DOCS_CHECKED' | 'SUBMITTED' | 'ISSUED' | 'DELIVERED' | 'ON_HOLD';
export type Health = 'LATE' | 'AT_RISK' | 'ON_TRACK' | 'DONE';

export interface Order {
  reference: string;
  customerName: string;
  email: string;
  serviceLabel: string;
  receivedOn: string;
  stage: Stage;
  stageSince: string;
  neededBy: string | null;
  heldFrom: Stage | null;
  holdReason: string | null;
  dueOn: string;
  health: Health;
  warnings: string[];
}

export interface HistoryEntry {
  id: number;
  action: 'IMPORTED' | 'ADVANCED' | 'PUT_ON_HOLD' | 'TAKEN_OFF_HOLD';
  fromStage: Stage | null;
  toStage: Stage;
  reason: string | null;
  actor: string;
  businessDate: string;
  recordedAt: string;
}
export type OrderDetail = Order & { history: HistoryEntry[] };

export interface RankedOrder {
  order: Order;
  kind: 'WORK' | 'CHASE';
  deadline: string;
  why: string;
}

export interface CustomerStatus {
  reference: string;
  service: string;
  headline: string;
  message: string;
  updatedOn: string;
  expectedBy: string | null;
  delayNote: string | null;
  steps: { label: string; done: boolean }[];
}

async function call<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(`/api/${path}`, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Validation errors arrive as a list, rule errors as a single string.
    const message = [data?.message].flat()[0];
    throw new Error(message ?? "The server isn't responding. Try again in a moment.");
  }
  return data as T;
}

export const api = {
  today: () => call<{ today: string; dailyCapacity: number }>('today'),
  orders: (filters: URLSearchParams) => call<Order[]>(`orders?${filters}`),
  order: (ref: string) => call<OrderDetail>(`orders/${encodeURIComponent(ref)}`),
  priorities: () => call<{ today: RankedOrder[]; later: RankedOrder[] }>('priorities'),
  change: (ref: string, action: 'advance' | 'hold' | 'release', body: object) =>
    call<OrderDetail>(`orders/${encodeURIComponent(ref)}/${action}`, body),
  status: (reference: string, email: string) => call<CustomerStatus>('status', { reference, email }),
};
