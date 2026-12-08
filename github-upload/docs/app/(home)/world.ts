/**
 * The world: one set of numbers that describes the whole 3D scene at a moment.
 * Pages and sections name the state they want; the director blends between
 * them as the visitor scrolls or moves between pages, so the core, strands
 * and light never reset — they keep travelling.
 */

export type Vec3 = [number, number, number];

export type WorldState = {
  /** Camera position: x, y in world units, z as a multiple of the framing distance. */
  cam: Vec3;
  look: Vec3;
  /** Where the core sits on screen, as fractions of the viewport (lens shift). */
  fx: number;
  fy: number;
  scale: number;
  /** Extra core tilt, radians. */
  roll: number;
  /** Direction the strands flow in, radians around the view axis. 0 = left to right. */
  flow: number;
  spread: number;
  chaos: number;
  density: number;
  beam: number;
  speed: number;
  /** 0 = one fan of strands, 1 = three separate bundles. */
  groups: number;
  /** 0 = daylight materials, 1 = glowing night materials. */
  night: number;
  /** Backdrop colour in sRGB 0–1. */
  base: Vec3;
  /** Radius of the night circle opening from the core (fraction of viewport height). */
  reveal: number;
  /** 0–1 mix toward the golden-hour sky. */
  dusk: number;
  /** Wordmark opacity. */
  word: number;
  /** Floating objects: 0 hidden, 1 normal. */
  shards: number;
};

const hex = (value: string): Vec3 => {
  const n = parseInt(value.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const tones = {
  ivory: hex('#f8f5ee'),
  sand: hex('#eee9df'),
  paper: hex('#f4ede2'),
  night: hex('#1b1715'),
};

const base: WorldState = {
  cam: [0, 0.22, 1],
  look: [0, 0.1, 0],
  fx: 0.5,
  fy: 0.47,
  scale: 1,
  roll: 0,
  flow: 0,
  spread: 1,
  chaos: 0.55,
  density: 0.52,
  beam: 0.55,
  speed: 1,
  groups: 0,
  night: 0,
  base: tones.ivory,
  reveal: 0,
  dusk: 0,
  word: 1,
  shards: 1,
};

const state = (patch: Partial<WorldState>): WorldState => ({ ...base, ...patch });

/** Named states. `narrow` is a portrait or phone-sized viewport. */
export function worldStates(narrow: boolean) {
  const side = narrow ? 0.5 : 0.67;
  return {
    hero: state({ fy: narrow ? 0.4 : 0.47 }),
    heroDrift: state({ fy: narrow ? 0.4 : 0.47, chaos: 0.62 }),
    // The night circle opens from the core.
    opening: state({
      cam: [-0.7, 0.13, 0.9], look: [0.06, 0.2, 0], fx: narrow ? 0.5 : 0.6, fy: narrow ? 0.45 : 0.49,
      spread: 1.12, chaos: 0.78, density: 0.7, night: 1, reveal: 2.1, word: 0.8,
    }),
    compress: state({
      cam: [-1, 0.1, 0.86], look: [0.1, 0.22, 0], fx: side, fy: narrow ? 0.47 : 0.5,
      spread: 1.18, chaos: 0.85, density: 0.78, beam: 0.6, speed: 1.1, night: 1, base: tones.night, reveal: 2.1, word: 0.75,
    }),
    compressDeep: state({
      cam: [0.5, 0.45, 0.82], look: [0.2, 0.25, 0], fx: side, fy: narrow ? 0.47 : 0.5,
      spread: 1.22, chaos: 1, density: 1, beam: 0.68, speed: 1.25, night: 1, base: tones.night, reveal: 2.1, word: 0.7,
    }),
    forward: state({
      cam: [0.95, 0.35, 0.78], look: [0.3, 0.28, 0], fx: side, fy: narrow ? 0.47 : 0.5,
      spread: 1.15, chaos: 0.9, density: 1, beam: 1, speed: 1.6, night: 1, base: tones.night, reveal: 2.1, word: 0.6,
    }),
    // The beam bends down and pours into the request lab's log.
    lab: state({
      cam: [0.2, 0.2, 1], look: [0, 0.05, 0], fx: narrow ? 0.9 : 0.74, fy: narrow ? 0.12 : 0.2,
      scale: narrow ? 0.34 : 0.46, roll: -0.35, flow: -Math.PI / 2, spread: 0.75, chaos: 0.5, density: 0.55,
      beam: 0.95, speed: 1, word: 0, shards: 0.45,
    }),
    // Three streams rise behind the three rule cards and meet in the core.
    rules: state({
      cam: [0, 0.15, 1], look: [0, 0, 0], fx: 0.5, fy: narrow ? 0.1 : 0.16,
      scale: narrow ? 0.38 : 0.56, roll: 0.2, flow: Math.PI / 2, spread: narrow ? 1.3 : 2.3, chaos: 0.7,
      density: 0.5, beam: 0.55, speed: 0.9, groups: 1, base: tones.sand, word: 0, shards: 0.5,
    }),
    // The beam reaches into the dashboard window.
    dashboard: state({
      cam: [0.2, 0.3, 1], look: [0, 0, 0], fx: narrow ? 0.8 : 0.86, fy: narrow ? 0.14 : 0.2,
      scale: narrow ? 0.3 : 0.42, roll: 0.25, flow: -2.35, spread: 0.9, chaos: 0.6, density: 0.5,
      beam: 1, speed: 1.1, word: 0, shards: 0.4,
    }),
    // Three sources converge, as in the integration diagram.
    integrations: state({
      cam: [0, 0.2, 1], look: [0, 0, 0], fx: 0.5, fy: narrow ? 0.07 : 0.09,
      scale: narrow ? 0.26 : 0.34, roll: 0.1, flow: -Math.PI / 2, spread: 1.4, chaos: 0.8, density: 0.42,
      beam: 0.95, speed: 1, groups: 1, word: 0, shards: 0.35,
    }),
    // The core sinks toward the horizon and becomes the sun.
    install: state({
      cam: [0, 0.15, 1], look: [0, 0, 0], fx: narrow ? 0.62 : 0.7, fy: 0.64, scale: 0.18, flow: 0,
      spread: 0.8, chaos: 0.4, density: 0.25, beam: 0.25, speed: 0.8, dusk: 1, word: 0, shards: 0,
    }),
    footer: state({
      cam: [0, 0.15, 1], look: [0, 0, 0], fx: 0.5, fy: 0.75, scale: 0.16, density: 0.3, beam: 0.5,
      night: 1, base: tones.night, word: 0, shards: 0,
    }),
    // Pages.
    commands: state({
      cam: [0.3, 0.25, 1], look: [0, 0.05, 0], fx: narrow ? 0.72 : 0.8, fy: narrow ? 0.14 : 0.26,
      scale: narrow ? 0.36 : 0.58, roll: -0.1, flow: 0.18, spread: 1.15, chaos: 0.7, density: 0.5, beam: 0.95,
      speed: 0.9, night: 1, base: tones.night, word: 0, shards: 0.55,
    }),
    commandsDeep: state({
      cam: [-0.4, 0.4, 1], look: [0, 0.05, 0], fx: narrow ? 0.72 : 0.84, fy: narrow ? 0.12 : 0.2,
      scale: narrow ? 0.32 : 0.48, roll: 0.15, flow: 0.4, spread: 1.3, chaos: 0.9, density: 0.6, beam: 0.8,
      speed: 0.8, night: 1, base: tones.night, word: 0, shards: 0.4,
    }),
    github: state({
      cam: [0.4, 0.2, 1], look: [0, 0.05, 0], fx: narrow ? 0.72 : 0.84, fy: narrow ? 0.17 : 0.22,
      scale: narrow ? 0.34 : 0.5, roll: 0.05, flow: 0, spread: 1.35, chaos: 1, density: 0.6, beam: 0.8,
      groups: 1, word: 0, shards: 0.8,
    }),
    githubDeep: state({
      cam: [-0.3, 0.35, 1], look: [0, 0.05, 0], fx: narrow ? 0.8 : 0.84, fy: narrow ? 0.14 : 0.22,
      scale: narrow ? 0.32 : 0.5, roll: -0.15, flow: 0.25, spread: 1.5, chaos: 0.9, density: 0.5, beam: 0.7,
      groups: 1, base: tones.sand, word: 0, shards: 0.6,
    }),
    reviews: state({
      cam: [0.25, 0.25, 1], look: [0, 0.05, 0], fx: narrow ? 0.76 : 0.84, fy: narrow ? 0.14 : 0.26,
      scale: narrow ? 0.34 : 0.5, roll: 0.2, flow: 0.12, spread: 0.95, chaos: 0.5, density: 0.42, beam: 0.65,
      base: tones.paper, word: 0, shards: 1.15,
    }),
    reviewsDeep: state({
      cam: [-0.3, 0.3, 1], look: [0, 0.05, 0], fx: narrow ? 0.8 : 0.86, fy: narrow ? 0.12 : 0.2,
      scale: narrow ? 0.3 : 0.42, roll: -0.1, flow: 0.3, spread: 1.05, chaos: 0.6, density: 0.38, beam: 0.6,
      base: tones.ivory, word: 0, shards: 0.9,
    }),
  };
}

export type StateName = keyof ReturnType<typeof worldStates>;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export function mixStates(a: WorldState, b: WorldState, t: number): WorldState {
  return {
    cam: lerp3(a.cam, b.cam, t),
    look: lerp3(a.look, b.look, t),
    fx: lerp(a.fx, b.fx, t),
    fy: lerp(a.fy, b.fy, t),
    scale: lerp(a.scale, b.scale, t),
    roll: lerp(a.roll, b.roll, t),
    flow: lerp(a.flow, b.flow, t),
    spread: lerp(a.spread, b.spread, t),
    chaos: lerp(a.chaos, b.chaos, t),
    density: lerp(a.density, b.density, t),
    beam: lerp(a.beam, b.beam, t),
    speed: lerp(a.speed, b.speed, t),
    groups: lerp(a.groups, b.groups, t),
    night: lerp(a.night, b.night, t),
    base: lerp3(a.base, b.base, t),
    reveal: lerp(a.reveal, b.reveal, t),
    dusk: lerp(a.dusk, b.dusk, t),
    word: lerp(a.word, b.word, t),
    shards: lerp(a.shards, b.shards, t),
  };
}

export type WorldKey = { y: number; state: WorldState };

/** Blends a sorted list of scroll keys at scroll position y, easing between neighbours. */
export function sampleKeys(keys: WorldKey[], y: number): WorldState | null {
  if (!keys.length) return null;
  if (y <= keys[0].y) return keys[0].state;
  const last = keys[keys.length - 1];
  if (y >= last.y) return last.state;
  let i = 1;
  while (i < keys.length && keys[i].y < y) i++;
  const a = keys[i - 1];
  const b = keys[i];
  const span = b.y - a.y;
  const t = span <= 0 ? 1 : (y - a.y) / span;
  return mixStates(a.state, b.state, t * t * (3 - 2 * t));
}

export function routeState(path: string, narrow: boolean): WorldState {
  const states = worldStates(narrow);
  if (path.startsWith('/commands')) return states.commands;
  if (path.startsWith('/github')) return states.github;
  if (path.startsWith('/reviews')) return states.reviews;
  if (path.startsWith('/docs')) return states.github;
  return states.hero;
}
