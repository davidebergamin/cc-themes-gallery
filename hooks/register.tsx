import type { EngineInterface, Register } from 'claude-code'

import {
  CATALOG,
  DEFAULT_SLUG,
  SOURCES,
  argsFor,
  checkCustom,
  customSlug,
  previewFor,
  sceneFor,
  setCustom,
  type CustomTheme,
  type Entry,
  type Source,
} from './looks'

// Theme Gallery: a theme picker for the Claude Code desktop app.
// Every theme here is a whole look: colors for the app, a backdrop scene and
// frosted-glass panels. Pick one in the "Themes" pane or with /themes.
//
// Sources: Anthropic's theme-examples scenes (Apache-2.0), and palettes from
// livlign/ccthemes, jakubkrzysztofsikora/claude-theme, basicScandal/claude-skins
// and tinted-theming/schemes (Base16/Base24) (all MIT), each turned into a lagoon look.

const PANE = 'cc-themes-gallery'
const TITLE = 'Theme Gallery'
// Themes are shown a page at a time: quick to draw, and light enough for the pane.
const PAGE_SIZE = 8

type Mode = 'all' | 'light' | 'dark'

// The chosen theme is kept in $.store across sessions and mirrored here for
// drawing; the filters live for the session.
let current = DEFAULT_SLUG
let mode: Mode = 'all'
let source: Source | 'all' = 'all'
let page = 0
let query = ''
let custom: CustomTheme[] = []

const HEX = /^#[0-9a-fA-F]{6}$/
const TOOL = 'save_theme'

/** Checks what the model sent; answers the problem in words, or the theme. */
const readTheme = (call: object): CustomTheme | string => {
  const input = call as Record<string, unknown>
  const str = (k: string) => (typeof input[k] === 'string' ? (input[k] as string).trim() : undefined)
  const name = str('name')
  if (name === undefined || name === '' || name.length > 40) {
    return 'name is required, 1 to 40 characters.'
  }
  const base = str('base')
  if (base !== 'light' && base !== 'dark') {
    return 'base must be "light" or "dark".'
  }
  const colors: Record<string, string | undefined> = {}
  for (const k of ['background', 'surface', 'text', 'accent', 'success', 'warning', 'error', 'purple']) {
    const v = str(k)
    if (v !== undefined && !HEX.test(v)) {
      return `${k} must be a six-digit hex color such as #1e1e2e.`
    }
    colors[k] = v?.toLowerCase()
  }
  if (colors.background === undefined || colors.text === undefined || colors.accent === undefined) {
    return 'background, text and accent are required.'
  }
  const svg = str('backdrop_svg')
  if (svg !== undefined) {
    if (!svg.startsWith('<svg') || svg.length > 131072) {
      return 'backdrop_svg must be one SVG document, starting with <svg, at most 131072 characters.'
    }
    if (/<image|<script|<foreignObject|href|url\(\s*['"]?(?:https?:|data:)|on[a-z]+\s*=/i.test(svg)) {
      return 'backdrop_svg must be pure vector: no images, scripts, links, external urls or event attributes.'
    }
  }
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'theme'

  return {
    id,
    name,
    base,
    background: colors.background,
    surface: colors.surface,
    text: colors.text,
    accent: colors.accent,
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
    purple: colors.purple,
    blurb: str('description')?.slice(0, 160),
    svg,
  }
}

const saveCustom = async ($: EngineInterface, list: CustomTheme[]) => {
  custom = list
  customKey = JSON.stringify(list)
  setCustom(custom)
  await $.store.set('custom', custom)
  redraw($)
}

// What this chat last read from the store, so a change made in another chat shows up here too.
let customKey = ''
let syncing = false

/**
 * Brings this chat in line with the store: the theme picked last (in any chat)
 * and the person's own themes. The store is shared by every chat; each chat
 * keeps its own copy in memory, so without this an open chat keeps the theme
 * it started with.
 */
const syncFromStore = async ($: EngineInterface): Promise<void> => {
  if (syncing) {
    return
  }
  syncing = true
  try {
    const kept = await $.store.get('custom')
    const key = JSON.stringify(Array.isArray(kept) ? kept : [])
    if (key !== customKey) {
      customKey = key
      custom = Array.isArray(kept) ? (kept as CustomTheme[]) : []
      setCustom(custom)
      redraw($)
    }
    const saved = await $.store.get('look')
    const slug = known(saved) ? saved : DEFAULT_SLUG
    if (slug !== current || !started) {
      started = true
      await apply($, slug)
    }
  } finally {
    syncing = false
  }
}
let started = false

const redraw = ($: EngineInterface) => $.ui.invalidate('ui.render')

/** Goes to a page and brings the pane back to its top. */
const goToPage = ($: EngineInterface, to: number) => {
  page = to
  redraw($)
  void $.ui.scroll({ in: PANE, to: 'start' }).catch(() => undefined)
}

/** A new filter or search starts the list again from the top. */
const resetList = ($: EngineInterface) => {
  page = 0
  void $.ui.scroll({ in: PANE, to: 'start' }).catch(() => undefined)
}
const known = (slug: unknown): slug is string => typeof slug === 'string' && CATALOG.some(one => one.slug === slug)
const entryOf = (slug: string): Entry => CATALOG.find(one => one.slug === slug) ?? (CATALOG[0] as Entry)

const matches = (one: Entry): boolean => {
  const q = query.trim().toLowerCase()

  return q === '' || one.name.toLowerCase().includes(q) || one.source.toLowerCase().includes(q)
}

const filtered = (): readonly Entry[] =>
  CATALOG.filter(one => (mode === 'all' || one.base === mode) && (source === 'all' || one.source === source) && matches(one))

async function apply($: EngineInterface, slug: string): Promise<string> {
  const args = argsFor(slug)
  if (args === undefined) {
    return `No theme called “${slug}”.`
  }
  let set
  try {
    set = await $.theme.set(args)
  } catch (error) {
    // An older build may not take sound: set the rest.
    $.ui.log(String(error))
    const { sound: _sound, ...rest } = args
    set = await $.theme.set(rest)
  }
  current = slug
  await $.store.set('look', slug)
  redraw($)
  // Show the reason only while nothing draws the theme; clear it once something does.
  $.ui.status(set.isDrawn ? undefined : set.reason)

  return `Theme: ${entryOf(slug).name}`
}

/** The theme `by` steps away from the current one, among those the filters show. */
const step = (by: number): string => {
  const list = filtered().length > 0 ? filtered() : CATALOG
  const at = list.findIndex(one => one.slug === current)
  const next = list[(at < 0 ? 0 : at + by + list.length) % list.length]

  return next?.slug ?? DEFAULT_SLUG
}

const random = (): string => {
  const list = filtered().filter(one => one.slug !== current)
  const pool = list.length > 0 ? list : CATALOG

  return pool[Math.floor(Math.random() * pool.length)]?.slug ?? DEFAULT_SLUG
}

const label = (one: Entry) => `${one.base === 'light' ? 'Light' : 'Dark'} · ${one.source}`

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'themes',
      description: 'Open the theme gallery, or switch theme: /themes <name> | next | prev | random',
      argumentHint: 'name | next | prev | random',
    })

    await $.tool.register({
      name: TOOL,
      description:
        "Save a color theme for the Claude Code desktop app into the person's Theme Gallery (section 'My themes') and apply it at once. " +
        'Use it when the person asks for a new theme, a look, a color scheme or a backdrop for Claude Code. ' +
        'Give six-digit hex colors: background (the page), text (main text, clearly readable on background), accent (buttons, links, highlights); ' +
        'optionally surface (cards, a little lighter than background in dark themes or a little darker in light ones), success, warning, error, purple. ' +
        'base says whether it is a light or a dark theme. ' +
        'Optionally give backdrop_svg: one whole SVG document drawn behind the conversation, with viewBox and preserveAspectRatio="xMidYMid slice", ' +
        'pure vector (no images, scripts, links or external urls), at most 131072 characters, slow CSS animation inside its own <style> allowed, ' +
        'subject kept at the edges and corners so the middle stays calm for text. ' +
        'Saving a theme with the same name replaces it. The person can browse and re-apply saved themes with /themes.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short name, 1 to 40 characters.' },
          description: { type: 'string', description: 'One line on the mood of the theme.' },
          base: { type: 'string', enum: ['light', 'dark'] },
          background: { type: 'string', description: 'Page color, #rrggbb.' },
          surface: { type: 'string', description: 'Card color, #rrggbb.' },
          text: { type: 'string', description: 'Main text color, #rrggbb.' },
          accent: { type: 'string', description: 'Accent color, #rrggbb.' },
          success: { type: 'string' },
          warning: { type: 'string' },
          error: { type: 'string' },
          purple: { type: 'string' },
          backdrop_svg: { type: 'string', description: 'Optional SVG document for the backdrop.' },
        },
        required: ['name', 'base', 'background', 'text', 'accent'],
      },
    })

    started = false
    await syncFromStore($)
    // Another chat may pick a theme or save one later: check every few seconds.
    $.clock.every(4000, () => {
      void syncFromStore($).catch(error => $.ui.log(String(error)))
    })

    if ((await $.store.get('gallery-intro-2')) !== true) {
      await $.store.set('gallery-intro-2', true)
      void $.ui.open({ id: PANE, title: TITLE })
    }

    return next(e)
  })

  // Each new turn in this chat also checks for a theme picked elsewhere.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      await syncFromStore($).catch(error => $.ui.log(String(error)))
    }

    return next(e)
  })

  on('command.run', { command: 'themes' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()

    if (arg === '') {
      await $.ui.open({ id: PANE, title: TITLE })

      return { text: 'Theme gallery opened.' }
    }
    if (arg === 'next' || arg === 'prev') {
      return { text: await apply($, step(arg === 'next' ? 1 : -1)) }
    }
    if (arg === 'random') {
      return { text: await apply($, random()) }
    }
    const hit =
      CATALOG.find(one => one.slug === arg) ??
      CATALOG.find(one => one.slug.startsWith(arg) || one.name.toLowerCase().includes(arg))
    if (hit === undefined) {
      return { text: `No theme called “${arg}”. Type /themes to browse them all.` }
    }

    return { text: await apply($, hit.slug) }
  })

  on('tool.run', { tool: 'mcp__cc-themes-gallery__save_theme' }, async ($, e) => {
    const theme = readTheme(e)
    if (typeof theme === 'string') {
      return { deny: `The theme was not saved: ${theme}` }
    }
    if (!checkCustom(theme)) {
      return {
        deny: 'The theme was not saved: the desktop app would not paint it, because its text does not stand out enough from its background. Pick a text color with more contrast and try again.',
      }
    }
    await saveCustom($, [theme, ...custom.filter(one => one.id !== theme.id)].slice(0, 100))
    const applied = await apply($, customSlug(theme.id))
    mode = 'all'
    source = 'My themes'
    resetList($)
    void $.ui.open({ id: PANE, title: TITLE })

    return {
      result: `Saved “${theme.name}” to the Theme Gallery under My themes and applied it. ${applied}. The person can come back to it any time with /themes.`,
    }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, ($, e) => {
    const table = $.ui.resolve(e)
    const { Box, Text, Button, Input } = table
    const Svg = 'Svg' in table ? table.Svg : undefined
    const active = entryOf(current)
    const list = filtered()
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
    page = Math.min(page, pages - 1)
    const shown = list.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)

    const chip = (key: string, text: string, isOn: boolean, press: () => void) => (
      <Button key={key} label={text} variant={isOn ? 'primary' : undefined} dimColor={!isOn} onPress={press} />
    )
    const setMode = (m: Mode) => () => {
      mode = m
      resetList($)
      redraw($)
    }
    const setSource = (s: Source | 'all') => () => {
      source = s
      resetList($)
      redraw($)
    }
    const count = (s: Source | 'all') =>
      CATALOG.filter(one => (mode === 'all' || one.base === mode) && (s === 'all' || one.source === s) && matches(one)).length

    const card = (one: Entry) => {
      const isOn = one.slug === current
      const preview = previewFor(one.slug)

      return (
        <Box
          key={`card-${one.slug}`}
          flexDirection="column"
          gap={1}
          width={256}
          padding={1}
          borderStyle="round"
          borderColor={isOn ? 'claude' : 'subtle'}
          hover={{ borderColor: 'claude' }}
        >
          {Svg !== undefined && preview !== undefined && (
            <Svg source={preview} alt={`Preview of ${one.name}`} width={240} height={150} />
          )}
          <Button
            key={one.slug}
            label={isOn ? `✓ ${one.name}` : one.name}
            variant={isOn ? 'primary' : 'secondary'}
            onPress={() => apply($, one.slug)}
          />
          <Text size="caption" dimColor>
            {label(one)}
          </Text>
          {one.source === 'My themes' && (
            <Button
              key={`delete-${one.slug}`}
              label="Delete"
              dimColor
              onPress={async () => {
                await saveCustom($, custom.filter(t => customSlug(t.id) !== one.slug))
                if (current === one.slug) {
                  await apply($, DEFAULT_SLUG)
                }
              }}
            />
          )}
        </Box>
      )
    }

    const hero = previewFor(current)

    return (
      <Box flexDirection="column" gap={2} padding={1}>
        <Box flexDirection="column" gap={1}>
          <Text size="caption" dimColor>
            NOW WEARING
          </Text>
          {Svg !== undefined && hero !== undefined && (
            <Svg source={hero} alt={`Preview of ${active.name}`} width={300} height={187} />
          )}
          <Text size="title" weight="bold">
            {active.name}
          </Text>
          <Text dimColor>{label(active)}</Text>
          {active.blurb !== undefined && <Text dimColor>{active.blurb}</Text>}
          <Box flexDirection="row" flexWrap="wrap" gap={1}>
            <Button key="prev" label="◀ Previous" onPress={() => apply($, step(-1))} />
            <Button key="next" label="Next ▶" variant="primary" onPress={() => apply($, step(1))} />
            <Button key="random" label="Surprise me" onPress={() => apply($, random())} />
          </Box>
        </Box>

        <Box flexDirection="column" gap={1}>
          <Input
            key="search"
            placeholder={`Search ${CATALOG.length} themes by name…`}
            value={query}
            submitLabel="Search"
            onInput={value => {
              query = value
              resetList($)
              redraw($)
            }}
            onSubmit={value => {
              query = value
              resetList($)
              redraw($)
            }}
          />
          <Text weight="semibold">Window</Text>
          <Box flexDirection="row" flexWrap="wrap" gap={1}>
            {chip('mode-all', 'All', mode === 'all', setMode('all'))}
            {chip('mode-light', 'Light', mode === 'light', setMode('light'))}
            {chip('mode-dark', 'Dark', mode === 'dark', setMode('dark'))}
          </Box>
          <Text weight="semibold">Collection</Text>
          <Box flexDirection="row" flexWrap="wrap" gap={1}>
            {chip('src-all', `Everything (${count('all')})`, source === 'all', setSource('all'))}
            {SOURCES.map(s => chip(`src-${s}`, `${s} (${count(s)})`, source === s, setSource(s)))}
          </Box>
        </Box>

        <Box flexDirection="column" gap={1}>
          <Text dimColor>
            {list.length} {list.length === 1 ? 'theme' : 'themes'} · page {page + 1} of {pages}
          </Text>
          <Box flexDirection="row" flexWrap="wrap" gap={1}>
            {shown.map(card)}
          </Box>
          {list.length === 0 && (
            <Text dimColor>
              {source === 'My themes'
                ? 'No themes of your own yet. Ask Claude in the chat, for example: “make me a calm sunset theme for Claude Code”. It lands here.'
                : 'No theme matches these filters.'}
            </Text>
          )}
          {pages > 1 && (
            <Box flexDirection="row" gap={1}>
              <Button key="page-prev" label="‹ Previous page" dimColor={page === 0} onPress={() => goToPage($, Math.max(0, page - 1))} />
              <Button key="page-next" label="Next page ›" variant="primary" dimColor={page >= pages - 1} onPress={() => goToPage($, Math.min(pages - 1, page + 1))} />
            </Box>
          )}
        </Box>

        <Text size="footnote" dimColor>
          Scenes from Anthropic's theme-examples (Apache-2.0). Palettes from livlign/ccthemes, jakubkrzysztofsikora/claude-theme, basicScandal/claude-skins and tinted-theming/schemes (MIT).
        </Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    const svg = typeof e.props.scene === 'string' ? sceneFor(e.props.scene) : undefined
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || svg === undefined) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const name = typeof e.props.scene === 'string' ? entryOf(e.props.scene).name : 'the theme'

    return <Svg source={svg} alt={`Backdrop: ${name}`} isInteractive />
  })
}
