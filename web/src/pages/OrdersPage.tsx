import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import {
  formatDate, HEALTH_LABEL, HealthBadge, STAGE_LABEL, STAGES, StageText, useLoad, Warnings,
} from '../shared';

export function OrdersPage() {
  // Filters live in the URL, so a filtered list can be shared or bookmarked.
  const [params, setParams] = useSearchParams();
  const { data: orders, error } = useLoad(() => api.orders(params), params.toString());

  const setFilter = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };

  return (
    <>
      <h1>Orders</h1>
      <div className="filters">
        <label>
          Stage
          <select value={params.get('stage') ?? ''} onChange={(e) => setFilter('stage', e.target.value)}>
            <option value="">All stages</option>
            {[...STAGES, 'ON_HOLD' as const].map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
          </select>
        </label>
        <label>
          Late or at risk
          <select value={params.get('health') ?? ''} onChange={(e) => setFilter('health', e.target.value)}>
            <option value="">All orders</option>
            {(['LATE', 'AT_RISK', 'ON_TRACK'] as const).map((h) => <option key={h} value={h}>{HEALTH_LABEL[h]}</option>)}
          </select>
        </label>
        {params.size > 0 && <button className="plain" onClick={() => setParams({})}>Clear filters</button>}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {orders?.length === 0 && <p>No orders match these filters.</p>}
      {!!orders?.length && (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Service</th><th>Stage</th><th>Due</th><th>Status</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.reference}>
                  <td><Link to={`/orders/${o.reference}`}>{o.reference}</Link></td>
                  <td>{o.customerName}<Warnings items={o.warnings} /></td>
                  <td>{o.serviceLabel}</td>
                  <td><StageText order={o} /></td>
                  <td>{formatDate(o.dueOn)}</td>
                  <td><HealthBadge health={o.health} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
