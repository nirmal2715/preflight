import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { WorldState } from './world';

/**
 * The persistent world: copper context strands pour into a glass gyro core (a
 * clear orb with a molten heart, held in three gimbal rings) and leave as one
 * bright beam. It lives behind every page. The director hands it
 * a target state; the scene eases toward it, so changes in scroll position or
 * page read as camera moves rather than cuts.
 */

export type FlightScene = {
  setState(state: WorldState, options?: { glide?: boolean; instant?: boolean }): void;
  setPointer(x: number, y: number): void;
  setActive(active: boolean): void;
  destroy(): void;
};

type Options = {
  /** Animate continuously. When false, the scene renders still frames on demand. */
  animate: boolean;
  initial: WorldState;
  onReady?: () => void;
};

const palette = {
  ivory: '#f8f5ee',
  night: '#1b1715',
  brick: '#9b422e',
  brickDeep: '#783221',
  copper: '#c47642',
  hot: '#d26828',
  ember: '#fc8a37',
  amber: '#ffb948',
  gold: '#ffe3a0',
  spark: '#fffce8',
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

// Shared path functions. Input strands fan in from the left and plunge into the
// orb; survivors leave its far side as a slightly dispersed beam.
const pathChunk = /* glsl */ `
uniform float uTime;
uniform float uFlowTime;
uniform float uSpread;
uniform float uChaos;
uniform float uGroups;
const vec3 ENTRY = vec3(-0.3, 0.26, 0.0);
const vec3 EXIT = vec3(0.3, 0.26, 0.0);

vec3 inputPath(float t, vec4 p, float g) {
  float dist = 15.5 * pow(1.0 - t, 1.25);
  float fan = pow(smoothstep(0.0, 7.0, dist), 0.85);
  float sway = smoothstep(0.0, 5.0, dist) * uChaos;
  float lane = mix(p.x, g * 1.7 + p.x * 0.14, uGroups);
  float depth = mix(p.y, p.y * 0.3, uGroups);
  float y = ENTRY.y + lane * uSpread * fan + sin(dist * p.w * 0.35 + uTime * 1.05 + p.z) * 0.3 * sway;
  float z = ENTRY.z + depth * uSpread * fan + cos(dist * p.w * 0.26 + uTime * 0.8 + p.z) * 0.22 * sway;
  return vec3(ENTRY.x - dist, y, z);
}

vec3 beamPath(float t, float lane) {
  float dist = 16.5 * pow(t, 1.2);
  return vec3(EXIT.x + dist, EXIT.y + dist * 0.032 + lane * 0.004 * dist, lane * 0.003 * dist);
}
`;

const strandVertex = /* glsl */ `
${pathChunk}
attribute float aT;
attribute vec2 aRing;
attribute vec4 aParams;
attribute vec2 aKind;
attribute float aGroup;
uniform float uThick;
varying float vT;
varying float vPhase;
varying float vBeam;
varying float vLane;
varying float vRim;

vec3 centerAt(float t) {
  return aKind.x > 0.5 ? beamPath(t, aKind.y) : inputPath(t, aParams, aGroup);
}

void main() {
  vec3 c = centerAt(aT);
  vec3 tangent = normalize(centerAt(min(aT + 0.003, 1.0)) - centerAt(max(aT - 0.003, 0.0)));
  vec3 n = normalize(cross(tangent, vec3(0.0, 0.0, 1.0)));
  vec3 b = normalize(cross(tangent, n));
  float radius = aKind.x > 0.5 ? (abs(aKind.y) < 0.5 ? 0.034 : 0.018) : mix(0.016, 0.009, aT);
  vec3 normal = n * aRing.x + b * aRing.y;
  vec4 mv = modelViewMatrix * vec4(c + normal * radius * uThick, 1.0);
  vec3 viewNormal = normalize(normalMatrix * normal);
  vRim = abs(dot(viewNormal, normalize(-mv.xyz)));
  vT = aT;
  vPhase = aParams.z;
  vBeam = aKind.x;
  vLane = aKind.y;
  gl_Position = projectionMatrix * mv;
}
`;

const strandFragment = /* glsl */ `
uniform float uFlowTime;
uniform float uNight;
uniform float uAdd;
uniform float uBeam;
uniform float uIntro;
uniform vec3 uDayA;
uniform vec3 uDayB;
uniform vec3 uNightA;
uniform vec3 uNightB;
uniform vec3 uSpark;
varying float vT;
varying float vPhase;
varying float vBeam;
varying float vLane;
varying float vRim;

void main() {
  float q = fract(vT * 3.0 - uFlowTime * 0.55 + vPhase);
  float pulse = smoothstep(0.8, 0.97, q) * (1.0 - smoothstep(0.97, 1.0, q));
  vec3 day = mix(uDayA, uDayB, pulse);
  vec3 night = mix(uNightA, uNightB, pulse * 0.9 + 0.1);
  vec3 color = mix(day, night, uNight);
  float alpha = mix(0.42, 0.62, uNight) * (0.65 + pulse * 0.9);
  alpha *= smoothstep(0.0, 0.05, vT);
  if (vBeam > 0.5) {
    vec3 laneDay = vLane < -0.5 ? uDayB : (vLane > 0.5 ? uDayA : uDayA * 0.85);
    vec3 laneNight = vLane < -0.5 ? uNightB : (vLane > 0.5 ? uNightA : uSpark);
    color = mix(laneDay, laneNight, uNight);
    alpha = (abs(vLane) < 0.5 ? 0.95 : 0.55) * uBeam * smoothstep(1.0, 0.55, vT) * smoothstep(0.0, 0.015, vT);
  }
  alpha *= pow(vRim, 1.4) * uIntro;
  if (alpha < 0.002) discard;
  vec3 encoded = linearToOutputTexel(vec4(color, 1.0)).rgb;
  gl_FragColor = vec4(encoded * alpha, alpha * (1.0 - uAdd));
}
`;

const particleVertex = /* glsl */ `
${pathChunk}
attribute float aT;
attribute vec4 aParams;
attribute vec4 aSeed;
attribute vec3 aJitter;
attribute float aGroup;
uniform float uDensity;
uniform float uPixel;
uniform float uScale;
uniform float uNight;
varying float vAlpha;
varying float vBeam;
varying float vHot;

void main() {
  float survivor = aSeed.z;
  float u = fract(aT + uFlowTime * aSeed.x);
  vec3 p;
  float beam = 0.0;
  float t;
  if (survivor > 0.5 && u > 0.62) {
    t = (u - 0.62) / 0.38;
    p = beamPath(t, aJitter.z);
    beam = 1.0;
  } else {
    t = survivor > 0.5 ? u / 0.62 : u;
    p = inputPath(t, aParams, aGroup);
    p.yz += aJitter.xy * (0.02 + 0.1 * pow(1.0 - t, 2.0));
  }
  float alpha = smoothstep(0.0, 0.05, t);
  if (beam < 0.5) alpha *= 1.0 - smoothstep(0.93, 1.0, t) * (1.0 - survivor);
  else alpha *= smoothstep(1.0, 0.6, t);
  alpha *= step(aSeed.w, uDensity);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float size = aSeed.y * mix(1.0, 1.45, uNight) * (beam > 0.5 ? 1.35 : 1.0);
  gl_PointSize = size * uPixel * (uScale / -mv.z);
  gl_Position = projectionMatrix * mv;
  vAlpha = alpha;
  vBeam = beam;
  vHot = smoothstep(0.7, 1.0, t) * (1.0 - beam) + survivor * 0.5;
}
`;

const particleFragment = /* glsl */ `
uniform float uNight;
uniform float uAdd;
uniform float uIntro;
uniform vec3 uDayA;
uniform vec3 uDayB;
uniform vec3 uNightA;
uniform vec3 uNightB;
uniform vec3 uBeamDay;
uniform vec3 uBeamNight;
varying float vAlpha;
varying float vBeam;
varying float vHot;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float core = smoothstep(0.5, 0.0, d);
  float alpha = pow(core, mix(2.2, 1.5, uNight)) * vAlpha * uIntro;
  if (alpha < 0.003) discard;
  vec3 color = mix(mix(uDayA, uDayB, vHot), mix(uNightA, uNightB, vHot), uNight);
  if (vBeam > 0.5) color = mix(uBeamDay, uBeamNight, uNight);
  vec3 encoded = linearToOutputTexel(vec4(color, 1.0)).rgb;
  gl_FragColor = vec4(encoded * alpha, alpha * (1.0 - uAdd));
}
`;

// 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT).
const noiseChunk = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = 0.142857142857 * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

// The molten heart inside the orb: ridged noise veins of flame that drift
// upward, hotter where they face the camera, with a darker limb like the sun.
const heartVertex = /* glsl */ `
${noiseChunk}
uniform float uTime;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;

void main() {
  float d = snoise(position * 2.4 + vec3(0.0, -uTime * 0.5, uTime * 0.2));
  vec3 p = position + normal * d * 0.03;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vPos = position;
  vNormal = normalize(normalMatrix * normal);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

const heartFragment = /* glsl */ `
${noiseChunk}
uniform float uTime;
uniform float uFlow;
uniform float uNight;
uniform vec3 uCrust;
uniform vec3 uDeep;
uniform vec3 uEmber;
uniform vec3 uAmber;
uniform vec3 uSpark;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;

float ridge(vec3 p) { return 1.0 - abs(snoise(p)); }

void main() {
  vec3 n = normalize(vNormal);
  float facing = clamp(dot(n, normalize(vView)), 0.0, 1.0);
  vec3 q = vPos * 3.4;
  vec3 drift = vec3(0.0, -uTime * 0.42, uTime * 0.15);
  float warp = snoise(q * 0.55 + drift * 0.4);
  float veins = pow(ridge(q + drift + warp * 0.9), 7.0) * 0.85 + pow(ridge(q * 2.2 - drift * 1.5 + warp), 9.0) * 0.45;
  float body = 0.5 + 0.5 * snoise(q * 0.8 + drift * 0.3);
  float heat = 0.1 + body * 0.4 + veins + pow(facing, 2.2) * 0.42;
  heat *= 0.93 + 0.07 * sin(uFlow * 3.6);
  vec3 color = mix(uCrust, uDeep, smoothstep(0.0, 0.32, heat));
  color = mix(color, uEmber, smoothstep(0.28, 0.68, heat));
  color = mix(color, uAmber, smoothstep(0.62, 0.95, heat));
  color = mix(color, uSpark, smoothstep(0.95, 1.35, heat));
  color *= mix(0.5, 1.0, pow(facing, 0.55)) * mix(1.0, 1.3, uNight);
  color += uAmber * pow(1.0 - facing, 5.0) * 0.5;
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const backdropVertex = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const backdropFragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uWordCenter;
uniform vec2 uWordSize;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uReveal;
uniform float uWord;
uniform float uDusk;
uniform float uGlow;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uNight;
uniform vec3 uBrick;
uniform vec3 uEmber;
uniform vec3 uSkyTop;
uniform vec3 uSkyMid;
uniform vec3 uSkyLow;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uGroundDeep;
uniform vec3 uSun;
varying vec2 vPos;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 frag = gl_FragCoord.xy / uRes;
  vec2 d = frag - uCenter;
  d.x *= uRes.x / uRes.y;
  float r = length(d);
  float n = 1.0 - smoothstep(uReveal - 0.012, uReveal + 0.012, r);
  float edge = exp(-pow((r - uReveal) / 0.016, 2.0)) * smoothstep(0.0, 0.05, uReveal) * (1.0 - smoothstep(1.3, 1.7, uReveal));
  float dark = 1.0 - smoothstep(0.03, 0.35, dot(uBase, vec3(0.2126, 0.7152, 0.0722)));
  vec3 day = uBase * (1.0 - 0.03 * smoothstep(0.35, 1.2, r));
  float g = max(uGlow, 0.2);
  day = mix(day, uEmber, mix(0.16, 0.0, dark) * min(1.0, uGlow * 1.4) * exp(-r * r * 26.0 / (g * g)));
  day += uEmber * dark * (0.075 * exp(-r * r * 3.5) + 0.12 * exp(-r * r * 30.0 / (g * g)));
  vec3 night = uNight + uEmber * 0.075 * exp(-r * r * 3.5) + uEmber * 0.12 * exp(-r * r * 30.0);
  vec3 color = mix(day, night, n);

  // Golden hour: sky above a horizon a third of the way up, the sun at the core.
  float y = frag.y;
  float horizon = 0.333;
  vec3 sky = mix(uSkyLow, uSkyMid, smoothstep(horizon, 0.62, y));
  sky = mix(sky, uSkyTop, smoothstep(0.62, 1.0, y));
  sky = mix(uHorizon, sky, smoothstep(horizon, horizon + 0.07, y));
  vec3 ground = mix(uGroundDeep, uGround, smoothstep(0.0, horizon, y));
  vec3 dusk = y > horizon ? sky : ground;
  float sun = exp(-r * r * 22.0);
  dusk += uSun * sun * 0.9 * step(horizon - 0.004, y);
  color = mix(color, dusk, uDusk);

  vec2 wuv = (vPos - uWordCenter) / uWordSize + 0.5;
  float inside = step(0.0, wuv.x) * step(wuv.x, 1.0) * step(0.0, wuv.y) * step(wuv.y, 1.0);
  float mask = texture2D(uMap, wuv).r * inside * uWord;
  float wordDark = max(n, dark);
  vec3 word = mix(uBrick, uBrick * 0.42 + uEmber * 0.05, wordDark);
  color = mix(color, word, mask);
  color += uEmber * edge * 0.85;
  color += (hash(gl_FragCoord.xy + fract(uTime * 7.0) * 97.0) - 0.5) * 0.01;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

async function wordmark() {
  try {
    await document.fonts.load('650 200px "Instrument Sans"');
  } catch {
    // The system fallback still reads as a wordmark.
  }
  const text = 'PREFLIGHT';
  const size = 360;
  const font = `650 ${size}px "Instrument Sans", system-ui, sans-serif`;
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const tracking = -0.045 * size;
  if ('letterSpacing' in probe) (probe as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tracking}px`;
  const metrics = probe.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent;
  const descent = metrics.actualBoundingBoxDescent;
  const pad = 24;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight + pad * 2);
  canvas.height = Math.ceil(ascent + descent + pad * 2);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#000';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = font;
  if ('letterSpacing' in context) (context as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tracking}px`;
  context.fillStyle = '#fff';
  context.textBaseline = 'alphabetic';
  context.fillText(text, pad + metrics.actualBoundingBoxLeft, pad + ascent);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return { texture, aspect: canvas.width / canvas.height };
}

type StrandParams = { lane: number[]; group: number };

function strandGeometry(params: StrandParams[], segments: number, radial: number) {
  const lanes = [0, -1, 1];
  const strands = params.length + lanes.length;
  const vertices = strands * (segments + 1) * radial;
  const aT = new Float32Array(vertices);
  const aRing = new Float32Array(vertices * 2);
  const aParams = new Float32Array(vertices * 4);
  const aKind = new Float32Array(vertices * 2);
  const aGroup = new Float32Array(vertices);
  const indices: number[] = [];
  let vertex = 0;
  for (let s = 0; s < strands; s++) {
    const beam = s >= params.length;
    const p = beam ? [0, 0, Math.random() * 6, 6] : params[s].lane;
    const group = beam ? 0 : params[s].group;
    const base = vertex;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      for (let j = 0; j < radial; j++) {
        const angle = (j / radial) * Math.PI * 2;
        aT[vertex] = t;
        aRing.set([Math.cos(angle), Math.sin(angle)], vertex * 2);
        aParams.set(p, vertex * 4);
        aKind.set([beam ? 1 : 0, beam ? lanes[s - params.length] : 0], vertex * 2);
        aGroup[vertex] = group;
        vertex++;
      }
    }
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < radial; j++) {
        const a = base + i * radial + j;
        const b = base + i * radial + ((j + 1) % radial);
        const c = a + radial;
        const d = b + radial;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  geometry.setAttribute('aRing', new THREE.BufferAttribute(aRing, 2));
  geometry.setAttribute('aParams', new THREE.BufferAttribute(aParams, 4));
  geometry.setAttribute('aKind', new THREE.BufferAttribute(aKind, 2));
  geometry.setAttribute('aGroup', new THREE.BufferAttribute(aGroup, 1));
  geometry.setIndex(indices);
  return geometry;
}

function particleGeometry(params: StrandParams[], count: number) {
  const aT = new Float32Array(count);
  const aParams = new Float32Array(count * 4);
  const aSeed = new Float32Array(count * 4);
  const aJitter = new Float32Array(count * 3);
  const aGroup = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const survivor = i % 34 === 0 ? 1 : 0;
    const strand = params[Math.floor(Math.random() * params.length)];
    aT[i] = Math.random();
    aParams.set(strand.lane, i * 4);
    aGroup[i] = strand.group;
    aSeed.set([
      0.05 + Math.random() * 0.06,
      2.4 + Math.random() * 2.8,
      survivor,
      survivor ? Math.random() * 0.35 : Math.random(),
    ], i * 4);
    aJitter.set([(Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, [-1, 0, 0, 1][i % 4]], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  geometry.setAttribute('aParams', new THREE.BufferAttribute(aParams, 4));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 4));
  geometry.setAttribute('aJitter', new THREE.BufferAttribute(aJitter, 3));
  geometry.setAttribute('aGroup', new THREE.BufferAttribute(aGroup, 1));
  return geometry;
}

const color = (hex: string) => new THREE.Color(hex);
const srgb = (value: [number, number, number]) => new THREE.Color().setRGB(value[0], value[1], value[2], THREE.SRGBColorSpace);

function blended(material: THREE.ShaderMaterial) {
  material.transparent = true;
  material.depthWrite = false;
  material.blending = THREE.CustomBlending;
  material.blendEquation = THREE.AddEquation;
  material.blendSrc = THREE.OneFactor;
  material.blendDst = THREE.OneMinusSrcAlphaFactor;
  return material;
}

/** Eases every field of `current` toward `target` by factor k (0–1). */
function approach(current: WorldState, target: WorldState, k: number) {
  const step = (a: number, b: number) => a + (b - a) * k;
  current.cam = [step(current.cam[0], target.cam[0]), step(current.cam[1], target.cam[1]), step(current.cam[2], target.cam[2])];
  current.look = [step(current.look[0], target.look[0]), step(current.look[1], target.look[1]), step(current.look[2], target.look[2])];
  current.base = [step(current.base[0], target.base[0]), step(current.base[1], target.base[1]), step(current.base[2], target.base[2])];
  for (const key of ['fx', 'fy', 'scale', 'roll', 'flow', 'spread', 'chaos', 'density', 'beam', 'speed', 'groups', 'night', 'reveal', 'dusk', 'word', 'shards'] as const) {
    current[key] = step(current[key], target[key]);
  }
}

export async function createFlightScene(host: HTMLElement, options: Options): Promise<FlightScene | null> {
  // A fresh canvas per scene: a destroyed renderer leaves its context lost.
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  host.append(canvas);

  const word = await wordmark();
  const narrowQuery = window.matchMedia('(max-aspect-ratio: 4/5)');
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
  const strandCount = small ? 21 : 30;
  const particleCount = small ? 1500 : 3400;

  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setClearColor(palette.ivory, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.035).texture;
  scene.environment = environment;
  scene.environmentIntensity = 1;
  scene.environmentRotation.set(0.35, 2.1, 0);
  room.dispose();

  const key = new THREE.DirectionalLight('#ffe9d2', 1.6);
  key.position.set(3, 5, 4);
  scene.add(key, new THREE.AmbientLight('#fff4ea', 0.35));

  // Backdrop: the page colour, the night reveal, golden hour, and the wordmark the glass refracts.
  const backdropUniforms = {
    uMap: { value: word.texture },
    uWordCenter: { value: new THREE.Vector2() },
    uWordSize: { value: new THREE.Vector2(1, 1) },
    uRes: { value: new THREE.Vector2(1, 1) },
    uCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uReveal: { value: 0 },
    uWord: { value: 1 },
    uDusk: { value: 0 },
    uGlow: { value: 1 },
    uTime: { value: 0 },
    uBase: { value: color(palette.ivory) },
    uNight: { value: color(palette.night) },
    uBrick: { value: color(palette.brick) },
    uEmber: { value: color(palette.ember) },
    uSkyTop: { value: color('#f8f5ee') },
    uSkyMid: { value: color('#f7e7de') },
    uSkyLow: { value: color('#f9d3ac') },
    uHorizon: { value: color('#f6b77d') },
    uGround: { value: color('#4a3a30') },
    uGroundDeep: { value: color('#1b1715') },
    uSun: { value: color('#ffe3a0') },
  };
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 90),
    new THREE.ShaderMaterial({ uniforms: backdropUniforms, vertexShader: backdropVertex, fragmentShader: backdropFragment, depthWrite: false }),
  );
  backdrop.position.z = -4;
  backdrop.renderOrder = -1;
  scene.add(backdrop);

  // The gyro core: a clear glass orb holding a molten heart, inside three gimbal rings.
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    metalness: 0,
    roughness: 0.03,
    transmission: 1,
    thickness: 0.95,
    ior: 1.42,
    dispersion: 0.55,
    clearcoat: 0.7,
    clearcoatRoughness: 0.04,
    specularIntensity: 1,
    attenuationColor: new THREE.Color('#ffcf9e'),
    attenuationDistance: 3.2,
    iridescence: 0.12,
    iridescenceIOR: 1.25,
    envMapIntensity: 1,
  });
  const copper = new THREE.MeshPhysicalMaterial({ color: palette.copper, metalness: 1, roughness: 0.24, clearcoat: 0.5 });
  const ceramic = new THREE.MeshPhysicalMaterial({ color: palette.brick, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.1 });
  const enamel = new THREE.MeshPhysicalMaterial({ color: '#efe5d6', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  const ember = new THREE.MeshBasicMaterial({ color: palette.amber, toneMapped: false });

  const heartUniforms = {
    uTime: { value: 0 },
    uFlow: { value: 0 },
    uNight: { value: 0 },
    uCrust: { value: color('#3a160d') },
    uDeep: { value: color(palette.brickDeep) },
    uEmber: { value: color(palette.ember) },
    uAmber: { value: color(palette.amber) },
    uSpark: { value: color(palette.spark) },
  };
  const heart = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.39, small ? 12 : 20),
    new THREE.ShaderMaterial({ uniforms: heartUniforms, vertexShader: heartVertex, fragmentShader: heartFragment }),
  );
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.9, small ? 72 : 112, small ? 48 : 80), glass);

  const ringSegments = small ? 160 : 240;
  const ring = (radius: number, tube: number, material: THREE.Material) =>
    new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 20, ringSegments), material);

  // Outer dial: an enamel ring with copper ticks, turning slowly like a heading bezel.
  const dial = new THREE.Group();
  dial.add(ring(1.5, 0.022, enamel));
  const tickCount = 72;
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 1, 0.014), copper, tickCount);
  const tick = new THREE.Object3D();
  for (let i = 0; i < tickCount; i++) {
    const angle = (i / tickCount) * Math.PI * 2;
    const major = i % 6 === 0;
    const length = major ? 0.15 : 0.065;
    const radius = 1.55 + length / 2;
    tick.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    tick.rotation.set(0, 0, angle - Math.PI / 2);
    tick.scale.set(major ? 1.5 : 1, length, major ? 1.5 : 1);
    tick.updateMatrix();
    ticks.setMatrixAt(i, tick.matrix);
  }
  dial.add(ticks);

  // Middle gimbal: brick ceramic, carrying an ember bead around the orb.
  const gimbal = new THREE.Group();
  gimbal.add(ring(1.28, 0.05, ceramic));
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 20), ember);
  bead.position.set(1.28, 0, 0);
  gimbal.add(bead);

  // Inner gimbal: a fine polished copper hoop.
  const hoop = new THREE.Group();
  hoop.add(ring(1.1, 0.026, copper));

  const tilt = new THREE.Group();
  tilt.add(heart, orb, dial, gimbal, hoop);
  const core = new THREE.Group();
  core.add(tilt);
  scene.add(core);

  // Floating objects around the core.
  const shardGlass = glass.clone();
  shardGlass.thickness = 0.5;
  shardGlass.attenuationColor = new THREE.Color('#fbe4d2');
  shardGlass.attenuationDistance = 6;
  const shards = [
    { mesh: new THREE.Mesh(new THREE.SphereGeometry(0.22, 48, 32), copper), base: new THREE.Vector3(-2.3, 1.7, -1.2), depth: 0.6, spin: new THREE.Vector3(0, 0.3, 0) },
    { mesh: new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), shardGlass), base: new THREE.Vector3(0.45, -1.62, 1.0), depth: 1.1, spin: new THREE.Vector3(0.25, 0.4, 0.1) },
    { mesh: new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.34, 8, 24), ceramic), base: new THREE.Vector3(2.55, 1.85, -1.7), depth: 0.45, spin: new THREE.Vector3(0.35, 0.2, 0.25) },
    { mesh: new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 24), copper), base: new THREE.Vector3(-1.45, -0.72, 1.3), depth: 1.3, spin: new THREE.Vector3(0, 0.5, 0) },
    { mesh: new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.4, 0.4, 4, 0.08), shardGlass), base: new THREE.Vector3(-4.1, 1.05, -2.4), depth: 0.35, spin: new THREE.Vector3(0.2, 0.3, 0.15) },
    { mesh: new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), ember), base: new THREE.Vector3(1.35, 1.5, 1.4), depth: 1.4, spin: new THREE.Vector3() },
    { mesh: new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), copper), base: new THREE.Vector3(-0.9, 2.0, -2.6), depth: 0.3, spin: new THREE.Vector3(0.4, 0.1, 0.3) },
  ].map((shard, index) => ({ ...shard, phase: index * 1.37 }));
  shards.forEach(({ mesh }) => scene.add(mesh));

  // Strands and token particles share one rig so the whole flow can turn.
  const params: StrandParams[] = Array.from({ length: strandCount }, (_, i) => {
    const lane = (i / (strandCount - 1)) * 2 - 1;
    return {
      lane: [lane * 1.9 + (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 2.6, Math.random() * Math.PI * 2, 3 + Math.random() * 6],
      group: lane < -0.34 ? -1 : lane > 0.34 ? 1 : 0,
    };
  });
  const shared = {
    uTime: { value: 0 },
    uFlowTime: { value: 0 },
    uSpread: { value: 1 },
    uChaos: { value: 0.55 },
    uGroups: { value: 0 },
    uNight: { value: 0 },
    uAdd: { value: 0 },
    uIntro: { value: options.animate ? 0 : 1 },
  };
  const strandMaterial = blended(new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uThick: { value: 1 },
      uBeam: { value: 0.55 },
      uDayA: { value: color(palette.brick) },
      uDayB: { value: color(palette.hot) },
      uNightA: { value: color(palette.copper) },
      uNightB: { value: color(palette.gold) },
      uSpark: { value: color(palette.spark) },
    },
    vertexShader: strandVertex,
    fragmentShader: strandFragment,
  }));
  const strands = new THREE.Mesh(strandGeometry(params, small ? 110 : 150, 6), strandMaterial);
  strands.frustumCulled = false;

  const particleMaterial = blended(new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uDensity: { value: 0.52 },
      uPixel: { value: pixelRatio },
      uScale: { value: 11 },
      uDayA: { value: color(palette.brick) },
      uDayB: { value: color(palette.hot) },
      uNightA: { value: color(palette.ember) },
      uNightB: { value: color(palette.gold) },
      uBeamDay: { value: color(palette.brickDeep) },
      uBeamNight: { value: color(palette.spark) },
    },
    vertexShader: particleVertex,
    fragmentShader: particleFragment,
  }));
  const particles = new THREE.Points(particleGeometry(params, particleCount), particleMaterial);
  particles.frustumCulled = false;

  const rig = new THREE.Group();
  rig.add(strands, particles);
  scene.add(rig);

  // Layout.
  let width = 1;
  let height = 1;
  let zBase = 11;
  let narrow = narrowQuery.matches;
  let visibleHeight = 1;
  const resolution = new THREE.Vector2();

  function layout() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    narrow = narrowQuery.matches || width / height < 0.8;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(resolution);
    backdropUniforms.uRes.value.copy(resolution);
    particleMaterial.uniforms.uPixel.value = pixelRatio;
    const aspect = width / height;
    camera.aspect = aspect;
    zBase = Math.max(11, 8.6 / aspect);
    particleMaterial.uniforms.uScale.value = zBase;
    const planeDistance = zBase + 4;
    visibleHeight = 2 * planeDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visibleWidth = visibleHeight * aspect;
    const wordWidth = Math.min(visibleWidth * 0.9, visibleHeight * 1.85);
    backdropUniforms.uWordSize.value.set(wordWidth, wordWidth / word.aspect);
    const coreFraction = narrow ? 0.4 : 0.47;
    const wordFraction = narrow ? 0.27 : 0.355;
    backdropUniforms.uWordCenter.value.set(0, (coreFraction - wordFraction) * visibleHeight + 0.1);
    const spread = narrow ? 0.55 : Math.min(1, aspect / 1.6);
    shards.forEach(shard => (shard.mesh.userData.spread = spread));
  }

  // State.
  const current: WorldState = structuredClone(options.initial);
  let target: WorldState = structuredClone(options.initial);
  let glideUntil = 0;
  const pointer = new THREE.Vector2();
  const pointerTarget = new THREE.Vector2();
  let active = true;
  let raf = 0;
  let last = performance.now();
  let clock = options.animate ? 0 : 2.4;
  let flowTime = options.animate ? 0 : 1.2;
  let introStart = performance.now();
  let frames = 0;
  let slowFrames = 0;
  const look = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const baseColor = new THREE.Color();

  function update(dt: number) {
    if (options.animate) {
      clock += dt;
      const rate = performance.now() < glideUntil ? 2 : 4.5;
      approach(current, target, 1 - Math.exp(-dt * rate));
      pointer.lerp(pointerTarget, 1 - Math.exp(-dt * 3.5));
    } else {
      approach(current, target, 1);
    }
    const s = current;
    flowTime += dt * s.speed;
    const intro = options.animate ? easeOutExpo(clamp01((performance.now() - introStart) / 1800)) : 1;

    shared.uTime.value = clock;
    shared.uFlowTime.value = flowTime;
    shared.uSpread.value = s.spread;
    shared.uChaos.value = s.chaos;
    shared.uGroups.value = s.groups;
    shared.uNight.value = s.night;
    shared.uAdd.value = s.night;
    shared.uIntro.value = intro;
    strandMaterial.uniforms.uBeam.value = s.beam;
    strandMaterial.uniforms.uThick.value = mix(1, 1.5, s.night) / Math.max(0.45, Math.sqrt(s.scale));
    particleMaterial.uniforms.uDensity.value = s.density;
    backdropUniforms.uTime.value = clock;
    backdropUniforms.uReveal.value = s.reveal;
    backdropUniforms.uDusk.value = s.dusk;
    backdropUniforms.uGlow.value = s.scale;
    backdropUniforms.uWord.value = s.word * clamp01(intro * 1.3);
    baseColor.copy(srgb(s.base));
    backdropUniforms.uBase.value.copy(baseColor);
    renderer.setClearColor(baseColor, 1);
    scene.environmentIntensity = mix(1, 0.62, s.night);

    camera.position.set(s.cam[0] + pointer.x * 0.28, s.cam[1] + pointer.y * 0.18, s.cam[2] * zBase);
    look.set(s.look[0], s.look[1], s.look[2]);
    camera.lookAt(look);
    camera.setViewOffset(width, height, (0.5 - s.fx) * width, (0.5 - s.fy) * height, width, height);
    camera.updateProjectionMatrix();

    const scale = s.scale * (0.55 + 0.45 * intro);
    // The core sits where the strands converge, wherever the flow is turned.
    const bob = Math.sin(clock * 0.6) * 0.04;
    core.position.set(-Math.sin(s.flow) * 0.26 * scale, Math.cos(s.flow) * 0.26 * scale + bob * s.scale, 0);
    core.scale.setScalar(scale);
    tilt.rotation.set(
      0.32 + pointer.y * 0.16 + Math.sin(clock * 0.31) * 0.04,
      -0.42 + pointer.x * 0.3 + Math.sin(clock * 0.22) * 0.08,
      s.roll * 0.6 + Math.sin(clock * 0.27) * 0.02,
    );
    // The rings open out of the orb on arrival, then keep turning like a gyro.
    const open = easeOutExpo(clamp01(intro * 1.15));
    const unwind = (1 - open) * 3.2;
    dial.rotation.set(0.12, 0.1, clock * 0.06 + unwind * 0.4);
    dial.scale.setScalar(mix(0.62, 1, open));
    gimbal.rotation.set(1.15 - unwind * 0.3, clock * 0.32 + unwind, 0.35);
    gimbal.scale.setScalar(mix(0.7, 1, open));
    hoop.rotation.set(clock * 0.45 + 0.6 + unwind * 0.8, 0.95, -0.25);
    hoop.scale.setScalar(mix(0.8, 1, open));
    heart.scale.setScalar(mix(0.2, 1, easeOutExpo(clamp01(intro * 1.4))) * (1 + Math.sin(clock * 1.7) * 0.015));
    heartUniforms.uTime.value = clock;
    heartUniforms.uFlow.value = flowTime;
    heartUniforms.uNight.value = s.night;
    rig.scale.setScalar(scale);
    rig.rotation.z = s.flow;

    shards.forEach((shard, index) => {
      const spread = (shard.mesh.userData.spread as number) ?? 1;
      const drift = 1 + s.night * 0.35;
      const appear = options.animate ? easeOutExpo(clamp01((performance.now() - introStart - 250 - index * 90) / 1500)) : 1;
      const reach = mix(0.55, 1, clamp01(s.shards));
      shard.mesh.position.set(
        (shard.base.x * spread * drift + pointer.x * shard.depth * 0.3) * reach,
        (shard.base.y * drift + Math.sin(clock * 0.55 + shard.phase) * 0.1 + pointer.y * shard.depth * 0.2) * reach,
        shard.base.z,
      );
      shard.mesh.rotation.x += shard.spin.x * dt;
      shard.mesh.rotation.y += shard.spin.y * dt;
      shard.mesh.rotation.z += shard.spin.z * dt;
      shard.mesh.scale.setScalar(Math.max(0.001, appear * mix(1, 0.7, s.night) * Math.min(1.2, s.shards)));
      shard.mesh.visible = s.shards > 0.02;
    });

    projected.copy(core.position).project(camera);
    backdropUniforms.uCenter.value.set((projected.x + 1) / 2, (projected.y + 1) / 2);
  }

  function render() {
    renderer.render(scene, camera);
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    // Step the resolution down on devices that cannot keep up.
    frames++;
    if (dt > 0.026) slowFrames++;
    if (frames === 90) {
      if (slowFrames > 45 && pixelRatio > 1) {
        pixelRatio = Math.max(1, pixelRatio - 0.25);
        layout();
      }
      frames = 0;
      slowFrames = 0;
    }
  }

  function start() {
    if (raf || !options.animate || !active || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function renderStill() {
    if (options.animate) return;
    update(0);
    render();
  }

  layout();
  const observer = new ResizeObserver(() => {
    layout();
    renderStill();
  });
  observer.observe(host);
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);

  // Compile shaders before the first visible frame to avoid a hitch.
  update(0);
  await renderer.compileAsync(scene, camera).catch(() => undefined);
  introStart = performance.now();
  if (options.animate) start();
  else renderStill();
  options.onReady?.();

  return {
    setState(state, settings) {
      target = state;
      if (settings?.glide) glideUntil = performance.now() + 2000;
      if (settings?.instant) Object.assign(current, structuredClone(state));
      if (!options.animate) renderStill();
    },
    setPointer(x, y) {
      pointerTarget.set(x, y);
    },
    setActive(value) {
      active = value;
      if (value) start();
      else stop();
    },
    destroy() {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      scene.traverse(object => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach(item => item.dispose());
        else material?.dispose();
      });
      word.texture.dispose();
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
