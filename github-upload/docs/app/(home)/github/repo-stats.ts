export type RepoStats = {
  fullName: string;
  description: string | null;
  stars: number;
  forks: number;
  issues: number;
  pushedAt: string | null;
  defaultBranch: string | null;
  topics: string[];
};

export const repoApiUrl = (owner: string, repo: string) => `https://api.github.com/repos/${owner}/${repo}`;

/** Maps a GitHub /repos/{owner}/{repo} response to the numbers the GitHub page shows. */
export function toRepoStats(data: Record<string, unknown>, fallbackName: string): RepoStats {
  return {
    fullName: String(data.full_name ?? fallbackName),
    description: typeof data.description === 'string' ? data.description : null,
    stars: Number(data.stargazers_count ?? 0),
    forks: Number(data.forks_count ?? 0),
    issues: Number(data.open_issues_count ?? 0),
    pushedAt: typeof data.pushed_at === 'string' ? data.pushed_at : null,
    defaultBranch: typeof data.default_branch === 'string' ? data.default_branch : null,
    topics: Array.isArray(data.topics) ? data.topics.slice(0, 8).map(String) : [],
  };
}

/**
 * Last numbers read from github.com/harisssikram/PreFlight on 8 Dec 2026. Shown only when
 * GitHub's API can't be reached (for example when it rate-limits), so the cards never sit empty.
 */
const lastKnown: RepoStats = {
  fullName: 'harisssikram/PreFlight',
  description: null,
  stars: 2,
  forks: 1,
  issues: 0,
  pushedAt: '2026-12-08T11:02:49Z',
  defaultBranch: 'main',
  topics: [],
};

export function lastKnownStats(owner: string, repo: string): RepoStats | null {
  return lastKnown.fullName.toLowerCase() === `${owner}/${repo}`.toLowerCase() ? lastKnown : null;
}
