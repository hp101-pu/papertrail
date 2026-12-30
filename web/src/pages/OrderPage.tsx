import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, HistoryEntry } from '../api';
import { formatDate, HealthBadge, STAGE_LABEL, STAGES, StageText, useLoad, Warnings } from '../shared';

function describe(e: HistoryEntry) {
  switch (e.action) {
    case 'IMPORTED': return `Imported at ${STAGE_LABEL[e.toStage]}`;
    case 'ADVANCED': return `Moved from ${STAGE_LABEL[e.fromStage!]} to ${STAGE_LABEL[e.toStage]}`;
    case 'PUT_ON_HOLD': return `Put on hold from ${STAGE_LABEL[e.fromStage!]}: ${e.reason}`;
    case 'TAKEN_OFF_HOLD': return `Taken off hold, back to ${STAGE_LABEL[e.toStage]}`;
  }
}

export function OrderPage() {
  const { reference = '' } = useParams();
  const { data: order, error, setData } = useLoad(() => api.order(reference), reference);
  const [actor, setActor] = useState('');
  const [reason, setReason] = useState('');
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!order) return <p>Loading…</p>;

  async function change(action: 'advance' | 'hold' | 'release') {
    setSaving(true);
    setProblem('');
    try {
      setData(await api.change(reference, action, { actor, reason, expectedStage: order!.stage }));
      setReason('');
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const next = STAGES[STAGES.indexOf(order.stage) + 1];
  const facts = [
    ['Stage', <StageText order={order} />],
    ['In this stage since', formatDate(order.stageSince)],
    ['Received', formatDate(order.receivedOn)],
    ['Due', formatDate(order.dueOn)],
    ['Customer needs it by', order.neededBy ? formatDate(order.neededBy) : 'Not given'],
    ['Email', order.email],
    ...(order.stage === 'ON_HOLD' ? [['Hold reason', order.holdReason ?? 'Not recorded']] : []),
  ] as [string, React.ReactNode][];

  return (
    <>
      <p><Link to="/">All orders</Link></p>
      <h1>{order.reference} <HealthBadge health={order.health} /></h1>
      <p>{order.serviceLabel} for {order.customerName}<Warnings items={order.warnings} /></p>

      <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

      {order.stage !== 'DELIVERED' && (
        <section>
          <h2>Update this order</h2>
          <label>Your name<input value={actor} onChange={(e) => setActor(e.target.value)} /></label>
          {order.stage === 'ON_HOLD' ? (
            <button disabled={saving} onClick={() => change('release')}>
              Take off hold, back to {STAGE_LABEL[order.heldFrom!]}
            </button>
          ) : (
            <>
              <button disabled={saving} onClick={() => change('advance')}>Move to {STAGE_LABEL[next]}</button>
              <label>Reason for hold<input value={reason} onChange={(e) => setReason(e.target.value)} /></label>
              <button className="secondary" disabled={saving} onClick={() => change('hold')}>Put on hold</button>
            </>
          )}
          {problem && <p className="error" role="alert">{problem}</p>}
        </section>
      )}

      <h2>History</h2>
      <ol className="history">
        {order.history.map((e) => (
          <li key={e.id}>
            {describe(e)}
            <small title={`Recorded ${new Date(e.recordedAt).toLocaleString()}`}>
              {formatDate(e.businessDate)} by {e.actor}
            </small>
          </li>
        ))}
      </ol>
    </>
  );
}
