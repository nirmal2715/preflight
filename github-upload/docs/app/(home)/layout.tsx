import { SiteShell } from './shell';

export default function Layout({ children }: LayoutProps<'/'>) {
  return <SiteShell>{children}</SiteShell>;
}
