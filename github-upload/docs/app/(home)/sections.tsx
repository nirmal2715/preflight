'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowDownToLine, ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { BrandMark, Departure, IntegrationGraph, RuleArt } from './art';
import {
  formatCount, inputLog, installCommand, keptLines, marqueeWords, omissionMarker, parseCount, routes, rules, type Proof,
} from './content';
import styles from './landing.module.css';

/* ------------------------------------------------------------------------ */
/* Shared pieces                                                            */
/* ------------------------------------------------------------------------ */

export function Lines({ lines }: { lines: ReactNode[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <span key={index} className={styles.line}>
          <span className={styles.lineInner} data-line-inner>{line}</span>
          {index < lines.length - 1 && ' '}
        </span>
      ))}
    </>
  );
}

export function SectionHead({ index, label, aside }: { index: string; label: string; aside?: string }) {
  return (
    <div className={styles.sectionHead} data-rule>
      <span className={styles.sectionIndex}><b>{index}</b> / {label}</span>
      {aside && <span className={styles.sectionAside}>{aside}</span>}
      <span className={styles.ruleLine} aria-hidden="true"><i className={styles.ruleSpark} /></span>
    </div>
  );
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus('idle'), 2400);
  }
  const Icon = status === 'copied' ? Check : Copy;
  return (
    <>
      <button className={styles.copy} type="button" aria-label={label} onClick={copy} data-status={status}>
        <Icon size={16} aria-hidden="true" />
      </button>
      <span className={styles.srOnly} role="status">
        {status === 'copied' && 'Copied to clipboard'}
        {status === 'failed' && 'Select the text to copy it manually.'}
      </span>
    </>
  );
}

/* ------------------------------------------------------------------------ */
/* 03 · Request lab                                                         */
/* ------------------------------------------------------------------------ */

export function RequestLab({ proof, enhanced }: { proof: Proof; enhanced: boolean }) {
  const [mode, setMode] = useState<'input' | 'compressed'>('input');
  const [tokens, setTokens] = useState(parseCount(proof.before));
  const shown = useRef(parseCount(proof.before));
  const touched = useRef(false);
  const card = useRef<HTMLFieldSetElement>(null);
  const before = parseCount(proof.before);
  const after = parseCount(proof.after);

  // Count the tokens toward the selected view.
  useEffect(() => {
    const goal = mode === 'input' ? before : after;
    if (!enhanced) {
      shown.current = goal;
      setTokens(goal);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const from = shown.current;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      const eased = 1 - (1 - t) ** 4;
      shown.current = from + (goal - from) * eased;
      setTokens(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [mode, enhanced, before, after]);

  // Run the compression once when the card comes into view.
  useEffect(() => {
    if (!enhanced || !card.current) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      timer = window.setTimeout(() => {
        if (!touched.current) setMode('compressed');
      }, 1100);
    }, { threshold: 0.6 });
    observer.observe(card.current);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [enhanced]);

  function choose(next: 'input' | 'compressed') {
    touched.current = true;
    setMode(next);
  }

  const share = (after / before) * 100;

  return (
    <section className={styles.lab} id="compression-details" data-world="lab" data-tone="light" aria-labelledby="lab-title">
      <SectionHead index="03" label="Request lab" aside="Sample · 3,001 log lines" />
      <div className={styles.labGrid}>
        <div className={styles.labCopy}>
          <h2 id="lab-title" className={styles.display} data-lines><Lines lines={['The fatal line', 'survives.']} /></h2>
          <p className={styles.lead} data-reveal>{proof.sample}</p>
          <dl className={styles.counts} data-reveal>
            <div>
              <dt>Input tokens</dt>
              <dd>{proof.before}</dd>
              <span className={styles.meter} aria-hidden="true"><i data-meter style={{ width: '100%' }} /></span>
            </div>
            <div>
              <dt>Output tokens</dt>
              <dd>{proof.after}</dd>
              <span className={styles.meter} aria-hidden="true"><i data-meter style={{ width: `${share}%` }} /></span>
            </div>
          </dl>
          <p className={styles.savings} data-reveal><strong>{proof.savings}</strong> fewer tokens in this request</p>
          <div className={styles.method} data-reveal>
            <p>{proof.details}</p>
            <a href="/preflight-campaign/compression-sample.py" download>
              Reproduce the run <ArrowDownToLine aria-hidden="true" size={15} />
            </a>
          </div>
        </div>

        <div className={styles.terminalWrap}>
          <div className={styles.terminalOrbit} aria-hidden="true" data-parallax="-0.18" />
          <div className={styles.terminalOrb} aria-hidden="true" data-parallax="0.32" />
          <fieldset ref={card} className={styles.terminal} data-mode={mode} data-lab-card>
            <legend className={styles.srOnly}>Inspect excerpts from the sample request</legend>
            <div className={styles.terminalBar}>
              <span className={styles.terminalTitle}><i aria-hidden="true" />build.log · tool output</span>
              <div className={styles.toggle}>
                <label>
                  <input type="radio" name="sample-log" value="input" checked={mode === 'input'} onChange={() => choose('input')} />
                  Input
                </label>
                <label>
                  <input type="radio" name="sample-log" value="compressed" checked={mode === 'compressed'} onChange={() => choose('compressed')} />
                  Compressed
                </label>
                <span className={styles.toggleThumb} aria-hidden="true" />
              </div>
            </div>
            <p className={styles.terminalCaption}>
              {mode === 'input' ? 'Final lines of the original log' : 'Retained lines and the omission marker'}
            </p>
            <pre className={styles.log}><code>
              {inputLog.map((line, index) => {
                const keep = keptLines.has(line);
                return (
                  <span key={line} className={styles.logLine} data-keep={keep} data-fatal={line.startsWith('FATAL')}
                    aria-hidden={!keep && mode === 'compressed' ? true : undefined}
                    style={{ '--i': index } as CSSProperties}>
                    <span><span className={styles.lineNo} aria-hidden="true">{2987 + index}</span>{line}</span>
                  </span>
                );
              })}
              <span className={styles.logLine} data-marker aria-hidden={mode === 'input' ? true : undefined}
                style={{ '--i': inputLog.length } as CSSProperties}>
                <span><span className={styles.lineNo} aria-hidden="true">···</span>{omissionMarker}</span>
              </span>
            </code></pre>
            <div className={styles.terminalFoot}>
              <span>{mode === 'input' ? '3,001 lines in the tool result' : 'Repeats folded into one marker'}</span>
              <span className={styles.tokenTally}><b>{formatCount(tokens)}</b> tokens</span>
            </div>
          </fieldset>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* 04 · Compression rules                                                   */
/* ------------------------------------------------------------------------ */

export function Rules() {
  return (
    <section className={styles.rules} id="capabilities" data-world="rules" data-tone="light" aria-labelledby="rules-title">
      <SectionHead index="04" label="Compression rules" aside="What Preflight keeps" />
      <div className={styles.splitHead}>
        <h2 id="rules-title" className={styles.display} data-lines><Lines lines={['What stays', 'in context?']} /></h2>
        <p className={styles.lead} data-reveal>
          Each rule shortens a different kind of context and keeps the parts that explain the request.
        </p>
      </div>
      <ul className={styles.ruleCards} data-rule-cards>
        {rules.map((rule, index) => (
          <li key={rule.type} className={styles.ruleCard} data-rule-card data-tilt>
            <div className={styles.ruleInner}>
              <div className={styles.rulePanel}>
                <span className={styles.panelTag}>{rule.tag}</span>
                <span className={styles.panelIndex}>0{index + 1} / 03</span>
                <RuleArt type={rule.type} />
                <span className={styles.panelNote}>{rule.note}</span>
              </div>
              <div className={styles.ruleBody}>
                <h3>{rule.title}</h3>
                <p>{rule.description}</p>
                <a className={styles.guide} href={rule.href}>{rule.label}<ArrowUpRight aria-hidden="true" size={15} /></a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* 05 · Dashboard                                                           */
/* ------------------------------------------------------------------------ */

const callouts = [
  { label: 'Tokens saved', x: 29.4, y: 41.2, side: 'right' },
  { label: 'Proxy overhead', x: 22.8, y: 71.2, side: 'right' },
  { label: 'Proxy health', x: 92.4, y: 4.4, side: 'left' },
] as const;

// The dashboard screenshot in three widths; the browser picks the smallest that
// stays sharp, starts it early at low priority, and paints a tiny blurred
// preview until it arrives.
const dashboardShot = '/preflight-campaign/dashboard-wide';
const dashboardSizes = [960, 1600, 2400];
const dashboardPlaceholder = 'data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAACQBACdASooABoAPrVUoU2nJKMiJWsw4BaJaQDRRBDCfjPQL7gO9tUp/hemtwAA/vMhEf0l7AbmVE7flCbUCGdVyfH23eqZixQXuyWYcw7tVv9GcMn2lbpOJLiTGGF/+WykanLHzYtJzrC5x19YwAAA';

export function Dashboard({ dashboardUrl }: { dashboardUrl: string }) {
  return (
    <section className={styles.dashboard} id="dashboard" data-world="dashboard" data-tone="light" aria-labelledby="dashboard-title">
      <SectionHead index="05" label="Local dashboard" aside="127.0.0.1:8787" />
      <div className={styles.splitHead}>
        <h2 id="dashboard-title" className={styles.display} data-lines><Lines lines={['Inspect the', 'request.']} /></h2>
        <div data-reveal>
          <p className={styles.lead}>See what the proxy received, how many tokens it saved and how long the request took.</p>
          <a className={styles.primary} href={dashboardUrl} target="_blank" rel="noreferrer">
            Open dashboard <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
      <figure className={styles.screen}>
        <div className={styles.screenStage} data-screen-stage>
          <div className={styles.screenWindow} data-screen>
            <div className={styles.screenBar} aria-hidden="true">
              <span className={styles.dots}><i /><i /><i /></span>
              <span className={styles.address}>127.0.0.1:8787/dashboard</span>
              <span className={styles.live}><i />Live</span>
            </div>
            <div className={styles.screenBody}>
              <img src={`${dashboardShot}-1600.webp`}
                srcSet={dashboardSizes.map(width => `${dashboardShot}-${width}.webp ${width}w`).join(', ')}
                sizes="(max-width: 739px) 94vw, min(1240px, 90vw)"
                alt="The running Preflight dashboard showing compression and request metrics"
                width={3200} height={2100} loading="eager" fetchPriority="low" decoding="async"
                style={{ backgroundImage: `url(${dashboardPlaceholder})`, backgroundSize: 'cover' }} />
              <span className={styles.screenSheen} aria-hidden="true" />
              {callouts.map(callout => (
                <span key={callout.label} className={styles.callout} data-side={callout.side} data-callout aria-hidden="true"
                  style={{ left: `${callout.x}%`, top: `${callout.y}%` }}>
                  <i />
                  <span>{callout.label}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <figcaption><span>Session overview</span><span>Sample traffic</span></figcaption>
      </figure>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* Marquee                                                                  */
/* ------------------------------------------------------------------------ */

export function Marquee() {
  const words = [...marqueeWords, ...marqueeWords];
  return (
    <div className={styles.marquee} data-marquee-band aria-hidden="true">
      <div className={styles.marqueeRow} data-marquee="1">
        <div className={styles.marqueeTrack}>
          {words.map((word, index) => <span key={index}>{word}<BrandMark className={styles.marqueeMark} variant="glyph" /></span>)}
        </div>
      </div>
      <div className={`${styles.marqueeRow} ${styles.marqueeRowAlt}`} data-marquee="-1">
        <div className={styles.marqueeTrack}>
          {words.map((word, index) => <span key={index}>{word}<i className={styles.marqueeDot} /></span>)}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* 06 · Integrations                                                        */
/* ------------------------------------------------------------------------ */

export function Integrations() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <section className={styles.integrations} id="integrations" data-world="integrations" data-tone="light" aria-labelledby="integrations-title">
      <SectionHead index="06" label="Integrations" aside="Three ways in" />
      <div className={styles.splitHead}>
        <h2 id="integrations-title" className={styles.display} data-lines><Lines lines={['Where Preflight', 'runs']} /></h2>
        <p className={styles.lead} data-reveal>
          Call it from a Python app, route an existing client through the local proxy, or wrap a coding agent.
        </p>
      </div>
      <div className={styles.graph} data-graph>
        <IntegrationGraph names={routes.map(route => route.name)} active={active} />
      </div>
      <ol className={styles.routes} data-route-cards>
        {routes.map((route, index) => (
          <li key={route.name} className={styles.routeCard} data-route-card data-active={active === index}
            onPointerEnter={() => setActive(index)} onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(index)} onBlur={() => setActive(null)}>
            <span className={styles.routeIndex}>0{index + 1}</span>
            <h3>{route.name}</h3>
            <p>{route.description}</p>
            <div className={styles.routeCommand}>
              <code>{route.command}</code>
              <CopyButton text={route.command} label={`Copy the ${route.name} command`} />
            </div>
            <a className={styles.guide} href={route.href}>{route.label}<ArrowUpRight aria-hidden="true" size={15} /></a>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/* 07 · Install                                                             */
/* ------------------------------------------------------------------------ */

export function Install() {
  return (
    <section className={styles.install} id="install" aria-labelledby="install-title">
      <div className={styles.departure} data-departure data-world="install" data-tone="light" data-tone-split="0.667">
        <Departure />
        <div className={styles.departureHead} data-departure-head>
          <SectionHead index="07" label="Installation" aside="Linux x86-64 · Python" />
          <h2 id="install-title" className={styles.display} data-lines><Lines lines={['Run Preflight', 'locally.']} /></h2>
        </div>
      </div>
      <div className={styles.installBody} data-tone="dark">
        <div className={styles.installCopy} data-reveal>
          <h3>Install the local wheel</h3>
          <p>Run this from the project root in an active Python virtual environment on Linux x86-64.</p>
          <div className={styles.installLinks}>
            <a href="/commands" className={styles.textLink}>All commands <ArrowRight size={15} aria-hidden="true" /></a>
            <a href="/docs/installation" className={styles.textLink}>Installation options <ArrowRight size={15} aria-hidden="true" /></a>
          </div>
        </div>
        <div className={styles.commandCard} data-command-card>
          <div className={styles.commandBar} aria-hidden="true"><span>terminal</span><span>pip</span></div>
          <div className={styles.command}>
            <span className={styles.prompt} aria-hidden="true">$</span>
            <code>{installCommand}</code>
            <CopyButton text={installCommand} label="Copy install command" />
          </div>
        </div>
      </div>
    </section>
  );
}
