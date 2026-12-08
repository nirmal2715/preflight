'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, LockKeyhole, RotateCcw, X } from 'lucide-react';
import { Stars } from '../../ui';
import styles from '../../pages.module.css';

type Status = 'pending' | 'approved' | 'rejected';
type Review = {
  id: string; name: string; role: string; rating: number; title: string; body: string;
  status: Status; createdAt: string; flags: string[];
};

const tokenKey = 'preflight-review-token';

export function ModerateView() {
  const [token, setToken] = useState('');
  const [draft, setDraft] = useState('');
  const [tab, setTab] = useState<Status>('pending');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(tokenKey);
      if (saved) setToken(saved);
    } catch {
      // Ask again each visit.
    }
  }, []);

  const load = useCallback(async (key: string, status: Status) => {
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/reviews?status=${status}`, { headers: { Authorization: `Bearer ${key}` }, cache: 'no-store' });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setMessage('That token was not accepted.');
        setToken('');
        try { sessionStorage.removeItem(tokenKey); } catch { /* ignore */ }
        return;
      }
      if (!data.connected) {
        setMessage('Review storage is not connected yet. Set PREFLIGHT_REVIEWS_STORE to turn submissions on.');
        setReviews([]);
        return;
      }
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } catch {
      setMessage('Reviews could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) void load(token, tab);
  }, [token, tab, load]);

  function signIn(event: FormEvent) {
    event.preventDefault();
    const key = draft.trim();
    if (!key) return;
    setToken(key);
    setDraft('');
    try { sessionStorage.setItem(tokenKey, key); } catch { /* ignore */ }
  }

  async function decide(id: string, status: Status) {
    const response = await fetch(`/api/reviews?id=${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      setMessage('That change was not saved.');
      return;
    }
    setReviews(current => current.filter(review => review.id !== id));
    setMessage(status === 'approved' ? 'Published.' : status === 'rejected' ? 'Rejected.' : 'Moved back to pending.');
  }

  return (
    <div className={styles.page} data-tone="light">
      <header className={`${styles.hero} ${styles.heroCompact}`}>
        <p className={styles.eyebrow}>Reviews · moderation</p>
        <h1 className={styles.titleSmall}>Approve reviews</h1>
        <p className={styles.lead}>Nothing appears on the reviews page until it is approved here.</p>
      </header>

      {!token ? (
        <form className={styles.tokenForm} onSubmit={signIn}>
          <LockKeyhole size={20} aria-hidden="true" />
          <label htmlFor="moderation-token">Moderation token</label>
          <input id="moderation-token" type="password" autoComplete="off" value={draft} onChange={event => setDraft(event.target.value)} />
          <button className={styles.buttonPrimary} type="submit">Continue</button>
          <p className={styles.fieldHint}>The value of PREFLIGHT_REVIEWS_ADMIN_TOKEN on the server. Kept for this browser tab only.</p>
          {message && <p className={styles.fieldError} role="alert">{message}</p>}
        </form>
      ) : (
        <section className={styles.moderation}>
          <div className={styles.moderationBar}>
            <div className={styles.segmentedLight} role="tablist" aria-label="Status">
              {(['pending', 'approved', 'rejected'] as const).map(status => (
                <button key={status} role="tab" type="button" aria-selected={tab === status} onClick={() => setTab(status)}>
                  {status[0].toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
            <button type="button" className={styles.buttonGhost} onClick={() => {
              setToken('');
              try { sessionStorage.removeItem(tokenKey); } catch { /* ignore */ }
            }}>Sign out</button>
          </div>
          {message && <p className={styles.notice} role="status">{message}</p>}
          {loading && <p className={styles.muted}>Loading…</p>}
          {!loading && reviews.length === 0 && <p className={styles.muted}>Nothing {tab} right now.</p>}
          <ol className={styles.reviews}>
            {reviews.map(review => (
              <li key={review.id} className={styles.review}>
                <div className={styles.reviewTop}>
                  <span className={styles.avatar} aria-hidden="true">{review.name.slice(0, 1).toUpperCase()}</span>
                  <div>
                    <p className={styles.reviewer}>{review.name}</p>
                    {review.role && <p className={styles.reviewRole}>{review.role}</p>}
                  </div>
                  <Stars value={review.rating} />
                </div>
                <h3>{review.title}</h3>
                <p className={styles.reviewBody}>{review.body}</p>
                {review.flags.length > 0 && (
                  <ul className={styles.flags}>{review.flags.map(flag => <li key={flag}>{flag}</li>)}</ul>
                )}
                <div className={styles.decide}>
                  <time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleString()}</time>
                  {review.status !== 'approved' && (
                    <button type="button" className={styles.buttonPrimary} onClick={() => decide(review.id, 'approved')}>
                      <Check size={16} aria-hidden="true" />Approve
                    </button>
                  )}
                  {review.status !== 'rejected' && (
                    <button type="button" className={styles.buttonGhost} onClick={() => decide(review.id, 'rejected')}>
                      <X size={16} aria-hidden="true" />Reject
                    </button>
                  )}
                  {review.status !== 'pending' && (
                    <button type="button" className={styles.buttonGhost} onClick={() => decide(review.id, 'pending')}>
                      <RotateCcw size={16} aria-hidden="true" />Back to pending
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
