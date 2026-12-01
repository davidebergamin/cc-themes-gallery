import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'cc-themes-gallery',
  component: 'Pane',
  requestId: 'cc-themes-gallery',
  props: {
    title: 'Theme Gallery',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

test('the gallery draws, steps to the next theme and searches', async ($, on) => {
  on('command.register', () => ({ value: { command: 'themes' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'theme' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('tool.register', () => ({ value: { tool: 'mcp__cc-themes-gallery__save_theme' } }))
  on('ui.scroll', () => ({}))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /NOW WEARING/ }))?.text).toBe('NOW WEARING')
    await ui.press({ key: 'next' })
    await ui.unmount()
  }

  const paged = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await paged.press({ key: 'page-next' })
  expect((await paged.find({ type: 'Text', text: /· page 2 of/ }))?.text).toContain('page 2 of')
  await paged.unmount()

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.input({ key: 'search', text: 'catppuccin', kind: 'change' })
  const count = await ui.find({ type: 'Text', text: /themes? · page/ })
  expect(count?.text.startsWith('0 ')).toBe(false)
  await ui.unmount()

  const saved = await $.tool.call({
    tool: 'mcp__cc-themes-gallery__save_theme',
    name: 'Tokyo Sunset',
    base: 'dark',
    background: '#1a1423',
    text: '#f4e9f2',
    accent: '#ff7a59',
  } as never)
  expect(String((saved as { result?: unknown }).result ?? (saved as { deny?: string }).deny)).toContain('Saved')

  const mine = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await mine.find({ type: 'Text', text: /Tokyo Sunset/ }))?.text).toBe('Tokyo Sunset')
  await mine.unmount()

  const bad = await $.tool.call({ tool: 'mcp__cc-themes-gallery__save_theme', name: 'X', base: 'dark', background: 'red', text: '#ffffff', accent: '#ff0000' } as never)
  expect(String((bad as { deny?: string }).deny ?? (bad as { text?: string }).text)).toContain('hex')
})
