/**
 * Site links and switches. Fill these in when the URLs are ready; every page
 * reads them from here, and anything left empty shows a "not published yet"
 * state instead of a broken link.
 */
export const siteConfig = {
  /** GitBook documentation, e.g. https://your-team.gitbook.io/preflight. Empty: Docs opens the built-in /docs. */
  gitbookUrl: '',
  /** Public GitHub repository, e.g. https://github.com/your-org/preflight. */
  githubUrl: 'https://github.com/harisssikram/PreFlight',
  /** Branch used for links into the repository (CONTRIBUTING, LICENSE). */
  githubBranch: 'main',
  /** Local proxy address used in commands and the dashboard link. */
  proxyUrl: 'http://127.0.0.1:8787',
  /** Package facts shown on the GitHub page. */
  packageName: 'preflight-context',
  version: '0.45.0',
};

export const docsHref = siteConfig.gitbookUrl || '/docs';
export const docsIsExternal = Boolean(siteConfig.gitbookUrl);

/** Turns https://github.com/owner/repo(.git)/ into { owner, repo }, or null. */
export function parseGithubUrl(url: string) {
  const match = url.trim().match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
  return match ? { owner: match[1], repo: match[2] } : null;
}

export const navigation = [
  { href: '/', label: 'Overview', match: (path: string) => path === '/' },
  { href: '/commands', label: 'Commands', match: (path: string) => path.startsWith('/commands') },
  { href: '/github', label: 'GitHub', match: (path: string) => path.startsWith('/github') },
  { href: '/reviews', label: 'Reviews', match: (path: string) => path.startsWith('/reviews') },
] as const;
