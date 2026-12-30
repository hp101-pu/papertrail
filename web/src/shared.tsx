import { useEffect, useState } from 'react';
import { Health, Order, Stage } from './api';

export const STAGES: Stage[] = ['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED'];

export const STAGE_LABEL: Record<Stage, string> = {
  RECEIVED: 'Received',
  DOCS_CHECKED: 'Documents checked',
  SUBMITTED: 'Submitted',
  ISSUED: 'Issued',
  DELIVERED: 'Delivered',
  ON_HOLD: 'On hold',
};

export const HEALTH_LABEL: Record<Health, string> = {
  LATE: 'Late',
  AT_RISK: 'At risk',
  ON_TRACK: 'On track',
  DONE: 'Done',
};

export function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

export const HealthBadge = ({ health }: { health: Health }) => (
  <span className={`badge ${health.toLowerCase()}`}>{HEALTH_LABEL[health]}</span>
);

export const StageText = ({ order }: { order: Order }) => (
  <>
    {STAGE_LABEL[order.stage]}
    {order.heldFrom && <small>from {STAGE_LABEL[order.heldFrom]}</small>}
  </>
);

export const Warnings = ({ items }: { items: string[] }) => (
  <>{items.map((w) => <small className="warning" key={w}>{w}</small>)}</>
);

/** Loads data when `key` changes and ignores answers that arrive too late. */
export function useLoad<T>(load: () => Promise<T>, key = '') {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    setError('');
    load().then((d) => current && setData(d), (e: Error) => current && setError(e.message));
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { data, error, setData };
}
