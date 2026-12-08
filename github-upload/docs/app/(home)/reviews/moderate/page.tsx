import type { Metadata } from 'next';
import { ModerateView } from './moderate-view';

export const metadata: Metadata = {
  title: { absolute: 'Moderate reviews | Preflight' },
  robots: { index: false, follow: false },
};

export default function ModeratePage() {
  return <ModerateView />;
}
