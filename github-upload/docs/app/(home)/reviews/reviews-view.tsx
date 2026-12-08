'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CheckCircle2, MessageSquareQuote, ShieldCheck } from 'lucide-react';
import { useSite } from '../shell';
import { Stars } from '../ui';
import { usePageMotion } from '../page-motion';
import { reviewLimits, validateReview, type ReviewField } from './review-rules';
import styles from '../pages.module.css';

type PublicReview = { id: string; name: string; role: string; rating: number; title: string; body: string; createdAt: string };
type Load = { state: 'loading' } | { state: 'ready'; connected: boolean; reviews: PublicReview[] } | { state: 'error' };
type Sort = 'newest' | 'highest' | 'lowest';

const empty = { name: '', role: '', rating: 0, title: '', body: '', consent: false, website: '' };

export function ReviewsView() {
  const root = useRef<HTMLDivElement>(null);
  const { enhanced } = useSite();
  usePageMotion(root, enhanced);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [form, setForm] = useState(empty);
  const [touched, setTouched] = useState<Partial<Record<ReviewField, boolean>>>({});
  const [serverErrors, setServerErrors] = useState<Partial<Record<ReviewField, string>>>({});
  const [submit, setSubmit] = useState<{ state: 'idle' | 'sending' | 'sent' | 'error'; message?: string }>({ state: 'idle' });
  const [filter, setFilter] = useState(0);
  const [sort, setSort] = useState<Sort>('newest');
  const [hover, setHover] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/reviews', { cache: 'no-store' })
      .then(response => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then(data => {
        if (!cancelled) setLoad({ state: 'ready', connected: Boolean(data.connected), reviews: Array.isArray(data.reviews) ? data.reviews : [] });
      })
      .catch(() => {
        if (!cancelled) setLoad({ state: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const reviews = load.state === 'ready' ? load.reviews : [];
  const connected = load.state === 'ready' && load.connected;
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  const counts = [5, 4, 3, 2, 1].map(stars => ({ stars, count: reviews.filter(review => review.rating === stars).length }));
  const shown = useMemo(() => {
    const list = filter ? reviews.filter(review => review.rating === filter) : [...reviews];
    if (sort === 'highest') list.sort((a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt));
    else if (sort === 'lowest') list.sort((a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt));
    else list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  }, [reviews, filter, sort]);

  const check = validateReview(form);
  const clientErrors = check.ok ? {} : check.errors;
  const errorFor = (field: ReviewField) => serverErrors[field] ?? (touched[field] ? clientErrors[field] : undefined);
  const set = <K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) => {
    setForm(current => ({ ...current, [key]: value }));
    setServerErrors(current => ({ ...current, [key]: undefined }));
  };

  async function send(event: FormEvent) {
    event.preventDefault();
    setTouched({ name: true, role: true, rating: true, title: true, body: true, consent: true });
    if (!check.ok) {
      const first = Object.keys(check.errors)[0];
      document.getElementById(`review-${first}`)?.focus();
      return;
    }
    if (!connected) return;
    setSubmit({ state: 'sending' });
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 422 && data.errors) {
        setServerErrors(data.errors);
        setSubmit({ state: 'idle' });
        return;
      }
      if (!response.ok) {
        setSubmit({ state: 'error', message: data.message ?? 'Something went wrong. Try again in a moment.' });
        return;
      }
      setSubmit({ state: 'sent' });
      setForm(empty);
      setTouched({});
    } catch {
      setSubmit({ state: 'error', message: 'The review could not be sent. Check your connection and try again.' });
    }
  }

  const bodyLength = form.body.trim().length;

  return (
    <div className={styles.page} ref={root} data-tone="light">
      <header className={`${styles.hero} ${styles.heroCompact}`}>
        <p className={styles.eyebrow} data-reveal>Reviews</p>
        <h1 className={styles.title} data-lines>
          <span className={styles.line}><span data-line-inner>From people</span></span>{' '}
          <span className={styles.line}><span data-line-inner>running <em>Preflight.</em></span></span>
        </h1>
        <p className={styles.lead} data-reveal>
          Tell others how it worked on your logs, agents and pipelines. Every review is read before it appears here.
        </p>
      </header>

      <div className={styles.reviewLayout}>
        <section className={styles.reviewList} aria-labelledby="published-title">
          <div className={styles.summary} data-reveal>
            <div className={styles.summaryScore}>
              <strong>{reviews.length ? average.toFixed(1) : '–'}</strong>
              <Stars value={average} size={18} />
              <span>{reviews.length === 1 ? '1 review' : `${reviews.length} reviews`}</span>
            </div>
            <ul className={styles.distribution} aria-label="Ratings">
              {counts.map(({ stars, count }) => (
                <li key={stars}>
                  <button type="button" aria-pressed={filter === stars} onClick={() => setFilter(filter === stars ? 0 : stars)}
                    disabled={!count}>
                    <span>{stars}</span>
                    <span className={styles.distributionBar} aria-hidden="true">
                      <i style={{ width: reviews.length ? `${(count / reviews.length) * 100}%` : '0%' }} />
                    </span>
                    <span>{count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.listHead} data-reveal>
            <h2 id="published-title">{filter ? `${filter}-star reviews` : 'Published reviews'}</h2>
            <label className={styles.sort}>
              <span>Sort</span>
              <select value={sort} onChange={event => setSort(event.target.value as Sort)}>
                <option value="newest">Newest</option>
                <option value="highest">Highest rated</option>
                <option value="lowest">Lowest rated</option>
              </select>
            </label>
          </div>

          {load.state === 'loading' && <p className={styles.muted} data-reveal>Loading reviews…</p>}
          {load.state === 'error' && <p className={styles.muted} data-reveal>Reviews could not be loaded right now.</p>}
          {load.state === 'ready' && shown.length === 0 && (
            <div className={styles.emptyState} data-reveal>
              <span className={styles.emptyArt} aria-hidden="true"><MessageSquareQuote size={30} /></span>
              <h3>{reviews.length ? 'No reviews with that rating yet' : 'No published reviews yet'}</h3>
              <p>{reviews.length ? 'Choose another rating to see more.' : 'Reviews appear here after they are approved.'}</p>
            </div>
          )}
          <ol className={styles.reviews}>
            {shown.map(review => (
              <li key={review.id} className={styles.review} data-reveal>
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
                <time dateTime={review.createdAt}>
                  {new Date(review.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </time>
              </li>
            ))}
          </ol>
        </section>

        <aside className={styles.reviewFormWrap} aria-labelledby="write-title">
          <form className={styles.reviewForm} onSubmit={send} noValidate data-reveal>
            <h2 id="write-title">Write a review</h2>
            {load.state === 'ready' && !connected && (
              <p className={styles.formNotice} role="note">
                Submissions open soon. You can fill in the form, but reviews can&apos;t be sent yet.
              </p>
            )}
            {submit.state === 'sent' ? (
              <div className={styles.sent} role="status">
                <CheckCircle2 size={34} aria-hidden="true" />
                <h3>Thanks — your review is in.</h3>
                <p>It will appear here once it has been approved.</p>
                <button type="button" className={styles.buttonGhost} onClick={() => setSubmit({ state: 'idle' })}>Write another</button>
              </div>
            ) : (
              <>
                <fieldset className={styles.ratingField} aria-describedby={errorFor('rating') ? 'review-rating-error' : undefined}>
                  <legend>Rating</legend>
                  <div className={styles.ratingStars} onPointerLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <label key={star} data-on={star <= (hover || form.rating)} onPointerEnter={() => setHover(star)}>
                        <input type="radio" name="rating" value={star} checked={form.rating === star}
                          id={star === 1 ? 'review-rating' : undefined}
                          onChange={() => {
                            set('rating', star);
                            setTouched(current => ({ ...current, rating: true }));
                          }} />
                        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z" /></svg>
                        <span className={styles.srOnly}>{star} {star === 1 ? 'star' : 'stars'}</span>
                      </label>
                    ))}
                    <span className={styles.ratingWord} aria-hidden="true">
                      {['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'][hover || form.rating]}
                    </span>
                  </div>
                  {errorFor('rating') && <p className={styles.fieldError} id="review-rating-error">{errorFor('rating')}</p>}
                </fieldset>

                <Field id="review-name" label="Name" error={errorFor('name')} hint={`${reviewLimits.name.min}–${reviewLimits.name.max} characters`}>
                  <input id="review-name" autoComplete="name" value={form.name} maxLength={reviewLimits.name.max + 20}
                    onChange={event => set('name', event.target.value)} onBlur={() => setTouched(current => ({ ...current, name: true }))}
                    aria-invalid={Boolean(errorFor('name'))} aria-describedby="review-name-note" />
                </Field>
                <Field id="review-role" label="Role or company" optional error={errorFor('role')} hint="Shown under your name">
                  <input id="review-role" autoComplete="organization-title" value={form.role} maxLength={reviewLimits.role.max + 20}
                    onChange={event => set('role', event.target.value)} onBlur={() => setTouched(current => ({ ...current, role: true }))}
                    aria-invalid={Boolean(errorFor('role'))} aria-describedby="review-role-note" />
                </Field>
                <Field id="review-title" label="Headline" error={errorFor('title')} hint="Sum it up in a few words">
                  <input id="review-title" value={form.title} maxLength={reviewLimits.title.max + 20}
                    onChange={event => set('title', event.target.value)} onBlur={() => setTouched(current => ({ ...current, title: true }))}
                    aria-invalid={Boolean(errorFor('title'))} aria-describedby="review-title-note" />
                </Field>
                <Field id="review-body" label="Review" error={errorFor('body')}
                  hint={`${bodyLength} / ${reviewLimits.body.max} · at least ${reviewLimits.body.min}`}>
                  <textarea id="review-body" rows={6} value={form.body} maxLength={reviewLimits.body.max + 200}
                    onChange={event => set('body', event.target.value)} onBlur={() => setTouched(current => ({ ...current, body: true }))}
                    aria-invalid={Boolean(errorFor('body'))} aria-describedby="review-body-note" />
                </Field>

                <div className={styles.honeypot} aria-hidden="true">
                  <label htmlFor="review-website">Website</label>
                  <input id="review-website" tabIndex={-1} autoComplete="off" value={form.website}
                    onChange={event => set('website', event.target.value)} />
                </div>

                <label className={styles.consent}>
                  <input id="review-consent" type="checkbox" checked={form.consent}
                    onChange={event => {
                      set('consent', event.target.checked);
                      setTouched(current => ({ ...current, consent: true }));
                    }}
                    aria-invalid={Boolean(errorFor('consent'))} />
                  <span>My name, role and review may be published on this site.</span>
                </label>
                {errorFor('consent') && <p className={styles.fieldError}>{errorFor('consent')}</p>}

                {submit.state === 'error' && <p className={styles.formError} role="alert">{submit.message}</p>}
                <button className={styles.buttonPrimary} type="submit" disabled={submit.state === 'sending' || (load.state === 'ready' && !connected)}>
                  {submit.state === 'sending' ? 'Sending…' : load.state === 'ready' && !connected ? 'Submissions open soon' : 'Submit for review'}
                </button>
                <p className={styles.moderationNote}>
                  <ShieldCheck size={15} aria-hidden="true" />
                  Reviews are checked by a person before they appear. Links, contact details and abusive language are held back.
                </p>
              </>
            )}
          </form>
        </aside>
      </div>
    </div>
  );
}

function Field({ id, label, optional, hint, error, children }: {
  id: string; label: string; optional?: boolean; hint?: string; error?: string; children: ReactNode;
}) {
  return (
    <div className={styles.field} data-invalid={Boolean(error)}>
      <label htmlFor={id}>{label}{optional && <span> · optional</span>}</label>
      {children}
      <p className={error ? styles.fieldError : styles.fieldHint} id={`${id}-note`}>{error ?? hint}</p>
    </div>
  );
}
