'use client';

import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useSite } from '../shell';
import { usePageMotion } from '../page-motion';
import styles from '../pages.module.css';

export function DocsView() {
  const root = useRef<HTMLDivElement>(null);
  const { enhanced } = useSite();
  usePageMotion(root, enhanced);

  return (
    <div className={styles.page} ref={root} data-tone="light">
      <header className={styles.hero}>
        <p className={styles.eyebrow} data-reveal>Docs</p>
        <h1 className={styles.title} data-lines>
          <span className={styles.line}><span data-line-inner>Docs are</span></span>{' '}
          <span className={styles.line}><span data-line-inner>on the <em>way.</em></span></span>
        </h1>
        <p className={styles.lead} data-reveal>
          The full documentation is moving to GitBook. Until it is live, the Commands page has every install, proxy and
          cURL command you need to get started.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '28px' }} data-reveal>
          <a className={styles.buttonPrimary} href="/commands">Open commands <ArrowUpRight size={16} aria-hidden="true" /></a>
          <a className={styles.buttonGhost} href="/github">GitHub</a>
        </div>
      </header>
    </div>
  );
}
