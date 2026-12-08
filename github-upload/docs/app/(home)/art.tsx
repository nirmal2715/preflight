import { useId, type CSSProperties } from 'react';
import type { RuleType } from './content';
import styles from './landing.module.css';

/* ------------------------------------------------------------------------ */
/* Brand mark                                                               */
/* ------------------------------------------------------------------------ */

/** The paper plane that flies through the departure scene. */
export const planePath = 'M1 20.5 38.8 1 25.4 14.2 9.2 22.9zM11.2 24.5l14.4-7.2-10.5 12.2z';

/*
 * The Preflight P: a swept top bar that wraps into the bowl, a shorter speed bar
 * under it, and a stem that dives down to the left. Drawn in a 532 x 471 box
 * (viewBox 355 99 532 471).
 */
export const logoBar = 'M359 104C365 141 386 171 422 178H719C760 180 779 213 777 246C774 300 727 367 666 388H747C829 378 884 302 883 228C882 151 830 104 762 103Z';
export const logoBarShort = 'M428 222H648C651 242 640 269 620 287H489C461 284 437 262 425 226Z';
export const logoStem = 'M481 347C489 332 506 322 535 318L601 313C641 306 702 292 744 289C751 293 750 300 747 304C738 326 705 360 664 375L598 386C579 398 566 440 536 481L404 566C397 568 393 565 395 561Z';

/**
 * The logo. `badge` (default) is the full mark: the P on a deep brick disc.
 * `glyph` is the P alone in the current text colour, for small inline uses.
 */
export function BrandMark({ className, variant = 'badge' }: { className?: string; variant?: 'badge' | 'glyph' }) {
  const id = `pf-logo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (variant === 'glyph') {
    return (
      <svg className={className} width="32" height="28" viewBox="355 99 532 471" fill="currentColor" aria-hidden="true">
        <path d={logoStem} opacity=".62" />
        <path d={logoBar} />
        <path d={logoBarShort} />
      </svg>
    );
  }

  return (
    <svg className={className} width="32" height="32" viewBox="0 0 1000 1000" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-disc`} cx=".62" cy=".22" r=".95">
          <stop offset="0" stopColor="#8a2f1d" />
          <stop offset=".55" stopColor="#5e1a10" />
          <stop offset="1" stopColor="#43110a" />
        </radialGradient>
        <linearGradient id={`${id}-stem`} x1="0" y1="1" x2=".9" y2="0">
          <stop offset="0" stopColor="#d4593b" />
          <stop offset="1" stopColor="#8f3122" />
        </linearGradient>
      </defs>
      <circle cx="500" cy="500" r="500" fill={`url(#${id}-disc)`} />
      <g transform="translate(-229 100) scale(1.1832)">
        <path d={logoStem} fill={`url(#${id}-stem)`} />
        <path d={logoBar} fill="#f8f1e4" />
        <path d={logoBarShort} fill="#f8f1e4" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------------ */
/* Signal art: strands pouring into the gyro core, leaving as one beam.    */
/* Used before WebGL starts, when WebGL is unavailable, and in still mode.  */
/* ------------------------------------------------------------------------ */

const strandYs = [-150, -118, -92, -70, -48, -28, -10, 8, 26, 44, 64, 86, 110, 140];

export function SignalArt({ tone }: { tone: 'day' | 'night' }) {
  const night = tone === 'night';
  const id = `signal-${tone}`;
  return (
    <svg className={styles.signalArt} viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-strand`} x1="0" x2="1">
          <stop offset="0" stopColor={night ? '#c47642' : '#9b422e'} stopOpacity="0" />
          <stop offset=".55" stopColor={night ? '#fc8a37' : '#9b422e'} stopOpacity=".55" />
          <stop offset="1" stopColor={night ? '#ffe3a0' : '#d26828'} stopOpacity=".9" />
        </linearGradient>
        <linearGradient id={`${id}-beam`} x1="0" x2="1">
          <stop offset="0" stopColor={night ? '#fffce8' : '#783221'} />
          <stop offset="1" stopColor={night ? '#ffb948' : '#9b422e'} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-glass`} cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffffff" stopOpacity={night ? '.32' : '.95'} />
          <stop offset=".55" stopColor={night ? '#f4ece5' : '#f6efe6'} stopOpacity={night ? '.08' : '.7'} />
          <stop offset="1" stopColor={night ? '#ffe3a0' : '#e6d6c6'} stopOpacity={night ? '.22' : '.95'} />
        </radialGradient>
        <radialGradient id={`${id}-heart`} cx=".45" cy=".42" r=".6">
          <stop offset="0" stopColor="#fffce8" />
          <stop offset=".35" stopColor="#ffb948" />
          <stop offset=".75" stopColor="#fc8a37" />
          <stop offset="1" stopColor="#783221" />
        </radialGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0" stopColor="#fc8a37" stopOpacity={night ? '.35' : '.18'} />
          <stop offset="1" stopColor="#fc8a37" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="600" cy="262" r="210" fill={`url(#${id}-halo)`} />
      {strandYs.map((offset, index) => (
        <path key={offset} d={`M0 ${270 + offset * 1.6} C 240 ${270 + offset * 1.25}, 420 ${262 + offset * 0.35}, 560 262`}
          fill="none" stroke={`url(#${id}-strand)`} strokeWidth={index % 3 === 0 ? 1.6 : 1} />
      ))}
      <path d="M640 262 L1200 214" stroke={`url(#${id}-beam)`} strokeWidth="5" strokeLinecap="round" />
      <path d="M640 262 L1200 206" stroke={`url(#${id}-beam)`} strokeWidth="1.5" opacity=".6" />
      <g fill="none">
        <circle cx="600" cy="262" r="128" stroke={night ? '#efe5d6' : '#d9c9b6'} strokeOpacity={night ? '.4' : '.9'} strokeWidth="2" />
        <circle cx="600" cy="262" r="134" stroke="#c47642" strokeWidth="6" strokeDasharray="1.2 10.5" strokeOpacity=".8" />
        <ellipse cx="600" cy="262" rx="110" ry="38" transform="rotate(-16 600 262)" stroke="#9b422e" strokeWidth="5" />
        <ellipse cx="600" cy="262" rx="34" ry="96" transform="rotate(24 600 262)" stroke="#c47642" strokeWidth="2.5" />
      </g>
      <circle cx="600" cy="262" r="78" fill={`url(#${id}-glass)`}
        stroke={night ? '#ffe3a0' : '#c8b8a6'} strokeOpacity={night ? '.45' : '.9'} strokeWidth="1.5" />
      <circle cx="602" cy="264" r="30" fill={`url(#${id}-heart)`} />
      <ellipse cx="574" cy="226" rx="22" ry="11" transform="rotate(-30 574 226)" fill="#ffffff" opacity={night ? '.25' : '.7'} />
      <circle cx="706" cy="228" r="6" fill="#ffb948" />
    </svg>
  );
}

/* ------------------------------------------------------------------------ */
/* Rule illustrations                                                       */
/* ------------------------------------------------------------------------ */

const logRows = [118, 92, 130, 100, 124, 96, 88, 106, 120, 96];
const errorRow = 6;
const arrayBars = [44, 58, 38, 66, 50, 42, 60, 46, 136, 54, 40, 62, 48, 56];
const outlier = 8;
const turns = [148, 112, 172, 126, 156, 104, 140];

export function RuleArt({ type }: { type: RuleType }) {
  return (
    <svg className={styles.ruleSvg} viewBox="0 0 320 220" fill="none" aria-hidden="true" data-art={type}>
      {type === 'log' && (
        <>
          {logRows.map((width, i) => (
            <g key={i} className={i === errorRow ? styles.logError : styles.logRow} style={{ '--i': i } as CSSProperties}>
              {i === errorRow && <circle cx="22" cy={44 + i * 14} r="3.5" />}
              <rect x="30" y={42 + i * 14} width={width * 0.92} height="4" rx="2" />
            </g>
          ))}
          <path className={styles.funnel} d="M168 36 C190 36 196 92 210 104 M168 186 C190 186 196 128 210 116" />
          {[0, 1, 2].map(i => (
            <rect key={i} className={styles.logKept} style={{ '--i': i } as CSSProperties}
              x="222" y={82 + i * 13} width={[62, 70, 58][i]} height="4" rx="2" />
          ))}
          <rect className={styles.logMarker} x="222" y="134" width="76" height="4" rx="2" />
        </>
      )}
      {type === 'array' && (
        <>
          <path className={styles.axis} d="M20 184 H300" />
          {arrayBars.map((height, i) => (
            <rect key={i} className={i === outlier ? styles.barOutlier : i % 3 === 1 ? styles.barTrim : styles.bar}
              style={{ '--i': i } as CSSProperties}
              x={28 + i * 19.4} y={184 - height} width="9" height={height} rx="2" />
          ))}
          <circle className={styles.outlierRing} cx={28 + outlier * 19.4 + 4.5} cy={184 - arrayBars[outlier] - 14} r="8" />
        </>
      )}
      {type === 'cache' && (
        <>
          <defs>
            <pattern id="freeze-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0 V7" stroke="#ffe3a0" strokeOpacity=".5" strokeWidth="1.4" />
            </pattern>
          </defs>
          {turns.map((width, i) => (
            <rect key={i} className={i < 5 ? styles.turnFrozen : styles.turn} style={{ '--i': i } as CSSProperties}
              x={i % 2 ? 300 - 26 - width : 44} y={26 + i * 21} width={width} height="13" rx="6.5" />
          ))}
          <rect className={styles.freeze} x="36" y="20" width="252" height="104" rx="10" fill="url(#freeze-hatch)" />
          <path className={styles.bracket} d="M26 22 H20 V122 H26" />
          <rect className={styles.turnNew} x="44" y={26 + 7 * 21} width="118" height="13" rx="6.5" />
          <g className={styles.lock} transform="translate(272 8)">
            <rect x="0" y="7" width="16" height="12" rx="2.5" />
            <path d="M3.5 7 V4.5 a4.5 4.5 0 0 1 9 0 V7" fill="none" />
          </g>
        </>
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------------ */
/* Integration graph                                                        */
/* ------------------------------------------------------------------------ */

type GraphLayout = {
  view: [number, number];
  center: [number, number];
  core: number;
  orbits: number[];
  pill: [number, number];
  sources: [number, number][];
  model: [number, number];
  links: string[];
  output: string;
};

const wide: GraphLayout = {
  view: [1000, 560],
  center: [520, 280],
  core: 88,
  orbits: [136, 198, 262],
  pill: [176, 46],
  sources: [[140, 104], [104, 280], [140, 456]],
  model: [880, 280],
  links: [
    'M228 104 C330 104 360 236 434 262',
    'M192 280 C300 280 340 280 432 280',
    'M228 456 C330 456 360 324 434 298',
  ],
  output: 'M608 280 C680 280 720 280 792 280',
};

const tall: GraphLayout = {
  view: [400, 660],
  center: [200, 340],
  core: 74,
  orbits: [108, 150],
  pill: [116, 42],
  sources: [[66, 52], [200, 52], [334, 52]],
  model: [200, 612],
  links: [
    'M66 73 C66 170 160 210 186 268',
    'M200 73 C200 150 200 210 200 266',
    'M334 73 C334 170 240 210 214 268',
  ],
  output: 'M200 414 C200 480 200 530 200 591',
};

function Graph({ layout, names, active, className }: { layout: GraphLayout; names: readonly string[]; active: number | null; className: string }) {
  const [cx, cy] = layout.center;
  const [pw, ph] = layout.pill;
  const tallLayout = layout === tall;
  return (
    <svg className={className} viewBox={`0 0 ${layout.view[0]} ${layout.view[1]}`} data-active={active ?? 'none'} aria-hidden="true">
      <g className={styles.orbits} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        {layout.orbits.map((radius, index) => (
          <circle key={radius} cx={cx} cy={cy} r={radius} className={index === 1 ? styles.orbitDashed : styles.orbit} />
        ))}
        {layout.orbits.map((radius, index) => (
          <circle key={`dot-${radius}`} className={styles.orbitDot}
            cx={cx + radius * Math.cos(index * 2.1 + 0.6)} cy={cy + radius * Math.sin(index * 2.1 + 0.6)} r={index === 0 ? 5 : 3.5} />
        ))}
      </g>
      {layout.links.map((d, index) => (
        <g key={d} className={styles.graphRoute} data-route={index}>
          <path id={`${tallLayout ? 't' : 'w'}-link-${index}`} d={d} className={styles.link} />
          {[0, 1, 2].map(n => (
            <circle key={n} r={tallLayout ? 3 : 3.6} className={styles.pulse}>
              <animateMotion dur="3.2s" begin={`${n * 1.07 + index * 0.4}s`} repeatCount="indefinite" calcMode="spline"
                keyTimes="0;1" keySplines=".45 0 .55 1">
                <mpath href={`#${tallLayout ? 't' : 'w'}-link-${index}`} />
              </animateMotion>
            </circle>
          ))}
        </g>
      ))}
      <path id={`${tallLayout ? 't' : 'w'}-output`} d={layout.output} className={styles.beamLink} />
      <circle r={tallLayout ? 4.5 : 5.5} className={styles.beamPulse}>
        <animateMotion dur="2.4s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".5 0 .5 1">
          <mpath href={`#${tallLayout ? 't' : 'w'}-output`} />
        </animateMotion>
      </circle>
      {layout.sources.map(([x, y], index) => (
        <g key={names[index]} className={styles.node} data-route={index} transform={`translate(${x - pw / 2} ${y - ph / 2})`}>
          <rect width={pw} height={ph} rx={ph / 2} />
          <text x={pw / 2} y={ph / 2} dominantBaseline="central" textAnchor="middle">{names[index]}</text>
        </g>
      ))}
      <g className={styles.modelNode} transform={`translate(${layout.model[0] - pw / 2} ${layout.model[1] - ph / 2})`}>
        <rect width={pw} height={ph} rx={ph / 2} />
        <text x={pw / 2} y={ph / 2} dominantBaseline="central" textAnchor="middle">Model provider</text>
      </g>
      <g className={styles.core}>
        <circle cx={cx} cy={cy} r={layout.core + 10} className={styles.coreHalo} />
        <circle cx={cx} cy={cy} r={layout.core} className={styles.coreDisc} />
        <text x={cx} y={cy - 12} textAnchor="middle" className={styles.coreLabel}>PREFLIGHT</text>
        <text x={cx} y={cy + 16} textAnchor="middle" className={styles.coreTitle}>Compress</text>
        <text x={cx} y={cy + 36} textAnchor="middle" className={styles.coreSub}>then forward</text>
      </g>
    </svg>
  );
}

export function IntegrationGraph({ names, active }: { names: readonly string[]; active: number | null }) {
  return (
    <>
      <Graph layout={wide} names={names} active={active} className={styles.graphWide} />
      <Graph layout={tall} names={names} active={active} className={styles.graphTall} />
    </>
  );
}

/* ------------------------------------------------------------------------ */
/* Departure: a vector runway at golden hour                                */
/* ------------------------------------------------------------------------ */

type Point = [number, number];
const runwaySegments: [Point, Point, Point, Point][] = [
  [[250, 900], [430, 770], [650, 700], [870, 655]],
  [[870, 655], [1010, 628], [1090, 606], [1135, 600]],
];

function bezier([a, b, c, d]: [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t;
  return [0, 1].map(i => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]) as Point;
}

function ribbon() {
  const points: Point[] = [];
  const steps = 60;
  runwaySegments.forEach((segment, s) => {
    for (let i = s === 0 ? 0 : 1; i <= steps; i++) points.push(bezier(segment, i / steps));
  });
  const left: Point[] = [];
  const right: Point[] = [];
  points.forEach((point, i) => {
    const next = points[Math.min(points.length - 1, i + 1)];
    const previous = points[Math.max(0, i - 1)];
    const dx = next[0] - previous[0];
    const dy = next[1] - previous[1];
    const length = Math.hypot(dx, dy) || 1;
    const u = i / (points.length - 1);
    const width = 1.2 + 34 * (1 - u) ** 2.2;
    const nx = (-dy / length) * width / 2;
    const ny = (dx / length) * width / 2;
    left.push([point[0] + nx, point[1] + ny]);
    right.push([point[0] - nx, point[1] - ny]);
  });
  const fmt = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M${left.map(fmt).join(' L')} L${right.reverse().map(fmt).join(' L')} Z`;
}

const runwayRibbon = ribbon();
export const runwayCenter = 'M250 900 C430 770 650 700 870 655 C1010 628 1090 606 1135 600';
export const climbPath = 'M600 712 C720 684 820 664 930 640 C1060 612 1180 470 1420 236';

const treeline = 'M0 600 L0 594 Q40 588 80 594 T160 592 Q200 584 236 593 L300 594 Q332 586 360 594 L520 595 Q560 590 600 595 L760 596 Q800 588 846 595 L960 596 Q1000 590 1040 596 L1240 596 Q1280 586 1320 594 Q1360 588 1400 595 L1600 594 L1600 600 Z';

export function Departure() {
  return (
    <svg className={styles.departureArt} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8f5ee" />
          <stop offset=".38" stopColor="#f7e7de" />
          <stop offset=".6" stopColor="#f9d3ac" />
          <stop offset=".667" stopColor="#f6b77d" />
        </linearGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a3a30" />
          <stop offset=".25" stopColor="#2f2722" />
          <stop offset="1" stopColor="#1b1715" />
        </linearGradient>
        <radialGradient id="sun" cx="1135" cy="600" r="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fffce8" />
          <stop offset=".35" stopColor="#ffe3a0" />
          <stop offset="1" stopColor="#ffb948" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sunHalo" cx="1135" cy="600" r="560" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffd7ad" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffd7ad" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="runwayFill" x1="250" y1="900" x2="1135" y2="600" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c47642" />
          <stop offset=".55" stopColor="#fc8a37" />
          <stop offset="1" stopColor="#fffce8" />
        </linearGradient>
        <filter id="runwayGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <mask id="runwayReveal" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900">
          <path d={runwayCenter} data-runway-mask fill="none" stroke="#fff" strokeWidth="80" strokeLinecap="round" />
        </mask>
        <linearGradient id="trail" x1="600" y1="712" x2="1420" y2="236" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fffdfa" stopOpacity="0" />
          <stop offset="1" stopColor="#fffdfa" stopOpacity=".9" />
        </linearGradient>
      </defs>
      <rect width="1600" height="600" fill="url(#sky)" />
      <circle cx="1135" cy="600" r="560" fill="url(#sunHalo)" data-sun-halo />
      <circle cx="1135" cy="600" r="150" fill="url(#sun)" data-sun />
      <path d={treeline} fill="#7a4e38" opacity=".55" />
      <rect y="600" width="1600" height="300" fill="url(#ground)" />
      <g stroke="#f8f5ee" strokeOpacity=".06" strokeWidth="1.2">
        {[-1500, -900, -420, 0, 380, 820, 1400, 2200].map(x => <path key={x} d={`M1135 600 L${x} 900`} />)}
      </g>
      <g mask="url(#runwayReveal)">
        <path d={runwayRibbon} fill="#fc8a37" opacity=".55" filter="url(#runwayGlow)" />
        <path d={runwayRibbon} fill="url(#runwayFill)" />
      </g>
      <path d={climbPath} data-trail fill="none" stroke="url(#trail)" strokeWidth="1.6" strokeLinecap="round" />
      <path d={climbPath} data-climb fill="none" stroke="none" />
      <g data-plane className={styles.plane}>
        <path d={planePath} transform="translate(-20 -16)" />
      </g>
    </svg>
  );
}
