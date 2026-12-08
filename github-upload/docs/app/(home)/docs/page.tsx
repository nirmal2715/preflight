import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { siteConfig } from '../site.config';
import { DocsView } from './docs-view';

export const metadata: Metadata = {
  title: { absolute: 'Docs | Preflight' },
  description: 'Preflight documentation.',
  robots: { index: false },
};

// Once the GitBook link is set in site.config.ts, every /docs address forwards there.
export default function DocsPage() {
  if (siteConfig.gitbookUrl) redirect(siteConfig.gitbookUrl);
  return <DocsView />;
}
