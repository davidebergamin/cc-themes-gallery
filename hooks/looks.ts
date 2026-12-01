import type { ThemeSetArgs, ThemeColors, ThemeBackdropGlass } from 'claude-code'

import { makeColors } from './make-colors.js'
import { PALETTES, type Palette } from './palettes'
import { OFFICIAL, POSTERS, type OfficialScene } from './official'

// ---------- color helpers ----------

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]
const hex = (c: readonly number[]): `#${string}` =>
  `#${c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`

/** `a` moved toward `b` by `t` (0 = a, 1 = b). */
export const mix = (a: string, b: string, t: number): `#${string}` => {
  const x = rgb(a)
  const y = rgb(b)

  return hex(x.map((v, i) => v + ((y[i] ?? 0) - v) * t))
}
const lum = (h: string): number => {
  const [r, g, b] = rgb(h).map(v => {
    const s = v / 255

    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: string, b: string): number => {
  const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]

  return (hi + 0.05) / (lo + 0.05)
}
/** Moves `fg` toward `toward` until it reaches `ratio` on `bg`. */
const ensure = (fg: string, bg: string, ratio: number, toward: string): `#${string}` => {
  let c = fg as `#${string}`
  for (let t = 0.1; contrast(c, bg) < ratio && t <= 1; t += 0.1) {
    c = mix(fg, toward, t)
  }

  return c
}

// ---------- the scene ----------

export type SceneColors = {
  skyTop: string
  skyMid: string
  skyLow: string
  seaTop: string
  seaMid: string
  seaLow: string
  farHill: string
  farHillLit: string
  grass: string
  grassLit: string
  grassDark: string
  sand: string
  sandLit: string
  trunk: string
  sunCore: string
  sunGlow: string
  cloud: string
  cloudShade: string
  cloudOpacity: number
  bird: string
  sparkle: string
  isNight: boolean
}

export const scene = (c: SceneColors): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c.skyTop}"/>
    <stop offset="0.35" stop-color="${c.skyMid}"/>
    <stop offset="0.62" stop-color="${c.skyLow}"/>
  </linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c.seaTop}"/>
    <stop offset="0.35" stop-color="${c.seaMid}"/>
    <stop offset="1" stop-color="${c.seaLow}"/>
  </linearGradient>
  <radialGradient id="sun" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="${c.sunCore}"/>
    <stop offset="0.22" stop-color="${c.sunGlow}" stop-opacity="0.9"/>
    <stop offset="1" stop-color="${c.sunGlow}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="path" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c.sunGlow}" stop-opacity="0.7"/>
    <stop offset="1" stop-color="${c.sunGlow}" stop-opacity="0"/>
  </linearGradient>
</defs>
<style>
  .drift { animation: drift 90s linear infinite; }
  .drift2 { animation: drift 140s linear infinite; animation-delay: -60s; }
  .drift3 { animation: drift 110s linear infinite; animation-delay: -30s; }
  @keyframes drift { from { transform: translateX(-300px); } to { transform: translateX(1900px); } }
  .swell { animation: swell 7s ease-in-out infinite; }
  .swell2 { animation: swell 9s ease-in-out infinite; animation-delay: -3s; }
  @keyframes swell { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(-40px); } }
  .glint { animation: glint 5s ease-in-out infinite; }
  .glint2 { animation: glint 6.5s ease-in-out infinite; animation-delay: -2s; }
  @keyframes glint { 0%, 100% { opacity: 0.2; } 50% { opacity: 0.95; } }
  .sway { transform-box: fill-box; transform-origin: 50% 100%; animation: sway 6s ease-in-out infinite; }
  @keyframes sway { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
  .glow { transform-box: fill-box; transform-origin: center; animation: glow 8s ease-in-out infinite; }
  @keyframes glow { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.07); } }
  .gull { animation: gull 50s linear infinite; }
  @keyframes gull { from { transform: translate(-200px, 0px); } 50% { transform: translate(900px, -40px); } to { transform: translate(1900px, 10px); } }
  .twinkle { animation: glint 7s ease-in-out infinite; }
</style>

<rect width="1600" height="900" fill="url(#sky)"/>
${c.isNight ? `<g fill="${c.sparkle}">
  <circle class="twinkle" cx="120" cy="80" r="2"/><circle cx="310" cy="190" r="1.4"/><circle class="twinkle" cx="520" cy="60" r="1.6" style="animation-delay: -2s"/>
  <circle cx="760" cy="140" r="1.3"/><circle class="twinkle" cx="980" cy="70" r="2" style="animation-delay: -4s"/><circle cx="660" cy="250" r="1.2"/>
  <circle cx="1450" cy="320" r="1.5"/><circle cx="60" cy="380" r="1.2"/><circle class="twinkle" cx="880" cy="300" r="1.4" style="animation-delay: -5s"/>
  <circle cx="420" cy="330" r="1"/><circle cx="1550" cy="90" r="1.6"/>
</g>` : ''}
<circle class="glow" cx="1240" cy="170" r="200" fill="url(#sun)"/>
<circle cx="1240" cy="170" r="${c.isNight ? 38 : 50}" fill="${c.sunCore}"/>


${c.isNight ? '' : `<g class="gull" stroke="${c.bird}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <polyline points="0,230 10,222 20,230 30,222 40,230"/>
  <polyline points="60,262 67,256 74,262 81,256 88,262"/>
</g>`}

<polygon points="0,560 160,465 260,515 400,435 560,560" fill="${c.farHill}"/>
<polygon points="160,465 260,515 210,560 120,560" fill="${c.farHillLit}"/>
<polygon points="1040,560 1200,475 1310,520 1460,450 1600,515 1600,560" fill="${c.farHill}"/>
<polygon points="1310,520 1460,450 1420,560 1300,560" fill="${c.farHillLit}"/>

<rect x="0" y="560" width="1600" height="340" fill="url(#sea)"/>
<g fill="#ffffff" opacity="0.08">
  <polygon points="0,560 300,560 120,700"/><polygon points="300,560 700,560 450,760"/>
  <polygon points="700,560 1100,560 880,700"/><polygon points="1100,560 1600,560 1350,780"/>
  <polygon points="120,700 450,760 0,900"/><polygon points="880,700 1350,780 1100,900"/>
</g>
<polygon points="1215,560 1265,560 1340,900 1140,900" fill="url(#path)"/>

<g class="swell" fill="none" stroke="${c.sparkle}" stroke-width="3" stroke-linecap="round" opacity="0.55">
  <polyline points="80,610 140,602 200,610"/><polyline points="520,600 600,592 680,600"/>
  <polyline points="960,620 1030,612 1100,620"/><polyline points="1400,605 1460,598 1520,605"/>
</g>
<g class="swell2" fill="none" stroke="${c.sparkle}" stroke-width="4" stroke-linecap="round" opacity="0.5">
  <polyline points="260,690 350,680 440,690"/><polyline points="740,710 840,698 940,710"/>
  <polyline points="1380,700 1460,690 1540,700"/>
</g>

<g fill="${c.sparkle}">
  <polygon class="glint" points="1240,600 1254,607 1240,614 1226,607"/>
  <polygon class="glint2" points="1200,650 1211,655 1200,660 1189,655"/>
  <polygon class="glint" points="1290,700 1304,707 1290,714 1276,707" style="animation-delay: -3s"/>
  <polygon class="glint2" points="1230,760 1242,766 1230,772 1218,766" style="animation-delay: -1s"/>
  <polygon class="glint" points="420,640 430,645 420,650 410,645" style="animation-delay: -2s"/>
</g>

<g>
  <polygon points="-40,900 60,760 180,720 320,780 400,900" fill="${c.sand}"/>
  <polygon points="60,760 180,720 160,800" fill="${c.sandLit}"/>
  <polygon points="40,800 130,650 220,700 300,780 180,800" fill="${c.grass}"/>
  <polygon points="130,650 220,700 180,760" fill="${c.grassLit}"/>
  <polygon points="40,800 130,650 110,780" fill="${c.grassDark}"/>
  <polygon points="180,760 300,780 180,800" fill="${c.grassDark}"/>
  <g class="sway">
    <polygon points="248,760 258,760 250,560 244,560" fill="${c.trunk}"/>
    <polygon points="248,560 330,590 300,600" fill="${c.grass}"/>
    <polygon points="248,560 170,585 200,598" fill="${c.grassLit}"/>
    <polygon points="248,560 300,520 290,545" fill="${c.grassLit}"/>
    <polygon points="248,560 200,520 214,548" fill="${c.grassDark}"/>
    <polygon points="248,560 260,600 240,610" fill="${c.grass}"/>
  </g>
</g>

<g>
  <polygon points="1360,900 1450,800 1560,770 1660,820 1660,900" fill="${c.sand}"/>
  <polygon points="1430,820 1510,700 1600,740 1640,820" fill="${c.grass}"/>
  <polygon points="1510,700 1600,740 1560,790" fill="${c.grassLit}"/>
  <polygon points="1430,820 1510,700 1490,810" fill="${c.grassDark}"/>
</g>
</svg>`


// ---------- the hand-tuned default: Matcha Zen Lagoon ----------

const LAGOON_SCENE: SceneColors = {
  skyTop: '#7fb8b0', skyMid: '#bfdcd2', skyLow: '#eef3e6',
  seaTop: '#2e7c78', seaMid: '#4f9a90', seaLow: '#a9cfc2',
  farHill: '#7a9a6a', farHillLit: '#97b585',
  grass: '#5f9a3e', grassLit: '#8cbf6a', grassDark: '#4e7c2e',
  sand: '#e8dcb8', sandLit: '#f1e8cc', trunk: '#8f5f32',
  sunCore: '#fffef4', sunGlow: '#fbf3d6',
  cloud: '#ffffff', cloudShade: '#dbe8df', cloudOpacity: 0.95,
  bird: '#354029', sparkle: '#ffffff', isNight: false,
}

const SOUND: ThemeSetArgs['sound'] = {
  ambience: {
    layers: [
      // the sea breathing in and out
      { wave: 'pink', drone: true, gain: 0.22, filter: { type: 'lowpass', hz: 500, to: 1400 }, tremolo: { hz: 0.12, depth: 0.6 } },
      { wave: 'sine', notes: ['C3', 'G3'], drone: true, gain: 0.06, filter: { type: 'lowpass', hz: 500 } },
      // sparse marimba-like notes, C major pentatonic
      { wave: 'bell', notes: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'], scatter: 0.08, gain: 0.08, release: 2 },
    ],
    reverb: 0.5,
  },
  cues: {
    send: { layers: [{ wave: 'triangle', notes: ['G5', 'C6'], step: 0.06, release: 0.18, gain: 0.18 }] },
    tool: { layers: [{ wave: 'sine', notes: ['A6'], release: 0.06, gain: 0.08 }] },
    done: { layers: [{ wave: 'bell', notes: ['C5', 'E5', 'G5', 'C6'], step: 0.07, release: 1, gain: 0.22 }], reverb: 0.5 },
    ask: { layers: [{ wave: 'triangle', notes: ['E5', 'A5'], step: 0.1, release: 0.25, gain: 0.18 }] },
    error: { layers: [{ wave: 'sine', notes: ['E4', 'C4'], step: 0.14, release: 0.35, gain: 0.18 }] },
    compact: { layers: [{ wave: 'white', release: 0.8, attack: 0.3, gain: 0.12, filter: { type: 'lowpass', hz: 600, to: 2500 } }] },
    click: { layers: [{ wave: 'bell', notes: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'], release: 0.6, gain: 0.15 }] },
  },
}

// ---------- palette themes ----------

type Seeds = {
  name: string
  base: 'light' | 'dark'
  accent: string
  text: string
  success: string
  error: string
  warning: string
  purple: string
  s0: string
  s1: string
  s2: string
  textSecondary: string
  textMuted: string
  scene: SceneColors
}

const LAGOON: Seeds = {
  name: 'Matcha Zen Lagoon',
  base: 'light',
  accent: '#2e7c78',
  text: '#2a3320',
  success: '#4e8c2e',
  error: '#c2452a',
  warning: '#927000',
  purple: '#7e5ba6',
  s0: '#e9efe0',
  s1: '#f1f5ea',
  s2: '#fafcf6',
  textSecondary: '#46523a',
  textMuted: '#5a6a4b',
  scene: LAGOON_SCENE,
}

const fromPalette = (p: Palette, deepen = 0): Seeds => {
  const isDark = p.base === 'dark'
  const away = isDark ? '#000000' : '#ffffff'
  // `deepen` pushes the surfaces away from the text when a palette's own
  // background is too close to it for the desktop's contrast check.
  let s0: string
  let s1: string
  let s2: string
  if (p.bg !== undefined) {
    // The palette names its own canvas and card colors.
    const [lo, hi] = lum(p.bg) <= lum(p.userBg) ? [p.bg, p.userBg] : [p.userBg, p.bg]
    s0 = mix(lo, away, deepen)
    s2 = mix(hi, away, deepen)
    s1 = mix(s0, s2, 0.5)
  } else {
    const base = mix(p.userBg, away, deepen)
    s0 = isDark ? mix(base, '#000000', 0.35) : base
    s1 = isDark ? mix(base, '#000000', 0.15) : mix(base, '#ffffff', 0.5)
    s2 = isDark ? base : mix(base, '#ffffff', 0.85)
  }
  const text = ensure(p.text, isDark ? s2 : s0, 7 + deepen * 8, isDark ? '#ffffff' : '#000000')
  const textSecondary = ensure(mix(text, s0, 0.18), isDark ? s2 : s0, 5.5, text)
  const textMuted = ensure(mix(text, s0, 0.32), isDark ? s2 : s0, 4.6, text)

  const scene: SceneColors = isDark
    ? {
        skyTop: mix(s0, '#000000', 0.4), skyMid: mix(p.accent, s0, 0.82), skyLow: mix(p.accent, s0, 0.6),
        seaTop: mix(p.accent, s0, 0.55), seaMid: mix(p.accent, s0, 0.7), seaLow: mix(p.accent, s0, 0.45),
        farHill: mix(p.success, s0, 0.75), farHillLit: mix(p.success, s0, 0.65),
        grass: mix(p.success, s0, 0.5), grassLit: mix(p.success, s0, 0.3), grassDark: mix(p.success, s0, 0.68),
        sand: mix(p.warning, s0, 0.65), sandLit: mix(p.warning, s0, 0.5), trunk: mix(p.warning, s0, 0.75),
        sunCore: mix(p.text, '#ffffff', 0.4), sunGlow: mix(p.accent, s0, 0.3),
        cloud: mix(s2, p.text, 0.2), cloudShade: mix(s2, p.text, 0.08), cloudOpacity: 0.55,
        bird: p.text, sparkle: mix(p.text, '#ffffff', 0.3), isNight: true,
      }
    : {
        skyTop: mix(p.accent, '#ffffff', 0.3), skyMid: mix(p.accent, '#ffffff', 0.62), skyLow: mix(s0, '#ffffff', 0.5),
        seaTop: p.accent, seaMid: mix(p.accent, '#ffffff', 0.25), seaLow: mix(p.accent, '#ffffff', 0.6),
        farHill: mix(p.success, '#ffffff', 0.35), farHillLit: mix(p.success, '#ffffff', 0.5),
        grass: p.success, grassLit: mix(p.success, '#ffffff', 0.3), grassDark: mix(p.success, '#000000', 0.2),
        sand: mix(p.warning, '#ffffff', 0.65), sandLit: mix(p.warning, '#ffffff', 0.8), trunk: mix(p.warning, '#000000', 0.35),
        sunCore: '#fffef4', sunGlow: mix(p.warning, '#ffffff', 0.75),
        cloud: '#ffffff', cloudShade: mix(p.accent, '#ffffff', 0.82), cloudOpacity: 0.95,
        bird: p.text, sparkle: '#ffffff', isNight: false,
      }

  return {
    name: p.name, base: p.base, accent: p.accent, text,
    success: p.success, error: p.error, warning: p.warning, purple: p.purple,
    s0, s1, s2, textSecondary, textMuted, scene,
  }
}

type Built = { args: ThemeSetArgs; seeds: Seeds; problems: readonly string[] }

/** A palette theme with no picture of its own: a soft wash of its own colors behind the app. */
const groundFor = (s: Seeds) => {
  const isDark = s.base === 'dark'
  const page = isDark ? s.s0 : s.s2

  return {
    angle: 160,
    stops: [mix(page, s.accent, isDark ? 0.16 : 0.12), page, page, mix(page, s.purple, isDark ? 0.12 : 0.1)] as `#${string}`[],
  }
}

const buildPalette = (slug: string, s: Seeds, withScene: boolean): Built => {
  const isDark = s.base === 'dark'
  const made = makeColors({
    label: s.name,
    only: s.base,
    roles: { accent: s.accent, danger: s.error, success: s.success, warning: s.warning, pro: s.purple },
    [s.base]: {
      gray: {
        anchors: {
          'surface-0': s.s0,
          'surface-1': s.s1,
          'surface-2': s.s2,
          'text-primary': s.text,
          'text-secondary': s.textSecondary,
          'text-muted': s.textMuted,
        },
      },
      git: { added: s.success, removed: s.error },
    },
  })

  return {
    seeds: s,
    problems: made.problems,
    args: {
      colors: made.theme as ThemeColors,
      overrideColorScheme: s.base,
      backdrop: withScene
        ? {
            scene: slug,
            glass: { blur: 24, tint: isDark ? s.s0 : mix(s.s0, '#ffffff', 0.4), opacity: isDark ? 0.62 : 0.55 },
          }
        : { gradient: groundFor(s) },
      sound: SOUND,
    },
  }
}

const paints = (b: Built): boolean => !b.problems.some(line => line.startsWith("Desktop won't paint"))

// ---------- the catalog ----------

export type Source = 'My themes' | 'Original' | 'Anthropic scenes' | 'ccthemes' | 'White-label' | 'Claude Skins' | 'Base16' | 'Base24'
export const SOURCES: readonly Source[] = ['My themes', 'Original', 'Anthropic scenes', 'ccthemes', 'White-label', 'Claude Skins', 'Base16', 'Base24']

export type Entry = {
  slug: string
  name: string
  base: 'light' | 'dark'
  source: Source
  blurb?: string
}

type Maker =
  | { kind: 'palette'; seeds: (deepen: number) => Seeds; svg?: string; landscape?: boolean }
  | { kind: 'scene'; official: OfficialScene }

const makers = new Map<string, Maker>()
const entries: Entry[] = []

makers.set('lagoon', { kind: 'palette', seeds: () => LAGOON, landscape: true })
entries.push({ slug: 'lagoon', name: LAGOON.name, base: 'light', source: 'Original', blurb: 'Hand-tuned sage and teal lagoon' })

for (const o of OFFICIAL) {
  makers.set(o.id, { kind: 'scene', official: o })
  entries.push({ slug: o.id, name: o.title, base: o.window, source: 'Anthropic scenes', blurb: o.blurb })
}
for (const p of PALETTES) {
  if (makers.has(p.slug)) {
    continue
  }
  makers.set(p.slug, { kind: 'palette', seeds: deepen => fromPalette(p, deepen) })
  entries.push({ slug: p.slug, name: p.name, base: p.base, source: p.source as Source })
}

export const CATALOG: readonly Entry[] = entries
export const DEFAULT_SLUG = 'lagoon'

const built = new Map<string, Built>()

/** The same seeds with the three surfaces stepped clearly apart from the page color. */
const spaced = (s: Seeds): Seeds => {
  const isDark = s.base === 'dark'
  const toward = isDark ? '#ffffff' : '#000000'
  // In both modes surface-0 is the darkest and each later one as light or lighter.
  const s0 = isDark ? s.s0 : mix(s.s2, toward, 0.08)
  const s2 = isDark ? mix(s.s0, '#ffffff', 0.09) : s.s2
  const s1 = mix(s0, s2, 0.5)

  return { ...s, s0, s1, s2 }
}

const paletteBuilt = (slug: string): Built | undefined => {
  const hit = built.get(slug)
  if (hit !== undefined) {
    return hit
  }
  const maker = makers.get(slug)
  if (maker?.kind !== 'palette') {
    return undefined
  }
  // Try the palette as it is, then with its surfaces pushed further apart,
  // until the desktop would paint it.
  let b: Built | undefined
  for (let deepen = 0; deepen <= 0.9 && (b === undefined || !paints(b)); deepen += 0.15) {
    for (const spread of [false, true]) {
      try {
        b = buildPalette(slug, spread ? spaced(maker.seeds(deepen)) : maker.seeds(deepen), maker.landscape === true || maker.svg !== undefined)
        break
      } catch {
        // makeColors refuses surfaces that land out of order: try spacing them.
      }
    }
  }
  if (b === undefined) {
    return undefined
  }
  built.set(slug, b)

  return b
}

/** What `$.theme.set` takes for a theme. */
export const argsFor = (slug: string): ThemeSetArgs | undefined => {
  const maker = makers.get(slug)
  if (maker === undefined) {
    return undefined
  }
  if (maker.kind === 'scene') {
    return { backdrop: { scene: slug, glass: maker.official.glass }, overrideColorScheme: maker.official.window }
  }

  return paletteBuilt(slug)?.args
}

const officialSvg = new Map<string, string>()
const official = (o: OfficialScene): string => {
  let svg = officialSvg.get(o.id)
  if (svg === undefined) {
    svg = o.scene()
    officialSvg.set(o.id, svg)
  }

  return svg
}

/** The full backdrop SVG for a theme. */
export const sceneFor = (slug: string): string | undefined => {
  const maker = makers.get(slug)
  if (maker === undefined) {
    return undefined
  }
  if (maker.kind === 'scene') {
    return official(maker.official)
  }
  const b = paletteBuilt(slug)

  if (b === undefined) {
    return undefined
  }

  return maker.svg ?? (maker.landscape === true ? scene(b.seeds.scene) : undefined)
}

// ---------- previews ----------

/** A palette theme at a glance: its lagoon on top, then a code sample and swatches in its own colors. */
const palettePreview = (slug: string, s: Seeds, landscape: boolean): string => {
  const c = s.scene
  const isDark = s.base === 'dark'
  const id = `p-${slug}`
  const panel = isDark ? s.s0 : s.s2
  const line = isDark ? s.s1 : s.s1
  // A short "code" sample in the theme's own colors: what tells two palettes apart.
  const tok = (x: number, y: number, w: number, color: string) => `<rect x="${x}" y="${y}" width="${w}" height="5" rx="2.5" fill="${color}"/>`
  const code = [
    tok(14, 92, 22, s.purple) + tok(40, 92, 34, s.accent) + tok(78, 92, 12, s.text) + tok(94, 92, 40, s.success),
    tok(22, 103, 28, s.accent) + tok(54, 103, 10, s.text) + tok(68, 103, 18, s.warning) + tok(90, 103, 46, s.textSecondary),
    tok(22, 114, 18, s.purple) + tok(44, 114, 54, s.success) + tok(102, 114, 14, s.error),
    tok(14, 125, 10, s.textMuted) + tok(28, 125, 64, s.textMuted),
  ].join('')
  const sw = [s.accent, s.success, s.warning, s.error, s.purple, s.text]
    .map((color, i) => `<rect x="${158 + i * 13}" y="${92 + 0}" width="10" height="38" rx="3" fill="${color}"/>`)
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150">
<defs>
<linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.skyTop}"/><stop offset="1" stop-color="${c.skyLow}"/></linearGradient>
<linearGradient id="${id}-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.seaTop}"/><stop offset="1" stop-color="${c.seaLow}"/></linearGradient>
<clipPath id="${id}-r"><rect width="240" height="150" rx="10"/></clipPath>
</defs>
<g clip-path="url(#${id}-r)">
${landscape ? landscapeTop(id, c) : washTop(id, s)}
<rect x="6" y="80" width="228" height="62" rx="8" fill="${panel}" opacity="0.96"/>
<rect x="6" y="80" width="228" height="62" rx="8" fill="none" stroke="${s.accent}" stroke-opacity="0.35"/>
<rect x="148" y="86" width="1" height="50" fill="${line}"/>
${code}
${sw}
</g>
</svg>`
}

/** The top of a preview for the lagoon: the scene itself, small. */
const landscapeTop = (id: string, c: SceneColors): string => `<rect width="240" height="150" fill="url(#${id}-sky)"/>
${c.isNight ? `<g fill="${c.sparkle}"><circle cx="30" cy="16" r="1"/><circle cx="76" cy="30" r="0.8"/><circle cx="120" cy="12" r="1.1"/><circle cx="160" cy="34" r="0.8"/><circle cx="214" cy="58" r="0.9"/><circle cx="100" cy="44" r="0.7"/></g>` : ''}
<circle cx="186" cy="30" r="22" fill="${c.sunGlow}" opacity="0.45"/>
<circle cx="186" cy="30" r="9" fill="${c.sunCore}"/>
<polygon points="0,66 26,48 44,56 70,40 102,66" fill="${c.farHill}"/>
<polygon points="26,48 44,56 36,66 18,66" fill="${c.farHillLit}"/>
<polygon points="150,66 178,50 196,58 222,44 240,54 240,66" fill="${c.farHill}"/>
<rect y="66" width="240" height="84" fill="url(#${id}-sea)"/>
<polygon points="0,84 18,70 36,74 54,84" fill="${c.grass}"/><polygon points="18,70 36,74 30,84" fill="${c.grassLit}"/>`

/** The top of a preview for a palette theme with no picture: the same wash of its colors the app shows behind it. */
const washTop = (id: string, s: Seeds): string => {
  const g = groundFor(s)
  const stops = g.stops.map((color, i) => `<stop offset="${i / (g.stops.length - 1)}" stop-color="${color}"/>`).join('')

  return `<defs><linearGradient id="${id}-w" x1="0.2" y1="0" x2="0.8" y2="1">${stops}</linearGradient></defs>
<rect width="240" height="150" fill="url(#${id}-w)"/>
<rect x="14" y="14" width="70" height="6" rx="3" fill="${s.text}" opacity="0.9"/>
<rect x="14" y="27" width="120" height="4" rx="2" fill="${s.textSecondary}" opacity="0.8"/>
<rect x="14" y="37" width="96" height="4" rx="2" fill="${s.textSecondary}" opacity="0.8"/>
<rect x="150" y="18" width="76" height="20" rx="8" fill="${s.accent}"/>
<rect x="14" y="52" width="46" height="14" rx="7" fill="${s.accent}" opacity="0.18"/>
<rect x="20" y="57" width="34" height="4" rx="2" fill="${s.accent}"/>`
}

const previews = new Map<string, string>()

/** A preview for any theme: Anthropic scenes as a mosaic of the scene, palettes as their colors. */
export const previewFor = (slug: string): string | undefined => {
  const hit = previews.get(slug)
  if (hit !== undefined) {
    return hit
  }
  const maker = makers.get(slug)
  if (maker === undefined) {
    return undefined
  }
  // A preview needs only the seeds, never the whole app palette, so drawing
  // a page of cards stays quick.
  const svg =
    maker.kind === 'scene'
      ? (POSTERS[maker.official.id] ?? official(maker.official))
      : maker.svg !== undefined && maker.svg.length <= 40000
        ? maker.svg
        : palettePreview(slug, built.get(slug)?.seeds ?? maker.seeds(0), maker.landscape === true)
  previews.set(slug, svg)

  return svg
}

export const allPaint = (): string[] =>
  CATALOG.filter(e => makers.get(e.slug)?.kind === 'palette')
    .filter(e => {
      const b = paletteBuilt(e.slug)

      return b === undefined || !paints(b)
    })
    .map(e => e.slug)

export type { ThemeBackdropGlass }

// ---------- the person's own themes ----------

/** A theme the person made (with Claude), as `save_theme` stores it. */
export type CustomTheme = {
  id: string
  name: string
  base: 'light' | 'dark'
  background: string
  surface?: string
  text: string
  accent: string
  success?: string
  warning?: string
  error?: string
  purple?: string
  blurb?: string
  /** An optional backdrop of its own: a whole SVG document. */
  svg?: string
}

export const customSlug = (id: string): string => `my-${id}`

const toPalette = (t: CustomTheme): Palette => {
  const isDark = t.base === 'dark'

  return {
    slug: customSlug(t.id),
    name: t.name,
    source: 'My themes',
    base: t.base,
    accent: t.accent,
    text: t.text,
    inactive: mix(t.text, t.background, 0.45),
    subtle: mix(t.text, t.background, 0.75),
    success: t.success ?? (isDark ? '#5fd38d' : '#2f8f4e'),
    warning: t.warning ?? (isDark ? '#f2c45a' : '#9a6b00'),
    error: t.error ?? (isDark ? '#f07178' : '#c2452a'),
    purple: t.purple ?? (isDark ? '#c792ea' : '#7e5ba6'),
    userBg: t.surface ?? mix(t.background, t.text, 0.06),
    bg: t.background,
  }
}

/**
 * Puts the person's themes at the head of the catalog, in place of any set
 * before, and returns the names of those the desktop could not paint.
 */
export const setCustom = (list: readonly CustomTheme[]): string[] => {
  for (let i = entries.length - 1; i >= 0; i--) {
    const one = entries[i]
    if (one !== undefined && one.source === 'My themes') {
      makers.delete(one.slug)
      built.delete(one.slug)
      previews.delete(one.slug)
      entries.splice(i, 1)
    }
  }
  const failed: string[] = []
  const mine: Entry[] = []
  for (const t of list) {
    const p = toPalette(t)
    makers.set(p.slug, { kind: 'palette', seeds: deepen => fromPalette(p, deepen), svg: t.svg })
    if (paletteBuilt(p.slug) === undefined) {
      makers.delete(p.slug)
      failed.push(t.name)
      continue
    }
    mine.push({ slug: p.slug, name: t.name, base: t.base, source: 'My themes', blurb: t.blurb })
  }
  entries.unshift(...mine)

  return failed
}

/** Whether the desktop would paint a new theme, checked before it is kept. */
export const checkCustom = (t: CustomTheme): boolean => {
  const p = toPalette(t)
  const probe = `probe-${t.id}`
  makers.set(probe, { kind: 'palette', seeds: deepen => fromPalette({ ...p, slug: probe }, deepen) })
  const ok = paletteBuilt(probe) !== undefined
  makers.delete(probe)
  built.delete(probe)

  return ok
}
