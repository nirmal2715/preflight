import { getReviewStore, isModerator, moderationEnabled, rateLimited, toPublic } from '@/lib/reviews';
import { moderationFlags, validateReview } from '@/app/(home)/reviews/review-rules';

export const dynamic = 'force-dynamic';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Published reviews. Moderators (Bearer token) can ask for ?status=pending|rejected|all. */
export async function GET(request: Request) {
  const store = getReviewStore();
  if (!store) return json({ connected: false, moderation: moderationEnabled(), reviews: [] });
  const status = new URL(request.url).searchParams.get('status');
  if (status && status !== 'approved') {
    if (!isModerator(request)) return json({ error: 'unauthorized' }, 401);
    const scope = status === 'pending' || status === 'rejected' ? status : 'all';
    return json({ connected: true, moderation: true, reviews: await store.list(scope) });
  }
  const reviews = (await store.list('approved')).map(toPublic);
  return json({ connected: true, moderation: moderationEnabled(), reviews });
}

/** A new review. It is stored as pending and published only after approval. */
export async function POST(request: Request) {
  const store = getReviewStore();
  if (!store) return json({ error: 'not_connected', message: 'Review submissions are not open yet.' }, 503);
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) {
    return json({ error: 'unsupported', message: 'Send the review as JSON.' }, 415);
  }
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return json({ error: 'invalid', message: 'The request body is not valid JSON.' }, 400);
  }
  if (!input || typeof input !== 'object') return json({ error: 'invalid', message: 'Send the review fields.' }, 400);
  const result = validateReview(input);
  if (!result.ok) return json({ error: 'invalid', errors: result.errors }, 422);
  // Bots fill the hidden field; answer as if accepted and keep nothing.
  if (result.spam) return json({ status: 'pending' }, 202);
  if (rateLimited(request)) return json({ error: 'rate_limited', message: 'Too many reviews from this address. Try again in a few minutes.' }, 429);
  await store.create(result.value, moderationFlags(result.value));
  return json({ status: 'pending' }, 202);
}

/** Approve or reject a review (?id=...). Requires the moderation token. */
export async function PATCH(request: Request) {
  if (!isModerator(request)) return json({ error: 'unauthorized' }, 401);
  const store = getReviewStore();
  if (!store) return json({ error: 'not_connected' }, 503);
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'invalid', message: 'Add the review id as ?id=.' }, 400);
  let body: { status?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid' }, 400);
  }
  if (body.status !== 'approved' && body.status !== 'rejected' && body.status !== 'pending') {
    return json({ error: 'invalid', message: 'status must be approved, rejected or pending.' }, 400);
  }
  const review = await store.setStatus(id, body.status);
  if (!review) return json({ error: 'not_found' }, 404);
  return json({ review });
}
