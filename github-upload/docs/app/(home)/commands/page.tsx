import type { Metadata } from 'next';
import { CommandsView } from './commands-view';

const description = 'Install Preflight, start the local proxy and connect Claude Code, Codex, MCP hosts and Python apps. Every command is ready to copy.';

export const metadata: Metadata = {
  title: { absolute: 'Commands | Preflight' },
  description,
  openGraph: { title: 'Preflight commands', description },
};

export default function CommandsPage() {
  return <CommandsView />;
}
