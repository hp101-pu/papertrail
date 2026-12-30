import { OrderStage } from './stages';
import { addWorkingDays } from './working-days';

export const SERVICES = {
  POLICE_CERT: { label: 'Police certificate', targetDays: 10 },
  APOSTILLE: { label: 'Apostille', targetDays: 7 },
  FINGERPRINT: { label: 'Fingerprinting', targetDays: 3 },
} as const;
export type Service = keyof typeof SERVICES;

export const HEALTHS = ['LATE', 'AT_RISK', 'ON_TRACK', 'DONE'] as const;
export type Health = (typeof HEALTHS)[number];

export function dueDate(service: Service, receivedOn: string): string {
  return addWorkingDays(receivedOn, SERVICES[service].targetDays);
}

/**
 * Late: due date has passed and the order isn't delivered.
 * At risk: due today or within the next `windowDays` working days.
 *
 * Holds do NOT pause the clock: the customer is still waiting, and pausing
 * would hide orders that were put on hold and forgotten.
 */
export function healthOf(
  stage: OrderStage,
  due: string,
  today: string,
  windowDays: number,
): Health {
  if (stage === 'DELIVERED') return 'DONE';
  if (due < today) return 'LATE';
  if (due <= addWorkingDays(today, windowDays)) return 'AT_RISK';
  return 'ON_TRACK';
}
