'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { SignalArt } from './art';
import { parseCount, type Proof } from './content';
import { setupMotion, type MotionHandle } from './motion';
import { Dashboard, Install, Integrations, Lines, Marquee, RequestLab, Rules } from './sections';
import { useSite } from './shell';
import styles from './landing.module.css';

type Props = {
  proof: Proof;
  dashboardUrl: string;
};

export function Landing({ proof, dashboardUrl }: Props) {
  const site = useSite();
  const root = useRef<HTMLDivElement>(null);
  const motion = useRef<MotionHandle | null>(null);
  const introPlayed = useRef(false);
  const { enhanced, sceneState } = site;

  // One motion system for the whole page: the film, the section flow and the world's track.
  useLayoutEffect(() => {
    const element = root.current;
    const html = document.documentElement;
    if (enhanced === null || !element) return;
    if (!enhanced) {
      html.dataset.pfReady = '1';
      if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
      return () => {
        delete html.dataset.pfReady;
      };
    }
    const target = location.hash ? location.hash.slice(1) : null;
    const playIntro = !introPlayed.current && !target && window.scrollY < 40;
    if (!playIntro) introPlayed.current = true;
    const handle = setupMotion({
      root: element,
      site,
      before: parseCount(proof.before),
      after: parseCount(proof.after),
      playClass: styles.play,
      initialTarget: target,
      playIntro,
    });
    motion.current = handle;
    const release = site.setTrack(handle.track);
    return () => {
      release();
      handle.destroy();
      motion.current = null;
    };
    // `site` is stable apart from the fields listed.
  }, [enhanced, proof.before, proof.after]); // eslint-disable-line react-hooks/exhaustive-deps

  // Start the opening when the world is ready, or after a short wait if it is slow to load.
  useEffect(() => {
    if (enhanced !== true) return;
    const start = () => {
      if (introPlayed.current) return;
      introPlayed.current = true;
      motion.current?.startIntro();
    };
    if (sceneState !== 'idle') {
      start();
      return;
    }
    const timer = window.setTimeout(start, 1600);
    return () => window.clearTimeout(timer);
  }, [enhanced, sceneState]);

  return (
    <div className={styles.landing} ref={root}>
      <section className={styles.flight} id="runway" data-flight aria-label="From context to model">
        <div className={styles.stage} data-stage data-tone="light">
          <div className={styles.poster} aria-hidden="true">
            <span className={styles.posterWord}>PREFLIGHT</span>
            <SignalArt tone="day" />
          </div>

          <div className={styles.hero} data-hero>
            <div className={styles.heroTop} data-hero-top>
              <p className={styles.eyebrow} data-intro>Context compression for AI</p>
              <p className={styles.heroIndex} data-intro><b>01</b> / Overview</p>
            </div>

            <div className={styles.heroBottom} data-hero-bottom>
              <div className={styles.heroMain}>
                <h1 className={styles.heroTitle} data-hero-title>
                  <Lines lines={['Compress context', 'before it reaches', <em key="model">the model.</em>]} />
                </h1>
                <p className={styles.heroLead} data-intro>
                  Preflight trims repetitive logs and tool output before your AI app or coding agent calls a model.
                </p>
              </div>
              <div className={styles.heroAside}>
                <div className={styles.chipWrap} data-chip>
                  <div className={styles.chip} data-chip-inner>
                    <span className={styles.chipLabel}>Up to</span>
                    <strong>{proof.savings}</strong>
                    <span>fewer tokens in a sample build log</span>
                  </div>
                </div>
                <div className={styles.actions} data-intro>
                  <a className={styles.primary} href="/commands">Get started <ArrowDownRight size={16} aria-hidden="true" /></a>
                  <a className={styles.secondary} href="#how-it-works">See how it works</a>
                </div>
              </div>
            </div>
            <span className={styles.scrollCue} data-scroll-cue aria-hidden="true">
              <span data-intro>Scroll</span>
              <i data-intro />
            </span>
          </div>

          <div className={styles.chapter} id="how-it-works" data-chapter data-tone="dark" aria-labelledby="chapter-title">
            <div className={styles.chapterScrim} data-chapter-scrim aria-hidden="true" />
            <div className={styles.chapterArt} aria-hidden="true"><SignalArt tone="night" /></div>
            <div className={styles.chapterCopy} data-chapter-copy>
              <p className={styles.eyebrow}><b>02</b> / Sample build log</p>
              <h2 id="chapter-title" className={styles.chapterTitle}>What reaches<br />the model.</h2>
              <p>3,001 synthetic log lines pass through Preflight.</p>
            </div>
            <dl className={styles.readouts} data-readouts>
              <div data-readout="input">
                <dt>Input tokens</dt>
                <dd data-count="input">{proof.before}</dd>
              </div>
              <div data-readout="output">
                <dt>Output tokens</dt>
                <dd data-count="output">{proof.after}</dd>
              </div>
            </dl>
            <p className={styles.chapterNote} data-chapter-note>
              <strong>{proof.savings}</strong> fewer tokens · {proof.details}
            </p>
            <ol className={styles.ticks} data-ticks aria-hidden="true">
              <li data-tick>Intake</li>
              <li data-tick>Compress</li>
              <li data-tick>Forward</li>
            </ol>
          </div>
        </div>
      </section>

      <RequestLab proof={proof} enhanced={enhanced === true} />
      <Rules />
      <Dashboard dashboardUrl={dashboardUrl} />
      <Marquee />
      <Integrations />
      <Install />
    </div>
  );
}
