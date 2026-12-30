import { Link } from 'react-router-dom';
import { api, RankedOrder } from '../api';
import { formatDate, HealthBadge, useLoad, Warnings } from '../shared';

const Picks = ({ items, start }: { items: RankedOrder[]; start: number }) => (
  <ol className="picks" start={start}>
    {items.map(({ order, why, deadline }) => (
      <li key={order.reference}>
        <div>
          <Link to={`/orders/${order.reference}`}>{order.reference}</Link> {order.customerName}, {order.serviceLabel}
          <p>{why}</p>
          <Warnings items={order.warnings} />
        </div>
        <div className="when">{formatDate(deadline)}<HealthBadge health={order.health} /></div>
      </li>
    ))}
  </ol>
);

export function TodayPage() {
  const { data, error } = useLoad(api.priorities);
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p>Loading…</p>;

  const work = data.today.filter((p) => p.kind === 'WORK');
  const chase = data.today.filter((p) => p.kind === 'CHASE');
  return (
    <>
      <h1>Today's picks</h1>
      <p>
        {data.today.length} orders to work on, soonest deadline first. The deadline is our due date
        or the date the customer needs it, whichever comes first.
      </p>
      {work.length > 0 && <><h2>Move these on</h2><Picks items={work} start={1} /></>}
      {chase.length > 0 && (
        <><h2>Then chase these</h2><p>They are waiting on someone else.</p><Picks items={chase} start={work.length + 1} /></>
      )}
      {data.later.length > 0 && (
        <details>
          <summary>Not today ({data.later.length})</summary>
          <Picks items={data.later} start={data.today.length + 1} />
        </details>
      )}
    </>
  );
}
