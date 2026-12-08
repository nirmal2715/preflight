'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { siteConfig } from '../site.config';
import { useSite } from '../shell';
import { CodeBlock } from '../ui';
import { usePageMotion } from '../page-motion';
import { commandSteps, wrapTargets, type Platform } from './commands';
import styles from '../pages.module.css';

const platformKey = 'preflight-command-platform';

export function CommandsView() {
  const root = useRef<HTMLDivElement>(null);
  const { enhanced, lenis } = useSite();
  const [platform, setPlatform] = useState<Platform>('unix');
  const [active, setActive] = useState('install');
  const [target, setTarget] = useState('cursor');
  const steps = useMemo(() => commandSteps(siteConfig.githubUrl), []);
  usePageMotion(root, enhanced);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(platformKey);
      if (saved === 'unix' || saved === 'windows') setPlatform(saved);
      else if (/Windows/i.test(navigator.userAgent)) setPlatform('windows');
    } catch {
      if (/Windows/i.test(navigator.userAgent)) setPlatform('windows');
    }
  }, []);

  function jump(id: string) {
    const element = document.getElementById(id);
    if (!element) return;
    const smooth = lenis();
    if (smooth) smooth.scrollTo(element, { offset: -96, duration: 1.2 });
    else element.scrollIntoView({ block: 'start' });
    history.replaceState(null, '', `#${id}`);
  }

  function choosePlatform(next: Platform) {
    setPlatform(next);
    try {
      localStorage.setItem(platformKey, next);
    } catch {
      // Keep it for this visit.
    }
  }

  // Highlight the step in view.
  useEffect(() => {
    const sections = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-step]') ?? []);
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.page} ref={root} data-tone="dark" data-theme="night">
      <header className={styles.hero}>
        <p className={styles.eyebrow} data-reveal>Commands</p>
        <h1 className={styles.title} data-lines>
          <span className={styles.line}><span data-line-inner>Load Preflight into</span></span>{' '}
          <span className={styles.line}><span data-line-inner>your <em>environment.</em></span></span>
        </h1>
        <p className={styles.lead} data-reveal>
          Every command here comes from the Preflight CLI and the local proxy&apos;s API. Install from a checkout, start the
          proxy on {siteConfig.proxyUrl.replace('http://', '')}, then connect your app, Claude Code or Codex.
        </p>
        <div className={styles.heroBar} data-reveal>
          <div className={styles.segmented} role="radiogroup" aria-label="Operating system">
            {(['unix', 'windows'] as const).map(option => (
              <button key={option} type="button" role="radio" aria-checked={platform === option}
                onClick={() => choosePlatform(option)}>
                {option === 'unix' ? 'macOS / Linux' : 'Windows PowerShell'}
              </button>
            ))}
          </div>
          <span className={styles.status}><i aria-hidden="true" />Proxy · {siteConfig.proxyUrl.replace('http://', '')}</span>
        </div>
      </header>

      <div className={styles.commandLayout}>
        <nav className={styles.stepNav} aria-label="Steps">
          <ol>
            {steps.map((step, index) => (
              <li key={step.id}>
                <a href={`#${step.id}`} aria-current={active === step.id ? 'step' : undefined}
                  onClick={event => {
                    event.preventDefault();
                    jump(step.id);
                  }}>
                  <span>{String(index + 1).padStart(2, '0')}</span>{step.title}
                </a>
              </li>
            ))}
            <li>
              <a href="#agents" aria-current={active === 'agents' ? 'step' : undefined}
                onClick={event => {
                  event.preventDefault();
                  jump('agents');
                }}>
                <span>{String(steps.length + 1).padStart(2, '0')}</span>Other agents
              </a>
            </li>
          </ol>
        </nav>

        <div className={styles.steps}>
          {!siteConfig.githubUrl && (
            <p className={styles.notice} data-reveal>
              Run these from a Preflight checkout. A clone command appears here once the public repository link is set.
            </p>
          )}
          {steps.map((step, index) => (
            <section key={step.id} id={step.id} className={styles.step} data-step aria-labelledby={`${step.id}-title`}>
              <div className={styles.stepHead} data-reveal>
                <span className={styles.stepIndex}>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h2 id={`${step.id}-title`}>{step.title}</h2>
                  <p>{step.summary}</p>
                </div>
              </div>
              <div className={styles.snippets}>
                {step.snippets.map(snippet => {
                  const code = typeof snippet.code === 'string' ? snippet.code : snippet.code[platform];
                  return (
                    <div key={snippet.label} data-reveal>
                      <CodeBlock code={code} label={snippet.label}
                        lang={snippet.lang === 'shell' ? (platform === 'windows' ? 'powershell' : 'bash') : snippet.lang}
                        footer={snippet.note} />
                    </div>
                  );
                })}
              </div>
              {step.docs && (
                <a className={styles.docLink} href={step.docs.href} data-reveal>
                  {step.docs.label} <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )}
            </section>
          ))}

          <section id="agents" className={styles.step} data-step aria-labelledby="agents-title">
            <div className={styles.stepHead} data-reveal>
              <span className={styles.stepIndex}>{String(steps.length + 1).padStart(2, '0')}</span>
              <div>
                <h2 id="agents-title">Other coding agents</h2>
                <p>Pick an agent to get its wrap command. Each one starts the local proxy, then launches the agent through it or writes or prints the settings that point the agent at it; unwrap reverses the wrapping.</p>
              </div>
            </div>
            <div className={styles.chipsRow} role="radiogroup" aria-label="Agent" data-reveal>
              {wrapTargets.map(name => (
                <button key={name} type="button" role="radio" aria-checked={target === name} onClick={() => setTarget(name)}>
                  {name}
                </button>
              ))}
            </div>
            <div className={styles.snippets} data-reveal>
              <CodeBlock code={target === 'openclaw' ? 'preflight wrap openclaw --plugin-path ./plugins/openclaw' : `preflight wrap ${target}`}
                label={`Wrap ${target}`} lang={platform === 'windows' ? 'powershell' : 'bash'} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
