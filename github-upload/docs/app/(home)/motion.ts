import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { formatCount } from './content';
import { worldStates, type WorldKey, type WorldState } from './world';

type Site = {
  lenis: () => { scrollTo: (target: number, options?: Record<string, unknown>) => void } | null;
};

type Setup = {
  root: HTMLElement;
  site: Site;
  before: number;
  after: number;
  playClass: string;
  /** Section to bring into view once the layout is ready. */
  initialTarget?: string | null;
  playIntro: boolean;
};

export type MotionHandle = {
  destroy(): void;
  scrollTo(id: string): boolean;
  /** Plays the opening once the world is ready, so text and 3D arrive together. */
  startIntro(): void;
  /** Scroll keys for the world: where on the page each state is reached. */
  track(): WorldKey[];
};

/**
 * One motion system for the home page. Nothing here plays once and stops:
 * every block is tied to scroll, entering as the section before it leaves,
 * while the world behind keeps flowing from state to state.
 */
export function setupMotion(setup: Setup): MotionHandle {
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const { root, before, after, playClass } = setup;
  const html = document.documentElement;
  const q = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector);
  const qa = <T extends Element = HTMLElement>(selector: string) => Array.from(root.querySelectorAll<T>(selector));
  const narrowWidth = window.matchMedia('(max-width: 739px)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cleanups: (() => void)[] = [];
  // Scrubbed motion catches up to the scroll over this many seconds, so every
  // block eases into place instead of tracking the wheel frame by frame.
  const smooth = 0.9;
  // The pinned film stays closer to the scroll so it keeps pace with the world.
  const filmSmooth = 0.5;

  let pin: ScrollTrigger | null = null;
  let takeoffPin: ScrollTrigger | null = null;
  let intro: gsap.core.Timeline | null = null;

  const context = gsap.context(() => {
    /* -------------------------------------------------------------------- */
    /* Opening                                                              */
    /* -------------------------------------------------------------------- */
    if (setup.playIntro) {
      intro = gsap.timeline({ paused: true, delay: 0.05 });
      intro
        .from(qa('[data-hero-title] [data-line-inner]'), { yPercent: 118, rotate: 2, duration: 1.3, ease: 'expo.out', stagger: 0.09 }, 0.05)
        .from(qa('[data-intro]'), { y: 26, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.07 }, 0.3)
        .from(qa('[data-chip-inner]'), {
          y: 60, opacity: 0, scale: 0.9, rotate: 6,
          duration: 1.3, ease: 'expo.out', stagger: 0.14,
        }, 0.5);
    }
    html.dataset.pfReady = '1';

    /* -------------------------------------------------------------------- */
    /* The film: hero → night reveal → compression                          */
    /* -------------------------------------------------------------------- */
    const flight = q('[data-flight]')!;
    const stage = q('[data-stage]')!;
    const hero = q('[data-hero]')!;
    const chapter = q('[data-chapter]')!;
    const inputCount = q('[data-count="input"]')!;
    const outputCount = q('[data-count="output"]')!;
    const ticks = qa('[data-tick]');
    const counter = { input: 0, output: before };
    const travel = narrowWidth ? 3 : 3.6;

    const film = gsap.timeline({ defaults: { ease: 'none' } });
    film
      .fromTo(q('[data-hero-top]'), { y: 0, opacity: 1 }, { y: -50, opacity: 0, duration: 0.12, ease: 'power1.in' }, 0.01)
      .fromTo(qa('[data-chip]'), { y: 0, opacity: 1 }, { y: -170, opacity: 0, duration: 0.15, ease: 'power1.in' }, 0)
      .fromTo(q('[data-hero-bottom]'), { y: 0, opacity: 1 }, { y: -90, opacity: 0, duration: 0.15, ease: 'power1.in' }, 0.015)
      .fromTo(q('[data-scroll-cue]'), { opacity: 1 }, { opacity: 0, duration: 0.04 }, 0)
      .fromTo(q('[data-chapter-scrim]'), { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'sine.inOut' }, 0.2)
      .fromTo(q('[data-ticks]'), { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.08, ease: 'power2.out' }, 0.25)
      .fromTo(q('[data-chapter-copy]'), { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.24)
      .fromTo(q('[data-readout="input"]'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.07, ease: 'power2.out' }, 0.33)
      .fromTo(counter, { input: 0 }, {
        input: before, duration: 0.17, ease: 'power1.out',
        onUpdate: () => { inputCount.textContent = formatCount(counter.input); },
      }, 0.34)
      .fromTo(q('[data-readout="output"]'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.07, ease: 'power2.out' }, 0.5)
      .fromTo(counter, { output: before }, {
        output: after, duration: 0.13, ease: 'expo.out',
        onUpdate: () => { outputCount.textContent = formatCount(counter.output); },
      }, 0.52)
      .fromTo(q('[data-chapter-note]'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.07, ease: 'power2.out' }, 0.62)
      .to(qa('[data-chapter-copy], [data-readouts], [data-chapter-note], [data-ticks]'), { opacity: 0, y: -70, duration: 0.13, ease: 'sine.in' }, 0.82)
      .to(q('[data-chapter-scrim]'), { opacity: 0, duration: 0.13, ease: 'sine.inOut' }, 0.85)
      .set({}, {}, 1);

    pin = ScrollTrigger.create({
      trigger: flight,
      start: 'top top',
      end: () => `+=${window.innerHeight * travel}`,
      pin: stage,
      scrub: filmSmooth,
      animation: film,
      invalidateOnRefresh: true,
      onUpdate(self) {
        const p = self.progress;
        stage.dataset.tone = p > 0.19 && p < 0.985 ? 'dark' : 'light';
        hero.inert = p > 0.06;
        chapter.inert = p < 0.25 || p > 0.86;
        const step = p < 0.5 ? 0 : p < 0.63 ? 1 : 2;
        ticks.forEach((tick, index) => tick.toggleAttribute('data-current', index === step && p > 0.25));
      },
    });
    cleanups.push(() => {
      hero.inert = false;
      chapter.inert = false;
      stage.dataset.tone = 'light';
      inputCount.textContent = formatCount(before);
      outputCount.textContent = formatCount(after);
    });

    /* -------------------------------------------------------------------- */
    /* Flow: every block rises in as it arrives and drifts on as it leaves. */
    /* -------------------------------------------------------------------- */
    const flow = (element: Element, distance = 70, rotateX = 0) => {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: element, start: 'top bottom', end: 'bottom top', scrub: smooth },
      })
        .fromTo(element, { y: distance, opacity: 0, rotateX, transformPerspective: 1200 }, { y: 0, opacity: 1, rotateX: 0, duration: 0.34, ease: 'power2.out' })
        .to(element, { y: 0, duration: 0.32 })
        .to(element, { y: -distance * 0.6, opacity: 0.25, duration: 0.34, ease: 'sine.in' });
    };

    qa('[data-lines]').forEach(element => {
      const lines = element.querySelectorAll('[data-line-inner]');
      gsap.timeline({ scrollTrigger: { trigger: element, start: 'top 95%', end: 'top 45%', scrub: smooth } })
        .fromTo(lines, { yPercent: 118, rotate: 2 }, { yPercent: 0, rotate: 0, ease: 'power2.out', stagger: 0.12 });
      gsap.to(element, {
        y: -50, opacity: 0.2, ease: 'sine.in',
        scrollTrigger: { trigger: element, start: 'bottom 30%', end: 'bottom -10%', scrub: smooth },
      });
    });

    qa('[data-reveal]').forEach(element => flow(element, 60));

    qa('[data-rule]').forEach(element => {
      gsap.fromTo(element, { '--draw': 0 }, {
        '--draw': 1, ease: 'none',
        scrollTrigger: { trigger: element, start: 'top 95%', end: 'top 55%', scrub: smooth },
      });
    });

    qa('[data-parallax]').forEach(element => {
      const speed = Number(element.dataset.parallax) || 0.2;
      gsap.fromTo(element, { y: () => -speed * 160 }, {
        y: () => speed * 160, ease: 'none',
        scrollTrigger: { trigger: element.parentElement, start: 'top bottom', end: 'bottom top', scrub: smooth, invalidateOnRefresh: true },
      });
    });

    /* Request lab ------------------------------------------------------- */
    const lab = q('[data-lab-card]');
    if (lab) {
      flow(lab, 110, 14);
      qa('[data-meter]').forEach(meter => {
        gsap.fromTo(meter, { scaleX: 0, transformOrigin: '0 50%' }, {
          scaleX: 1, ease: 'none',
          scrollTrigger: { trigger: meter, start: 'top 92%', end: 'top 62%', scrub: smooth },
        });
      });
    }

    /* Compression rules: the cards fan in on the rising streams --------- */
    const cards = qa('[data-rule-card]');
    if (cards.length) {
      const deck = q('[data-rule-cards]')!;
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: deck, start: 'top bottom', end: 'bottom top', scrub: smooth },
      })
        .fromTo(cards, {
          y: (index: number) => 160 + index * 50, rotateX: -22, rotateZ: (index: number) => (index - 1) * -4, opacity: 0,
          transformPerspective: 1200, transformOrigin: '50% 100%',
        }, { y: 0, rotateX: 0, rotateZ: 0, opacity: 1, duration: 0.34, stagger: 0.04, ease: 'power2.out' })
        .to(cards, { y: 0, duration: 0.26 })
        .to(cards, { y: (index: number) => -60 - index * 20, opacity: 0.3, duration: 0.32, stagger: 0.03, ease: 'sine.in' });
      cards.forEach(card => {
        ScrollTrigger.create({ trigger: card, start: 'top 95%', end: 'bottom 5%', toggleClass: { targets: card, className: playClass } });
      });
    }

    /* Dashboard: the window rights itself under the beam ---------------- */
    const screen = q('[data-screen]');
    if (screen) {
      gsap.fromTo(screen, { rotateX: 28, y: 100, scale: 0.86, '--sheen': 0 }, {
        rotateX: 0, y: 0, scale: 1, '--sheen': 1, ease: 'power2.out',
        scrollTrigger: { trigger: q('[data-screen-stage]'), start: 'top 95%', end: 'top 18%', scrub: smooth },
      });
      gsap.to(screen, {
        rotateX: -10, y: -40, scale: 0.97, ease: 'sine.in',
        scrollTrigger: { trigger: q('[data-screen-stage]'), start: 'bottom 45%', end: 'bottom top', scrub: smooth },
      });
      gsap.fromTo(qa('[data-callout]'), { opacity: 0, scale: 0.6, y: 14 }, {
        opacity: 1, scale: 1, y: 0, ease: 'power2.out', stagger: 0.1,
        scrollTrigger: { trigger: screen, start: 'top 45%', end: 'top 15%', scrub: smooth },
      });
    }

    /* Marquee ------------------------------------------------------------ */
    const band = q('[data-marquee-band]');
    if (band) {
      const loops = qa('[data-marquee]').map(row => {
        const direction = Number(row.dataset.marquee);
        const track = row.firstElementChild!;
        return gsap.fromTo(track, { xPercent: direction > 0 ? 0 : -50 }, {
          xPercent: direction > 0 ? -50 : 0, duration: narrowWidth ? 26 : 40, ease: 'none', repeat: -1,
        });
      });
      let base = 1;
      let speed = 1;
      ScrollTrigger.create({
        trigger: band, start: 'top bottom', end: 'bottom top',
        onUpdate(self) {
          base = self.direction;
          speed = base * (1 + Math.min(5, Math.abs(self.getVelocity()) / 260));
        },
        onToggle(self) { loops.forEach(loop => (self.isActive ? loop.resume() : loop.pause())); },
      });
      gsap.fromTo(band, { rotate: -1.5 }, {
        rotate: 1.5, ease: 'none',
        scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: smooth },
      });
      const marqueeTick = () => {
        speed += (base - speed) * 0.06;
        loops.forEach(loop => loop.timeScale(speed));
        band.style.setProperty('--skew', `${gsap.utils.clamp(-7, 7, (speed - base) * -1.6)}deg`);
      };
      gsap.ticker.add(marqueeTick);
      cleanups.push(() => gsap.ticker.remove(marqueeTick));
    }

    /* Integrations ------------------------------------------------------- */
    const graph = q('[data-graph]');
    if (graph) {
      const svgs = Array.from(graph.querySelectorAll('svg'));
      ScrollTrigger.create({
        trigger: graph, start: 'top bottom', end: 'bottom top',
        toggleClass: { targets: graph, className: playClass },
        onToggle(self) { svgs.forEach(svg => (self.isActive ? svg.unpauseAnimations() : svg.pauseAnimations())); },
      });
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: graph, start: 'top bottom', end: 'bottom top', scrub: smooth },
      })
        .fromTo(graph, { opacity: 0, scale: 0.82, rotate: -6 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.36, ease: 'power2.out' })
        .to(graph, { scale: 1, duration: 0.3 })
        .to(graph, { opacity: 0.4, scale: 1.05, rotate: 3, duration: 0.34, ease: 'sine.in' });
      qa('[data-route-card]').forEach((card, index) => flow(card, 80 + index * 30));
    }

    /* Departure ---------------------------------------------------------- */
    const departure = q('[data-departure]');
    const mask = q<SVGPathElement>('[data-runway-mask]');
    const climb = q<SVGPathElement>('[data-climb]');
    const trail = q<SVGPathElement>('[data-trail]');
    const plane = q('[data-plane]');
    if (departure && mask && climb && trail && plane) {
      const runwayLength = mask.getTotalLength();
      const trailLength = trail.getTotalLength();
      gsap.set(mask, { strokeDasharray: runwayLength, strokeDashoffset: runwayLength });
      gsap.set(trail, { strokeDasharray: trailLength, strokeDashoffset: trailLength });
      gsap.fromTo(qa('[data-sun], [data-sun-halo]'), { y: 70 }, {
        y: 0, ease: 'none',
        scrollTrigger: { trigger: departure, start: 'top bottom', end: 'top top', scrub: smooth },
      });
      const takeoff = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: departure, start: 'top top', end: () => `+=${window.innerHeight * (narrowWidth ? 0.9 : 1.1)}`,
          pin: true, scrub: filmSmooth, invalidateOnRefresh: true,
        },
      });
      takeoffPin = takeoff.scrollTrigger ?? null;
      takeoff
        .to(mask, { strokeDashoffset: 0, duration: 0.42, ease: 'power1.inOut' }, 0)
        .fromTo(plane, { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.12)
        .to(plane, {
          motionPath: { path: climb, align: climb, alignOrigin: [0.5, 0.5], autoRotate: 27.3 },
          duration: 0.82, ease: 'power1.in',
        }, 0.12)
        .fromTo(plane, { scale: 1.8 }, { scale: 0.45, duration: 0.82, ease: 'power1.in' }, 0.12)
        .fromTo(plane, { fill: '#fffdfa' }, { fill: '#2e261f', duration: 0.16 }, 0.5)
        .to(trail, { strokeDashoffset: 0, duration: 0.82, ease: 'power1.in' }, 0.12)
        .fromTo(q('[data-departure-head]'), { y: 0 }, { y: -40, duration: 1 }, 0)
        .set({}, {}, 1);
      const command = q('[data-command-card]');
      if (command) flow(command, 90, 14);
    }

    const footerWord = document.querySelector<HTMLElement>('[data-footer-word]');
    if (footerWord) {
      gsap.fromTo(footerWord, { yPercent: 55 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: footerWord.parentElement, start: 'top bottom', end: 'bottom bottom', scrub: smooth },
      });
    }
  }, root);

  /* ---------------------------------------------------------------------- */
  /* Card tilt                                                              */
  /* ---------------------------------------------------------------------- */
  if (finePointer) {
    qa('[data-tilt]').forEach(card => {
      const move = (event: PointerEvent) => {
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        card.style.setProperty('--ry', `${x * 9}deg`);
        card.style.setProperty('--rx', `${-y * 9}deg`);
        card.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
        card.style.setProperty('--my', `${(y + 0.5) * 100}%`);
      };
      const leave = () => {
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      cleanups.push(() => {
        card.removeEventListener('pointermove', move);
        card.removeEventListener('pointerleave', leave);
      });
    });
  }

  /* ---------------------------------------------------------------------- */
  /* The world's track                                                      */
  /* ---------------------------------------------------------------------- */
  function track(): WorldKey[] {
    if (!pin) return [];
    const narrow = window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    const s = worldStates(narrow);
    const vh = window.innerHeight;
    const start = pin.start;
    const length = pin.end - pin.start;
    const at = (p: number) => start + length * p;
    const top = (selector: string) => {
      const element = q(selector);
      return element ? element.getBoundingClientRect().top + window.scrollY : null;
    };
    const bottom = (selector: string) => {
      const element = q(selector);
      return element ? element.getBoundingClientRect().bottom + window.scrollY : null;
    };
    const lit = (state: WorldState, patch: Partial<WorldState>): WorldState => ({ ...state, ...patch });

    const keys: WorldKey[] = [
      { y: at(0), state: s.hero },
      { y: at(0.08), state: s.heroDrift },
      { y: at(0.1), state: lit(s.heroDrift, { reveal: 0 }) },
      { y: at(0.27), state: s.opening },
      { y: at(0.29), state: s.compress },
      { y: at(0.36), state: s.compress },
      { y: at(0.56), state: s.compressDeep },
      { y: at(0.72), state: s.forward },
      { y: at(0.995), state: lit(s.forward, { cam: [1.6, 0.42, 0.7], speed: 2 }) },
      // The night is still covering the screen: switch the page colour back underneath it.
      { y: at(1) + 1, state: lit(s.forward, { cam: [1.6, 0.42, 0.7], speed: 2, base: s.lab.base }) },
    ];

    const sections: [string, WorldState][] = [
      ['[data-world="lab"]', s.lab],
      ['[data-world="rules"]', s.rules],
      ['[data-world="dashboard"]', s.dashboard],
      ['[data-world="integrations"]', s.integrations],
    ];
    for (const [selector, state] of sections) {
      const from = top(selector);
      const to = bottom(selector);
      if (from === null || to === null) continue;
      const arrive = Math.max(keys[keys.length - 1].y + 1, from - vh * 0.3);
      keys.push({ y: arrive, state });
      keys.push({ y: Math.max(arrive + 1, to - vh * 0.85), state });
    }
    const install = takeoffPin ? takeoffPin.start : top('[data-world="install"]');
    if (install !== null && install !== undefined) {
      keys.push({ y: Math.max(keys[keys.length - 1].y + 1, install - vh * 0.2), state: s.install });
    }
    const end = document.documentElement.scrollHeight - vh;
    keys.push({ y: Math.max(keys[keys.length - 1].y + 1, end - vh * 0.4), state: s.install });
    keys.push({ y: Math.max(keys[keys.length - 1].y + 1, end), state: s.footer });
    return keys;
  }

  /* ---------------------------------------------------------------------- */
  /* In-page links                                                          */
  /* ---------------------------------------------------------------------- */
  function positionFor(id: string) {
    if (id === 'runway' || id === 'top') return 0;
    if (id === 'how-it-works' && pin) return pin.start + (pin.end - pin.start) * 0.5;
    if (id === 'dashboard') {
      const screen = q('[data-screen-stage]');
      if (screen) return screen.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.32;
    }
    const element = document.getElementById(id);
    if (!element || !root.contains(element)) return null;
    return element.getBoundingClientRect().top + window.scrollY;
  }

  function scrollTo(id: string, immediate = false) {
    const y = positionFor(id);
    if (y === null) return false;
    const lenis = setup.site.lenis();
    if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1.7, force: true });
    else window.scrollTo({ top: y });
    return true;
  }

  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || !root.contains(link)) return;
    const id = link.getAttribute('href')!.slice(1);
    if (!id || id === 'main') return;
    if (scrollTo(id)) {
      event.preventDefault();
      history.replaceState(null, '', `#${id}`);
    }
  };
  root.addEventListener('click', onClick);
  cleanups.push(() => root.removeEventListener('click', onClick));

  const refresh = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(refresh).catch(() => undefined);
  window.addEventListener('load', refresh);
  cleanups.push(() => window.removeEventListener('load', refresh));

  ScrollTrigger.refresh();
  const initial = setup.initialTarget;
  if (initial) window.setTimeout(() => scrollTo(initial, true), 60);

  return {
    track,
    scrollTo: id => scrollTo(id),
    startIntro() {
      if (intro && intro.progress() === 0 && !intro.isActive()) intro.play();
    },
    destroy() {
      cleanups.forEach(cleanup => cleanup());
      context.revert();
      delete html.dataset.pfReady;
    },
  };
}
