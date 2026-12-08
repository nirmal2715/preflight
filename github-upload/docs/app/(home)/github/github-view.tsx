'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowUpRight, BookOpen, CircleDot, GitBranch, GitFork, History, Scale, Star, Tag } from 'lucide-react';
import { parseGithubUrl, siteConfig } from '../site.config';
import { lastKnownStats, repoApiUrl, toRepoStats, type RepoStats } from './repo-stats';
import { useSite } from '../shell';
import { CodeBlock, useCopy } from '../ui';
import { usePageMotion } from '../page-motion';
import styles from '../pages.module.css';

export type { RepoStats };

const tree = [
  { path: 'preflight/', text: 'Python package: compressors, CLI, proxy, MCP server and dashboard.' },
  { path: 'crates/', text: 'Rust core compiled into the Python extension.' },
  { path: 'sdk/typescript/', text: 'TypeScript SDK that sends messages to the proxy for compression.' },
  { path: 'plugins/', text: 'Agent plugins, including OpenCode and OpenClaw.' },
  { path: 'docs/', text: 'This site and the documentation it serves.' },
  { path: 'scripts/', text: 'Installers, release checks and developer tooling.' },
  { path: 'tests/ · e2e/', text: 'Unit, integration and end-to-end suites.' },
];

const facts = [
  { icon: Tag, label: 'Package', value: `${siteConfig.packageName} ${siteConfig.version}` },
  { icon: Scale, label: 'License', value: 'Apache 2.0' },
  { icon: GitFork, label: 'Upstream', value: 'Modified fork of Headroom', href: 'https://github.com/headroomlabs-ai/headroom' },
  { icon: BookOpen, label: 'Interfaces', value: 'Library · Proxy · MCP server · Agent wrap' },
];

const number = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : String(value));

function since(iso: string | null) {
  if (!iso) return '—';
  const days = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 86400000));
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function GithubView({ stats: serverStats }: { stats: RepoStats | null }) {
  const root = useRef<HTMLDivElement>(null);
  const { enhanced } = useSite();
  usePageMotion(root, enhanced);
  const url = siteConfig.githubUrl.replace(/\/$/, '');
  const repo = parseGithubUrl(url);
  const [browserStats, setBrowserStats] = useState<RepoStats | null>(null);
  const owner = repo?.owner;
  const name = repo?.repo;

  // If the server couldn't reach GitHub, ask from the visitor's browser instead.
  useEffect(() => {
    if (serverStats || !owner || !name) return;
    let cancelled = false;
    fetch(repoApiUrl(owner, name), { headers: { Accept: 'application/vnd.github+json' } })
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (!cancelled && data) setBrowserStats(toRepoStats(data, `${owner}/${name}`));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [serverStats, owner, name]);

  const stats = serverStats ?? browserStats ?? (repo ? lastKnownStats(repo.owner, repo.repo) : null);
  const branch = stats?.defaultBranch ?? siteConfig.githubBranch;
  const clone = url ? `git clone ${url}.git preflight` : '';
  const { status, copy } = useCopy();
  const links = url ? [
    { label: 'Issues', href: `${url}/issues`, icon: CircleDot },
    { label: 'Releases', href: `${url}/releases`, icon: Tag },
    { label: 'Contributing', href: `${url}/blob/${branch}/docs/CONTRIBUTING.md`, icon: GitBranch },
    { label: 'License', href: `${url}/blob/${branch}/LICENSE`, icon: Scale },
  ] : [];

  return (
    <div className={styles.page} ref={root} data-tone="light">
      <header className={`${styles.hero} ${styles.heroSplit}`}>
        <div>
          <p className={styles.eyebrow} data-reveal>GitHub</p>
          <h1 className={styles.title} data-lines>
            <span className={styles.line}><span data-line-inner>The source,</span></span>{' '}
            <span className={styles.line}><span data-line-inner>in the <em>open.</em></span></span>
          </h1>
          <p className={styles.lead} data-reveal>
            Preflight is a modified Apache 2.0 fork of Headroom: a Python package with a Rust core, a local proxy,
            an MCP server and a TypeScript SDK.
          </p>
        </div>

        <article className={styles.repoCard} data-reveal aria-label="Repository">
          <div className={styles.repoTop}>
            <span className={styles.repoIcon} aria-hidden="true"><GitBranch size={22} /></span>
            <div>
              <p className={styles.repoOwner}>{repo ? repo.owner : 'Public repository'}</p>
              <h2 className={styles.repoName}>{repo ? repo.repo : 'preflight'}</h2>
            </div>
            <span className={styles.badge} data-state={url ? 'live' : 'soon'}>{url ? 'Public' : 'Link coming soon'}</span>
          </div>
          <p className={styles.repoText}>
            {stats?.description ?? 'Context compression for AI apps and coding agents. Compresses logs, JSON and tool output before they reach the model.'}
          </p>
          <dl className={styles.repoStats}>
            <div><dt><Star size={14} aria-hidden="true" />Stars</dt><dd>{stats ? number(stats.stars) : '—'}</dd></div>
            <div><dt><GitFork size={14} aria-hidden="true" />Forks</dt><dd>{stats ? number(stats.forks) : '—'}</dd></div>
            <div><dt><CircleDot size={14} aria-hidden="true" />Open issues</dt><dd>{stats ? number(stats.issues) : '—'}</dd></div>
            <div><dt><History size={14} aria-hidden="true" />Last push</dt><dd>{stats ? since(stats.pushedAt) : '—'}</dd></div>
          </dl>
          {stats && stats.topics.length > 0 && (
            <ul className={styles.topics}>{stats.topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
          )}
          {!url && <p className={styles.repoNote}>Live numbers and the clone command appear once the repository link is set.</p>}
          <div className={styles.repoActions}>
            {url ? (
              <a className={styles.buttonPrimary} href={url} target="_blank" rel="noreferrer">
                Visit repository <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ) : (
              <span className={styles.buttonPrimary} aria-disabled="true">Visit repository <ArrowUpRight size={16} aria-hidden="true" /></span>
            )}
            <button type="button" className={styles.buttonGhost} disabled={!url} onClick={() => copy(clone)}>
              {status === 'copied' ? 'Clone command copied' : 'Copy clone command'}
            </button>
          </div>
        </article>
      </header>

      <section className={styles.block} aria-labelledby="inside-title">
        <div className={styles.blockHead} data-reveal>
          <p className={styles.eyebrow}>Repository map</p>
          <h2 id="inside-title">What&apos;s inside</h2>
        </div>
        <ol className={styles.tree}>
          {tree.map((item, index) => (
            <li key={item.path} data-reveal style={{ '--i': index } as CSSProperties}>
              <span className={styles.treeRail} aria-hidden="true"><i /></span>
              <code>{item.path}</code>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.block} aria-labelledby="facts-title">
        <div className={styles.blockHead} data-reveal>
          <p className={styles.eyebrow}>Project</p>
          <h2 id="facts-title">At a glance</h2>
        </div>
        <ul className={styles.facts}>
          {facts.map(({ icon: Icon, label, value, href }) => (
            <li key={label} data-reveal data-tilt>
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
              {href ? <a href={href} target="_blank" rel="noreferrer">{value} <ArrowUpRight size={14} aria-hidden="true" /></a> : <strong>{value}</strong>}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="contribute-title">
        <div className={styles.blockHead} data-reveal>
          <p className={styles.eyebrow}>Contribute</p>
          <h2 id="contribute-title">Run the tests locally</h2>
          <p>From a Preflight checkout. Devcontainers live in .devcontainer/, including a memory stack with Qdrant and Neo4j.</p>
        </div>
        <div className={styles.snippetsWide}>
          {clone && <div data-reveal><CodeBlock code={`${clone}\ncd preflight`} label="Clone" /></div>}
          <div data-reveal><CodeBlock code="uv sync --extra dev && uv run pytest" label="Install dev dependencies and run the suite" /></div>
        </div>
        {links.length > 0 && (
          <ul className={styles.linkRow} data-reveal>
            {links.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noreferrer"><Icon size={16} aria-hidden="true" />{label}<ArrowUpRight size={14} aria-hidden="true" /></a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
