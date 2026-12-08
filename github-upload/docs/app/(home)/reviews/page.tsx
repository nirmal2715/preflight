import type { Metadata } from 'next';
import { ReviewsView } from './reviews-view';

const description = 'Read reviews from developers running Preflight, and share your own. Every review is checked before it is published.';

export const metadata: Metadata = {
  title: { absolute: 'Reviews | Preflight' },
  description,
  openGraph: { title: 'Preflight reviews', description },
};

export default function ReviewsPage() {
  return <ReviewsView />;
}
