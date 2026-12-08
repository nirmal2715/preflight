'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import styles from './pages.module.css';

/** Copies text and reports the result to screen readers. */
export function useCopy() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus('idle'), 2200);
  }
  return { status, copy };
}

type CodeProps = {
  code: string;
  label: string;
  lang?: string;
  /** Lines starting with these characters are shown dimmed as comments. */
  tone?: 'dark' | 'light';
  footer?: ReactNode;
};

export function CodeBlock({ code, label, lang = 'bash', tone = 'dark', footer }: CodeProps) {
  const { status, copy } = useCopy();
  const Icon = status === 'copied' ? Check : Copy;
  const lines = code.split('\n');
  return (
    <figure className={styles.code} data-tone={tone} data-copied={status === 'copied'}>
      <figcaption className={styles.codeBar}>
        <span className={styles.codeLabel}><i aria-hidden="true" />{label}</span>
        <span className={styles.codeLang}>{lang}</span>
        <button type="button" className={styles.copyButton} onClick={() => copy(code)} aria-label={`Copy: ${label}`}>
          <Icon size={15} aria-hidden="true" />
          <span>{status === 'copied' ? 'Copied' : status === 'failed' ? 'Select to copy' : 'Copy'}</span>
        </button>
      </figcaption>
      <pre className={styles.codeBody}><code>
        {lines.map((line, index) => {
          const comment = /^\s*(#|\/\/)/.test(line) && lang !== 'json';
          return (
            <span key={index} className={comment ? styles.codeComment : undefined}>
              {line}{index < lines.length - 1 && '\n'}
            </span>
          );
        })}
      </code></pre>
      {footer && <div className={styles.codeFoot}>{footer}</div>}
      <span className={styles.srOnly} role="status">
        {status === 'copied' && 'Copied to clipboard'}
        {status === 'failed' && 'Copy failed. Select the text to copy it manually.'}
      </span>
    </figure>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className={styles.stars} aria-label={`${value} out of 5`} role="img" style={{ fontSize: size }}>
      {[1, 2, 3, 4, 5].map(star => (
        <svg key={star} viewBox="0 0 20 20" aria-hidden="true" data-on={star <= Math.round(value)}>
          <path d="M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z" />
        </svg>
      ))}
    </span>
  );
}
