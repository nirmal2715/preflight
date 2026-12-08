'use client';

import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { BrandMark } from './art';
import { motionPreferenceKey } from './content';
import type { FlightScene } from './scene';
import { docsHref, docsIsExternal, navigation, siteConfig } from './site.config';
import { routeState, sampleKeys, worldStates, type WorldKey } from './world';
import styles from './shell.module.css';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

const motionQuery = '(prefers-reduced-motion: reduce), (max-height: 520px)';
const narrowQuery = '(max-aspect-ratio: 4/5)';

// Runs before the page paints so the first frame already matches the motion preference.
const preferenceScript = `(function(){var d=document.documentElement,s=null,r=false;try{s=localStorage.getItem('${motionPreferenceKey}')}catch(e){}try{r=matchMedia('${motionQuery}').matches}catch(e){}d.dataset.pfMotion=s==='on'||(s!=='off'&&!r)?'on':'off'})();`;

type TrackBuilder = () => WorldKey[];

type SiteContextValue = {
  /** null until the preference is read on the client. */
  enhanced: boolean | null;
  sceneState: 'idle' | 'ready' | 'failed';
  lenis: () => Lenis | null;
  scene: () => FlightScene | null;
  /** A page registers how the world should move as it scrolls. Returns an unregister function. */
  setTrack: (build: TrackBuilder) => () => void;
  /** Rebuild the scroll keys after layout changes. */
  refreshTrack: () => void;
  navigate: (href: string) => void;
};

const SiteContext = createContext<SiteContextValue | null>(null);

export function useSite() {
  const value = useContext(SiteContext);
  if (!value) throw new Error('useSite must be used inside SiteShell');
  return value;
}

function readPreference() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(motionPreferenceKey);
  } catch {
    // Storage can be blocked; the media query still applies.
  }
  if (saved === 'on' || saved === 'off') return saved === 'on';
  return !window.matchMedia(motionQuery).matches;
}

/** The page colour behind the world, shown until WebGL draws (or if it never can). */
function baseColor(path: string) {
  const [r, g, b] = routeState(path, false).base;
  return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;
}

function defaultTrack(path: string): WorldKey[] {
  const narrow = window.matchMedia(narrowQuery).matches;
  const states = worldStates(narrow);
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const deep = path.startsWith('/commands') ? states.commandsDeep
    : path.startsWith('/github') ? states.githubDeep
      : path.startsWith('/reviews') ? states.reviewsDeep
        : null;
  const top = routeState(path, narrow);
  return deep ? [{ y: 0, state: top }, { y: max, state: deep }] : [{ y: 0, state: top }];
}

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const scan = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<FlightScene | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const trackRef = useRef<TrackBuilder | null>(null);
  const keysRef = useRef<WorldKey[]>([]);
  const busy = useRef(false);
  const firstPath = useRef(true);
  const [enhanced, setEnhanced] = useState<boolean | null>(null);
  const [sceneState, setSceneState] = useState<'idle' | 'ready' | 'failed'>('idle');
  const [menuOpen, setMenuOpen] = useState(false);

  // Settle the motion preference before the first client paint.
  useLayoutEffect(() => {
    setEnhanced(readPreference());
    const query = window.matchMedia(motionQuery);
    const follow = () => {
      try {
        if (localStorage.getItem(motionPreferenceKey)) return;
      } catch {
        // Follow the system setting.
      }
      setEnhanced(!query.matches);
    };
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, []);

  useLayoutEffect(() => {
    if (enhanced === null) return;
    document.documentElement.dataset.pfMotion = enhanced ? 'on' : 'off';
  }, [enhanced]);

  useEffect(() => {
    document.documentElement.dataset.pfScene = sceneState;
  }, [sceneState]);

  /* -------------------------------------------------------------------- */
  /* The director: scroll position → world state                          */
  /* -------------------------------------------------------------------- */
  const apply = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const narrow = window.matchMedia(narrowQuery).matches;
    const state = enhanced ? sampleKeys(keysRef.current, window.scrollY) : null;
    scene.setState(state ?? routeState(window.location.pathname, narrow));
  }, [enhanced]);

  const rebuild = useCallback(() => {
    keysRef.current = trackRef.current ? trackRef.current() : defaultTrack(window.location.pathname);
    apply();
  }, [apply]);

  const setTrack = useCallback((build: TrackBuilder) => {
    trackRef.current = build;
    rebuild();
    return () => {
      if (trackRef.current === build) trackRef.current = null;
    };
  }, [rebuild]);

  // Smooth scrolling for every page.
  useEffect(() => {
    if (!enhanced) return;
    const lenis = new Lenis({ lerp: 0.07, smoothWheel: true, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [enhanced]);

  // The WebGL world: animated with motion on, a still frame with motion off.
  useEffect(() => {
    const element = host.current;
    if (enhanced === null || !element) return;
    let disposed = false;
    let instance: FlightScene | null = null;
    setSceneState('idle');
    const narrow = window.matchMedia(narrowQuery).matches;
    import('./scene')
      .then(({ createFlightScene }) => createFlightScene(element, {
        animate: enhanced,
        initial: routeState(window.location.pathname, narrow),
        onReady: () => {
          if (!disposed) setSceneState('ready');
        },
      }))
      .then(created => {
        if (disposed) {
          created?.destroy();
          return;
        }
        if (!created) {
          setSceneState('failed');
          return;
        }
        instance = created;
        sceneRef.current = created;
        rebuild();
      })
      .catch(() => {
        if (!disposed) setSceneState('failed');
      });
    return () => {
      disposed = true;
      instance?.destroy();
      sceneRef.current = null;
    };
  }, [enhanced, rebuild]);

  // Keep the world, the header and the progress line in step with scrolling.
  useEffect(() => {
    const head = header.current;
    if (!head) return;
    const bar = head.querySelector<HTMLElement>('[data-progress]')!;
    let frame = 0;
    const update = () => {
      frame = 0;
      apply();
      const height = head.offsetHeight;
      head.dataset.scrolled = String(window.scrollY > 24);
      const probe = document.elementFromPoint(window.innerWidth / 2, height + 2);
      const zone = probe?.closest<HTMLElement>('[data-tone]');
      let tone = zone?.dataset.tone ?? 'light';
      const split = Number(zone?.dataset.toneSplit);
      if (zone && split) {
        const box = zone.getBoundingClientRect();
        if ((height - box.top) / box.height > split) tone = 'dark';
      }
      head.dataset.tone = tone;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resized = () => {
      rebuild();
      schedule();
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', resized);
    ScrollTrigger.addEventListener('refresh', rebuild);
    const settle = window.setTimeout(resized, 400);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', resized);
      ScrollTrigger.removeEventListener('refresh', rebuild);
    };
  }, [apply, rebuild, pathname]);

  // Pointer parallax for the world.
  useEffect(() => {
    if (!enhanced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const onPointer = (event: PointerEvent) => {
      sceneRef.current?.setPointer((event.clientX / window.innerWidth) * 2 - 1, -((event.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => window.removeEventListener('pointermove', onPointer);
  }, [enhanced]);

  /* -------------------------------------------------------------------- */
  /* Page transitions                                                     */
  /* -------------------------------------------------------------------- */
  const navigate = useCallback((href: string) => {
    if (busy.current) return;
    const url = new URL(href, window.location.href);
    const external = url.origin !== window.location.origin;
    const samePage = !external && url.pathname === window.location.pathname;
    setMenuOpen(false);
    if (samePage) {
      const lenis = lenisRef.current;
      if (!url.hash) {
        if (lenis) lenis.scrollTo(0, { duration: 1.4 });
        else window.scrollTo({ top: 0 });
      } else {
        document.getElementById(url.hash.slice(1))?.scrollIntoView();
      }
      return;
    }
    const go = () => {
      if (external) window.location.assign(url.href);
      else router.push(url.pathname + url.search + url.hash, { scroll: false });
    };
    const content = page.current;
    if (!enhanced || !content) {
      go();
      return;
    }
    busy.current = true;
    if (!external) {
      const narrow = window.matchMedia(narrowQuery).matches;
      sceneRef.current?.setState(routeState(url.pathname, narrow), { glide: true });
    }
    lenisRef.current?.stop();
    const exit = gsap.timeline({ onComplete: go });
    exit
      .to(content, { opacity: 0, y: -28, filter: 'blur(8px)', duration: 0.6, ease: 'power2.inOut' }, 0)
      .fromTo(scan.current, { xPercent: -100, opacity: 1 }, { xPercent: 100, duration: 0.9, ease: 'sine.inOut' }, 0);
    if (external) window.setTimeout(() => (busy.current = false), 3000);
  }, [enhanced, router]);

  // Enter the new page.
  useLayoutEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    const content = page.current;
    const lenis = lenisRef.current;
    if (!window.location.hash) {
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
    }
    lenis?.start();
    rebuild();
    if (content && enhanced) {
      gsap.fromTo(content, { opacity: 0, y: 28, filter: 'blur(8px)' }, {
        opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', clearProps: 'filter,transform,opacity',
        onComplete: () => (busy.current = false),
      });
    } else {
      busy.current = false;
    }
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Route clicks on any same-site link through the transition.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const href = link.getAttribute('href')!;
      if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      const url = new URL(link.href);
      const external = url.origin !== window.location.origin;
      if (external && link.dataset.transition !== 'external') return;
      event.preventDefault();
      navigate(link.href);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigate]);

  useEffect(() => {
    for (const route of ['/', '/commands', '/github', '/reviews']) router.prefetch(route);
  }, [router]);

  // Close the menu with Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    lenisRef.current?.stop();
    return () => {
      document.removeEventListener('keydown', onKey);
      lenisRef.current?.start();
    };
  }, [menuOpen]);

  function toggleMotion() {
    const next = !enhanced;
    try {
      localStorage.setItem(motionPreferenceKey, next ? 'on' : 'off');
    } catch {
      // Keep the choice for this visit.
    }
    setEnhanced(next);
  }

  const value = useMemo<SiteContextValue>(() => ({
    enhanced,
    sceneState,
    lenis: () => lenisRef.current,
    scene: () => sceneRef.current,
    setTrack,
    refreshTrack: rebuild,
    navigate,
  }), [enhanced, sceneState, setTrack, rebuild, navigate]);

  const docsProps = docsIsExternal ? { 'data-transition': 'external' } : {};
  const links = (
    <>
      {navigation.map(item => (
        <a key={item.href} href={item.href} className={styles.navLink}
          aria-current={item.match(pathname) ? 'page' : undefined}>
          {item.label}
        </a>
      ))}
    </>
  );

  return (
    <SiteContext.Provider value={value}>
      <script dangerouslySetInnerHTML={{ __html: preferenceScript }} />
      <div className={styles.site} data-route={pathname === '/' ? 'home' : 'page'}>
        <a className={styles.skip} href="#main">Skip to content</a>
        <div className={styles.world} ref={host} data-scene={sceneState} aria-hidden="true"
          style={{ backgroundColor: baseColor(pathname) }} />
        <div className={styles.scan} ref={scan} aria-hidden="true" />

        <header className={styles.header} ref={header} data-header data-tone="light" data-scrolled="false" data-menu={menuOpen}>
          <a className={styles.brand} href="/" aria-label="Preflight home">
            <BrandMark className={styles.brandMark} />
            Preflight
          </a>
          <nav className={styles.nav} aria-label="Site">{links}</nav>
          <div className={styles.headerEnd}>
            <a href={docsHref} className={styles.docsLink} {...docsProps}>
              Docs <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <button className={styles.motion} type="button" aria-pressed={enhanced ?? undefined} onClick={toggleMotion}
              aria-label={enhanced === false ? 'Turn motion on' : 'Turn motion off'}>
              <span className={styles.motionSwitch} aria-hidden="true"><i /></span>
              <span className={styles.motionLabel}>Motion</span>
            </button>
            <button className={styles.menuButton} type="button" aria-expanded={menuOpen} aria-controls="site-menu"
              onClick={() => setMenuOpen(open => !open)}>
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
              <span className={styles.srOnly}>{menuOpen ? 'Close menu' : 'Open menu'}</span>
            </button>
          </div>
          <span className={styles.progress} aria-hidden="true"><i data-progress /></span>
        </header>

        <div className={styles.menu} id="site-menu" data-open={menuOpen} inert={!menuOpen}>
          <nav aria-label="Site menu">
            {navigation.map((item, index) => (
              <a key={item.href} href={item.href} style={{ '--i': index } as CSSProperties}
                aria-current={item.match(pathname) ? 'page' : undefined}>
                <span>0{index + 1}</span>{item.label}
              </a>
            ))}
            <a href={docsHref} style={{ '--i': navigation.length } as CSSProperties} {...docsProps}>
              <span>0{navigation.length + 1}</span>Docs <ArrowUpRight size={22} aria-hidden="true" />
            </a>
          </nav>
        </div>

        <div className={styles.page} ref={page} data-page>
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer />
        </div>
      </div>
    </SiteContext.Provider>
  );
}

function Footer() {
  const docsProps = docsIsExternal ? { 'data-transition': 'external' } : {};
  return (
    <footer className={styles.footer} data-tone="dark">
      <div className={styles.footerGrid}>
        <div className={styles.footerBrand}>
          <a className={styles.brand} href="/" aria-label="Preflight home">
            <BrandMark className={styles.brandMark} />
            Preflight
          </a>
          <p>Context compression for AI apps and coding agents. Runs locally, next to your code.</p>
        </div>
        <nav aria-label="Product">
          <h2>Product</h2>
          {navigation.map(item => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>
        <nav aria-label="Documentation">
          <h2>Documentation</h2>
          <a href={docsHref} {...docsProps}>Docs</a>
          <a href="/docs/quickstart">Quickstart</a>
          <a href="/docs/proxy">Proxy</a>
          <a href="/docs/mcp">MCP server</a>
        </nav>
        <div className={styles.footerMeta}>
          <h2>Build</h2>
          <p>{siteConfig.packageName} {siteConfig.version}</p>
          <p>Apache 2.0 · fork of Headroom</p>
        </div>
      </div>
      <div className={styles.footerWordWrap} aria-hidden="true">
        <span className={styles.footerWord} data-footer-word>Preflight</span>
      </div>
    </footer>
  );
}
