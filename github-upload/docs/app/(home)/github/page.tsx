import type { Metadata } from 'next';
import { parseGithubUrl, siteConfig } from '../site.config';
import { GithubView } from './github-view';
import { repoApiUrl, toRepoStats, type RepoStats } from './repo-stats';

const description = 'Preflight source on GitHub: the Python package, Rust core, local proxy, MCP server and TypeScript SDK.';

export const metadata: Metadata = {
  title: { absolute: 'GitHub | Preflight' },
  description,
  openGraph: { title: 'Preflight on GitHub', description },
};

// Refresh repository numbers at most once an hour.
export const revalidate = 3600;

async function repoStats(): Promise<RepoStats | null> {
  const repo = parseGithubUrl(siteConfig.githubUrl);
  if (!repo) return null;
  try {
    const token = process.env.GITHUB_TOKEN;
    const response = await fetch(repoApiUrl(repo.owner, repo.repo), {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'preflight-site',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return null;
    return toRepoStats(await response.json(), `${repo.owner}/${repo.repo}`);
  } catch {
    return null;
  }
}

export default async function GithubPage() {
  return <GithubView stats={await repoStats()} />;
}
