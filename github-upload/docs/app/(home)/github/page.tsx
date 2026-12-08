import type { Metadata } from 'next';
import { parseGithubUrl, siteConfig } from '../site.config';
import { GithubView, type RepoStats } from './github-view';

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
    const response = await fetch(`https://api.github.com/repos/${repo.owner}/${repo.repo}`, {
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return null;
    const data = await response.json();
    return {
      fullName: String(data.full_name ?? `${repo.owner}/${repo.repo}`),
      description: typeof data.description === 'string' ? data.description : null,
      stars: Number(data.stargazers_count ?? 0),
      forks: Number(data.forks_count ?? 0),
      issues: Number(data.open_issues_count ?? 0),
      pushedAt: typeof data.pushed_at === 'string' ? data.pushed_at : null,
      defaultBranch: typeof data.default_branch === 'string' ? data.default_branch : null,
      topics: Array.isArray(data.topics) ? data.topics.slice(0, 8).map(String) : [],
    };
  } catch {
    return null;
  }
}

export default async function GithubPage() {
  return <GithubView stats={await repoStats()} />;
}
