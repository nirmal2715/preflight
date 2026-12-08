import './global.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/shared';

export const metadata: Metadata = {
  title: {
    default: 'Preflight — Context Optimization Layer for AI Agents',
    template: '%s | Preflight',
  },
  description:
    'Compress everything your AI agent reads — tool outputs, logs, files, RAG chunks. Same answers, fraction of the tokens. Library, proxy, MCP server. Local-first. Apache 2.0.',
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    siteName: 'Preflight',
    title: 'Preflight — Context Optimization Layer for AI Agents',
    description:
      'Compress tool outputs, logs, files, and RAG chunks before they reach the LLM. 60–95% fewer tokens, same answers.',
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Preflight — Context Optimization Layer for AI Agents',
    description:
      'Compress tool outputs, logs, files, and RAG chunks before they reach the LLM. 60–95% fewer tokens, same answers.',
  },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">{children}</body>
    </html>
  );
}
