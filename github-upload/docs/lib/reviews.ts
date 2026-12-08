import { randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { CleanReview } from '@/app/(home)/reviews/review-rules';

/**
 * Review storage. Reviews arrive as `pending` and appear on the site only after
 * someone approves them on /reviews/moderate.
 *
 * Storage is chosen with PREFLIGHT_REVIEWS_STORE:
 *   (unset)  — not connected. The form validates, and the API answers 503.
 *   "file"   — a JSON file (PREFLIGHT_REVIEWS_FILE, default .data/reviews.json).
 *              Good for local development and single-server hosts. Serverless
 *              hosts such as Vercel do not keep files between requests.
 * To use a database, add an adapter that implements ReviewStore and return it
 * from getReviewStore().
 *
 * Moderation needs PREFLIGHT_REVIEWS_ADMIN_TOKEN; without it, moderation is off.
 */

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export type StoredReview = CleanReview & {
  id: string;
  status: ReviewStatus;
  createdAt: string;
  moderatedAt: string | null;
  flags: string[];
};

export type PublicReview = Pick<StoredReview, 'id' | 'name' | 'role' | 'rating' | 'title' | 'body' | 'createdAt'>;

export interface ReviewStore {
  list(status?: ReviewStatus | 'all'): Promise<StoredReview[]>;
  create(review: CleanReview, flags: string[]): Promise<StoredReview>;
  setStatus(id: string, status: ReviewStatus): Promise<StoredReview | null>;
}

class FileReviewStore implements ReviewStore {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly file: string) {}

  private async read(): Promise<StoredReview[]> {
    try {
      const data = JSON.parse(await readFile(this.file, 'utf8'));
      return Array.isArray(data) ? data : [];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
  }

  private async write(reviews: StoredReview[]) {
    await mkdir(path.dirname(this.file), { recursive: true });
    const temporary = `${this.file}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(reviews, null, 2));
    await rename(temporary, this.file);
  }

  /** Serialises writes within this process so concurrent submissions don't overwrite each other. */
  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    const next = this.queue.then(work, work);
    this.queue = next.catch(() => undefined);
    return next;
  }

  async list(status: ReviewStatus | 'all' = 'approved') {
    const reviews = await this.read();
    const filtered = status === 'all' ? reviews : reviews.filter(review => review.status === status);
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  create(review: CleanReview, flags: string[]) {
    return this.exclusive(async () => {
      const reviews = await this.read();
      const stored: StoredReview = {
        ...review,
        id: randomUUID(),
        status: 'pending',
        createdAt: new Date().toISOString(),
        moderatedAt: null,
        flags,
      };
      reviews.push(stored);
      await this.write(reviews);
      return stored;
    });
  }

  setStatus(id: string, status: ReviewStatus) {
    return this.exclusive(async () => {
      const reviews = await this.read();
      const review = reviews.find(item => item.id === id);
      if (!review) return null;
      review.status = status;
      review.moderatedAt = new Date().toISOString();
      await this.write(reviews);
      return review;
    });
  }
}

let store: ReviewStore | null | undefined;

export function getReviewStore(): ReviewStore | null {
  if (store !== undefined) return store;
  const kind = process.env.PREFLIGHT_REVIEWS_STORE?.trim().toLowerCase();
  if (kind === 'file') {
    const file = process.env.PREFLIGHT_REVIEWS_FILE?.trim() || path.join(process.cwd(), '.data', 'reviews.json');
    store = new FileReviewStore(file);
  } else {
    store = null;
  }
  return store;
}

export function toPublic(review: StoredReview): PublicReview {
  const { id, name, role, rating, title, body, createdAt } = review;
  return { id, name, role, rating, title, body, createdAt };
}

/** True when the request carries the moderation token. */
export function isModerator(request: Request) {
  const expected = process.env.PREFLIGHT_REVIEWS_ADMIN_TOKEN?.trim();
  if (!expected) return false;
  const header = request.headers.get('authorization') ?? '';
  const given = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const moderationEnabled = () => Boolean(process.env.PREFLIGHT_REVIEWS_ADMIN_TOKEN?.trim());

/** Best-effort limit of 3 submissions per address per 10 minutes, per server instance. */
const recent = new Map<string, number[]>();

export function rateLimited(request: Request) {
  const address = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
    || request.headers.get('x-real-ip')
    || 'local';
  const now = Date.now();
  const window = 10 * 60 * 1000;
  const hits = (recent.get(address) ?? []).filter(time => now - time < window);
  if (hits.length >= 3) {
    recent.set(address, hits);
    return true;
  }
  hits.push(now);
  recent.set(address, hits);
  if (recent.size > 5000) recent.clear();
  return false;
}
