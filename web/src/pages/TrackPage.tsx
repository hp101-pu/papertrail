import { FormEvent, useState } from 'react';
import { api, CustomerStatus } from '../api';
import { formatDate } from '../shared';

export function TrackPage() {
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<CustomerStatus>();
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setStatus(undefined);
    try {
      setStatus(await api.status(reference, email));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <main className="track">
      <strong>PaperTrail</strong>
      <h1>Track your order</h1>
      <form onSubmit={submit}>
        <label>
          Order reference
          <input required placeholder="PT-1001" value={reference} onChange={(e) => setReference(e.target.value)} />
        </label>
        <label>
          Email you ordered with
          <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button>See where it is</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {status && (
        <section aria-live="polite">
          <small>{status.service}, {status.reference}</small>
          <h2>{status.headline}</h2>
          <p>{status.message}</p>
          {status.delayNote && <p>{status.delayNote}</p>}
          {status.expectedBy && <p>We expect to finish by <b>{formatDate(status.expectedBy)}</b>.</p>}
          <ol className="steps">
            {status.steps.map((s) => (
              <li key={s.label} className={s.done ? 'done' : ''}>
                {s.label}<span className="sr">{s.done ? ' (done)' : ' (not yet)'}</span>
              </li>
            ))}
          </ol>
          <small>Last updated {formatDate(status.updatedOn)}</small>
        </section>
      )}
    </main>
  );
}
