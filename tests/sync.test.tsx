import { expect, mock, test } from 'claude-code/testing'

// Another chat picks a theme: this chat, already open, must follow it
// without being restarted.
test('a theme picked in another chat reaches this one', async ($, on) => {
  const clock = mock.clock(on)
  const saved: Record<string, unknown> = { look: 'lagoon' }
  const applied: string[] = []

  on('command.register', () => ({ value: { command: 'themes' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__cc-themes-gallery__save_theme' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => ({ value: saved[e.key] }))
  on('store.set', (_, e) => {
    saved[e.key] = e.value

    return { value: undefined }
  })
  on('theme.set', (_, e) => {
    applied.push(String(e.colors?.label ?? e.backdrop?.scene ?? ''))

    return { value: { isDrawn: true, requestId: 'theme' } }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(applied.at(-1)).toBe('Matcha Zen Lagoon')

  // The other chat writes its choice to the shared store.
  saved.look = 'dracula'
  await clock.advance(5000)

  expect(applied.at(-1)).toBe('Dracula Vivid')

  // A theme made in another chat is saved there and picked; this chat follows.
  saved.custom = [{ id: 'tokyo-sunset', name: 'Tokyo Sunset', base: 'dark', background: '#1a1423', text: '#f4e9f2', accent: '#ff7a59' }]
  saved.look = 'my-tokyo-sunset'
  await clock.advance(5000)

  expect(applied.at(-1)).toBe('Tokyo Sunset')
})
