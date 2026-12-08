/**
 * Review validation shared by the form and the API, so both apply the same rules.
 */

export const reviewLimits = {
  name: { min: 2, max: 60 },
  role: { min: 0, max: 80 },
  title: { min: 4, max: 80 },
  body: { min: 40, max: 1200 },
} as const;

export type ReviewField = 'name' | 'role' | 'rating' | 'title' | 'body' | 'consent';

export type ReviewInput = {
  name?: unknown;
  role?: unknown;
  rating?: unknown;
  title?: unknown;
  body?: unknown;
  consent?: unknown;
  /** Honeypot: people never fill it in. */
  website?: unknown;
};

export type CleanReview = {
  name: string;
  role: string;
  rating: number;
  title: string;
  body: string;
};

export type ValidationResult =
  | { ok: true; value: CleanReview; spam: boolean }
  | { ok: false; errors: Partial<Record<ReviewField, string>> };

/** Trims, collapses whitespace and drops control characters. Keeps line breaks in the body. */
export function tidy(value: unknown, multiline = false) {
  if (typeof value !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return multiline
    ? cleaned.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
    : cleaned.replace(/\s+/g, ' ').trim();
}

function length(label: string, value: string, { min, max }: { min: number; max: number }) {
  if (min > 0 && value.length === 0) return `Add your ${label}.`;
  if (value.length < min) return `Use at least ${min} characters.`;
  if (value.length > max) return `Keep it under ${max} characters.`;
  return null;
}

export function validateReview(input: ReviewInput): ValidationResult {
  const value: CleanReview = {
    name: tidy(input.name),
    role: tidy(input.role),
    rating: Number(input.rating),
    title: tidy(input.title),
    body: tidy(input.body, true),
  };
  const errors: Partial<Record<ReviewField, string>> = {};
  const name = length('name', value.name, reviewLimits.name);
  if (name) errors.name = name;
  const role = length('role', value.role, reviewLimits.role);
  if (role) errors.role = role;
  if (!Number.isInteger(value.rating) || value.rating < 1 || value.rating > 5) errors.rating = 'Choose a rating from 1 to 5.';
  const title = length('title', value.title, reviewLimits.title);
  if (title) errors.title = title;
  const body = length('review', value.body, reviewLimits.body);
  if (body) errors.body = body;
  if (input.consent !== true && input.consent !== 'true' && input.consent !== 'on') {
    errors.consent = 'Confirm that your name and review may be published.';
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  const spam = typeof input.website === 'string' && input.website.trim().length > 0;
  return { ok: true, value, spam };
}

/** Reasons a review is held for a closer look before anyone approves it. */
export function moderationFlags(review: CleanReview) {
  const text = `${review.name} ${review.role} ${review.title} ${review.body}`;
  const flags: string[] = [];
  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|io|ai|dev|xyz|ru|cn)\b)/i.test(text)) flags.push('Contains a link');
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text) || /\+?\d[\d\s().-]{8,}\d/.test(text)) flags.push('Contains contact details');
  const letters = review.body.replace(/[^a-z]/gi, '');
  if (letters.length > 20 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.6) flags.push('Mostly capitals');
  if (/(.)\1{6,}/.test(text)) flags.push('Repeated characters');
  if (/\b(fuck|shit|bitch|cunt|nigg|fag|retard)/i.test(text)) flags.push('Abusive language');
  return flags;
}
