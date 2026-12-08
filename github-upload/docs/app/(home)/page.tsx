import type { Metadata } from 'next';
import { Landing } from './landing';

const description = 'Preflight compresses eligible logs, structured data, and tool output before they reach the model.';

export const metadata: Metadata = {
  title: { absolute: 'Preflight | Context compression for AI' },
  description,
  openGraph: { title: 'Preflight | Context compression for AI', description },
  twitter: { card: 'summary_large_image', title: 'Preflight | Context compression for AI', description },
};

export default function HomePage() {
  return (
    <Landing
      proof={{
        before: '20,031',
        after: '95',
        savings: '99.5%',
        sample: 'Sample data · 3,001 synthetic log lines passed as tool output.',
        details: 'Counted offline with the GPT-4o tokenizer.',
      }}
      dashboardUrl="http://127.0.0.1:8787/dashboard"
    />
  );
}
