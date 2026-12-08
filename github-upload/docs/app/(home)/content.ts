export type Proof = {
  before: string;
  after: string;
  savings: string;
  sample: string;
  details: string;
};

export const motionPreferenceKey = 'preflight-scroll-motion';

export const navigation = [
  { href: '#how-it-works', label: 'How it works', section: 'how-it-works' },
  { href: '#compression-details', label: 'Request lab', section: 'compression-details' },
  { href: '#capabilities', label: 'Rules', section: 'capabilities' },
  { href: '#integrations', label: 'Integrations', section: 'integrations' },
] as const;


export const rules = [
  {
    type: 'log',
    title: 'Logs & traces',
    description: 'Condense repetitive lines and keep the errors and warnings that explain a failure.',
    label: 'Log compression',
    tag: 'LogCompressor',
    note: 'Repeats folded · errors kept',
    href: '/docs/text-and-logs#logcompressor',
  },
  {
    type: 'array',
    title: 'JSON arrays',
    description: 'Compact structured tool results. When rows need trimming, prioritize errors and outliers.',
    label: 'SmartCrusher',
    tag: 'SmartCrusher',
    note: 'Rows trimmed · outliers kept',
    href: '/docs/smart-crusher#how-it-works',
  },
  {
    type: 'cache',
    title: 'Conversation history',
    description: 'Freeze earlier turns in proxy cache mode so the provider can reuse the same prompt prefix.',
    label: 'Cache alignment',
    tag: 'Cache alignment',
    note: 'Prefix frozen · tail grows',
    href: '/docs/proxy#savings-profiles',
  },
] as const;

export type RuleType = (typeof rules)[number]['type'];

export const routes = [
  {
    name: 'Python app',
    description: 'Compress messages before your application calls the model.',
    command: 'result = compress(messages, model="gpt-4o")',
    label: 'Python quickstart',
    href: '/docs/quickstart#2-compress-messages',
  },
  {
    name: 'Local proxy',
    description: 'Route requests from your existing client through Preflight.',
    command: 'preflight proxy --host 127.0.0.1 --port 8787',
    label: 'Proxy setup',
    href: '/docs/proxy',
  },
  {
    name: 'Coding agent',
    description: 'Run Claude Code through the proxy with one command.',
    command: 'preflight wrap claude',
    label: 'Agent wrapping',
    href: '/docs/proxy#agent-wrapping',
  },
] as const;

export const marqueeWords = [
  'Logs & traces',
  'JSON arrays',
  'Conversation history',
  'Python app',
  'Local proxy',
  'Coding agent',
  'Local dashboard',
  'Errors kept',
];

/** Lines 2986–2999 of the sample build log, followed by the failure. */
export const inputLog = [
  ...Array.from({ length: 14 }, (_, index) => `INFO step ${2986 + index} ok`),
  'FATAL disk full',
];

/** What the compressor keeps from the same log. */
export const keptLines = new Set(['INFO step 2997 ok', 'INFO step 2998 ok', 'INFO step 2999 ok', 'FATAL disk full']);
export const omissionMarker = '[2997 lines omitted: 2997 INFO]';

export const installCommand =
  'python -m pip install "./dist/preflight_context-0.45.0-cp310-abi3-linux_x86_64.whl[proxy]"';

export const formatCount = (value: number) => Math.round(value).toLocaleString('en-US');
export const parseCount = (value: string) => Number(value.replaceAll(',', ''));
