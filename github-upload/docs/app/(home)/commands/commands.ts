import { siteConfig } from '../site.config';

/**
 * Every command here comes from the Preflight GitBook (Quickstart, Installation,
 * Proxy Server, MCP Tools), the repository README and the CLI's own help. Keep
 * them in step with those when they change.
 */

export type Platform = 'unix' | 'windows';

export type Snippet = {
  label: string;
  lang: string;
  /** One command for every platform, or one per platform. */
  code: string | Record<Platform, string>;
  note?: string;
};

export type Step = {
  id: string;
  title: string;
  summary: string;
  snippets: Snippet[];
  docs?: { label: string; href: string };
};

const proxy = siteConfig.proxyUrl;

const compressBody = JSON.stringify({
  model: 'gpt-4o',
  messages: [
    { role: 'user', content: 'What failed?' },
    { role: 'assistant', content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'logs', arguments: '{}' } }] },
    { role: 'tool', tool_call_id: 'c1', content: 'INFO step 1 ok\nINFO step 2 ok\nINFO step 3 ok\nFATAL disk full' },
  ],
});

export function commandSteps(repositoryUrl: string): Step[] {
  const clone: Snippet[] = repositoryUrl
    ? [{ label: 'Clone the repository', lang: 'bash', code: `git clone ${repositoryUrl} preflight\ncd preflight` }]
    : [];
  return [
    {
      id: 'install',
      title: 'Install from a checkout',
      summary: 'Preflight installs from the project root with Python 3.11+. The full install compiles the Rust core, so keep a Rust toolchain on your path — or use the prebuilt wheel on Linux x86-64.',
      snippets: [
        ...clone,
        {
          label: 'Create a virtual environment',
          lang: 'shell',
          code: {
            unix: 'python3 -m venv .venv\nsource .venv/bin/activate',
            windows: 'python -m venv .venv\n.venv\\Scripts\\Activate.ps1',
          },
        },
        { label: 'Install the CLI, proxy and MCP server', lang: 'shell', code: 'python -m pip install ".[proxy,mcp]"' },
        {
          label: 'Or: prebuilt wheel (Linux x86-64)',
          lang: 'bash',
          code: 'python -m pip install "./dist/preflight_context-0.45.0-cp310-abi3-linux_x86_64.whl[proxy,mcp]"',
        },
        { label: 'Or: an isolated tool install with uv', lang: 'shell', code: 'uv tool install --python 3.13 ".[all]"' },
        { label: 'Check the install', lang: 'shell', code: 'preflight --version' },
      ],
      docs: { label: 'Installation guide', href: '/docs/installation' },
    },
    {
      id: 'proxy',
      title: 'Start the local proxy',
      summary: `The proxy compresses requests on their way to the provider. It listens on ${proxy} and serves a live dashboard at /dashboard.`,
      snippets: [
        { label: 'Run the proxy', lang: 'shell', code: 'preflight proxy --host 127.0.0.1 --port 8787' },
        {
          label: 'Check that it is ready',
          lang: 'shell',
          code: { unix: `curl ${proxy}/readyz`, windows: `curl.exe ${proxy}/readyz` },
        },
      ],
      docs: { label: 'Proxy reference', href: '/docs/proxy' },
    },
    {
      id: 'curl',
      title: 'Call the API with cURL',
      summary: 'With the proxy running, these requests work as written. /v1/compress returns compressed messages without calling any provider and only answers callers on this machine.',
      snippets: [
        {
          label: 'Health and savings',
          lang: 'shell',
          code: {
            unix: `curl ${proxy}/health\ncurl ${proxy}/stats\ncurl ${proxy}/metrics`,
            windows: `curl.exe ${proxy}/health\ncurl.exe ${proxy}/stats\ncurl.exe ${proxy}/metrics`,
          },
        },
        {
          label: 'Compress messages only (no provider call)',
          lang: 'shell',
          code: {
            unix: `curl -s ${proxy}/v1/compress \\\n  -H "Content-Type: application/json" \\\n  -d '${compressBody}'`,
            windows: `'${compressBody}' |\n  curl.exe -s ${proxy}/v1/compress -H "Content-Type: application/json" --data-binary '@-'`,
          },
          note: 'The response carries the compressed messages and token counts.',
        },
        {
          label: 'OpenAI chat completions through the proxy',
          lang: 'shell',
          code: {
            unix: `curl ${proxy}/v1/chat/completions \\\n  -H "Authorization: Bearer $OPENAI_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"model":"gpt-4o","messages":[{"role":"user","content":"Hello"}]}'`,
            windows: `'{"model":"gpt-4o","messages":[{"role":"user","content":"Hello"}]}' |\n  curl.exe ${proxy}/v1/chat/completions -H "Authorization: Bearer $env:OPENAI_API_KEY" -H "Content-Type: application/json" --data-binary '@-'`,
          },
        },
        {
          label: 'Anthropic messages through the proxy',
          lang: 'shell',
          code: {
            unix: `curl ${proxy}/v1/messages \\\n  -H "x-api-key: $ANTHROPIC_API_KEY" \\\n  -H "anthropic-version: 2023-06-01" \\\n  -H "Content-Type: application/json" \\\n  -d '{"model":"claude-sonnet-4-6","max_tokens":256,"messages":[{"role":"user","content":"Hello"}]}'`,
            windows: `'{"model":"claude-sonnet-4-6","max_tokens":256,"messages":[{"role":"user","content":"Hello"}]}' |\n  curl.exe ${proxy}/v1/messages -H "x-api-key: $env:ANTHROPIC_API_KEY" -H "anthropic-version: 2023-06-01" -H "Content-Type: application/json" --data-binary '@-'`,
          },
        },
      ],
      docs: { label: 'API endpoints', href: '/docs/proxy#api-endpoints' },
    },
    {
      id: 'claude',
      title: 'Claude Code',
      summary: 'Wrap Claude Code in one command, or point it at the proxy yourself. The MCP server adds compress, retrieve and stats tools inside Claude Code.',
      snippets: [
        { label: 'Start the proxy and launch Claude Code', lang: 'shell', code: 'preflight wrap claude' },
        {
          label: 'Or route an existing session through the proxy',
          lang: 'shell',
          code: {
            unix: `ANTHROPIC_BASE_URL=${proxy} claude`,
            windows: `$env:ANTHROPIC_BASE_URL = "${proxy}"; claude`,
          },
        },
        { label: 'Register the MCP tools with Claude Code', lang: 'shell', code: 'preflight mcp install\npreflight mcp status' },
        { label: 'Undo the wrapping', lang: 'shell', code: 'preflight unwrap claude' },
      ],
      docs: { label: 'MCP server', href: '/docs/mcp' },
    },
    {
      id: 'codex',
      title: 'Codex',
      summary: 'Codex speaks the OpenAI Responses API, which the proxy serves at /v1. Codex and other MCP clients may not inherit your shell PATH, so give them the absolute path to preflight.',
      snippets: [
        { label: 'Start the proxy and launch Codex', lang: 'shell', code: 'preflight wrap codex\npreflight wrap codex -- "fix the bug"' },
        {
          label: "Or write the proxy routing to Codex's own config",
          lang: 'shell',
          code: "preflight init codex     # this project's .codex/config.toml (trusted projects)\npreflight init -g codex  # ~/.codex/config.toml, for every project",
        },
        {
          label: 'Find the absolute path to preflight',
          lang: 'shell',
          code: { unix: 'command -v preflight', windows: '(Get-Command preflight).Source' },
        },
        {
          label: 'MCP server in ~/.codex/config.toml',
          lang: 'toml',
          code: '[mcp_servers.preflight]\n# Use the path printed by the previous command\ncommand = "/Users/you/.local/bin/preflight"\nargs = ["mcp", "serve"]',
        },
        { label: 'Undo the wrapping', lang: 'shell', code: 'preflight unwrap codex' },
      ],
      docs: { label: 'Codex notes', href: '/docs/codex-recovery' },
    },
    {
      id: 'mcp',
      title: 'Any MCP host',
      summary: 'Hosts that start a local stdio server can run preflight mcp serve. Pass the proxy URL so retrieval and stats come from the proxy you started.',
      snippets: [
        {
          label: 'MCP host configuration',
          lang: 'json',
          code: JSON.stringify({
            mcpServers: {
              preflight: { type: 'stdio', command: 'preflight', args: ['mcp', 'serve', '--proxy-url', proxy] },
            },
          }, null, 2),
        },
        { label: 'Or serve MCP over Streamable HTTP', lang: 'shell', code: 'preflight mcp serve --transport http --host 127.0.0.1 --port 8788 --path /mcp' },
      ],
      docs: { label: 'MCP host configuration', href: '/docs/mcp#mcp-host-configuration' },
    },
    {
      id: 'python',
      title: 'Python apps',
      summary: 'Compress messages in-process before your app calls the model. The base compressor needs no provider key; tool and assistant messages are compressed by default.',
      snippets: [
        {
          label: 'Compress before the call',
          lang: 'python',
          code: 'from preflight import compress\n\nresult = compress(messages, model="gpt-4o")  # OpenAI or Anthropic message dicts\nclient.chat.completions.create(model="gpt-4o", messages=result.messages)',
        },
      ],
      docs: { label: 'Python quickstart', href: '/docs/quickstart' },
    },
  ];
}

/**
 * Agents `preflight wrap` supports, from the README's agent table and the
 * GitBook. `copilot` is the Copilot CLI; `vscode` is Copilot inside VS Code.
 */
export const wrapTargets = [
  'claude', 'codex', 'cursor', 'copilot', 'aider', 'opencode', 'cline', 'continue',
  'goose', 'openhands', 'openclaw', 'grok', 'vibe', 'omp', 'droid', 'zcode',
  'kimi', 'grok-build', 'vscode', 'vscode-claude', 'antigravity',
];
