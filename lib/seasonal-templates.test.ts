import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COLOR_PALETTES,
  SEASONAL_TEMPLATES,
  buildDesignStateFromTemplate,
  filterTemplates,
  formatMonogram,
  getExportFilename,
  getPaletteById,
  getTemplateById,
  wrapCanvasLines,
} from './seasonal-templates'

test('all seasonal templates have unique ids, valid palettes, and include logos & flyers', () => {
  const ids = new Set(SEASONAL_TEMPLATES.map((t) => t.id))
  assert.equal(ids.size, SEASONAL_TEMPLATES.length)
  assert.ok(SEASONAL_TEMPLATES.length >= 16, 'expected rich library of seasonal templates')

  const logos = SEASONAL_TEMPLATES.filter((t) => t.kind === 'logo')
  const flyersAndCards = SEASONAL_TEMPLATES.filter((t) => t.kind !== 'logo')
  assert.ok(logos.length >= 5, 'expected multiple logo templates')
  assert.ok(flyersAndCards.length >= 10, 'expected multiple flyer & card templates')

  const paletteIds = new Set(COLOR_PALETTES.map((p) => p.id))
  for (const t of SEASONAL_TEMPLATES) {
    assert.ok(paletteIds.has(t.paletteId), `palette ${t.paletteId} missing for ${t.id}`)
    assert.ok(t.fields.headline.trim().length > 0)
  }
})

test('filterTemplates filters cleanly by category and search query', () => {
  const logos = filterTemplates(SEASONAL_TEMPLATES, 'logos', '')
  assert.ok(logos.length >= 5)
  assert.ok(logos.every((t) => t.category === 'logos'))

  const christmasSearch = filterTemplates(SEASONAL_TEMPLATES, 'all', 'carol')
  assert.equal(christmasSearch.length, 1)
  assert.equal(christmasSearch[0].id, 'christmas-eve-candlelight')

  const emptySearch = filterTemplates(SEASONAL_TEMPLATES, 'new-year', 'nonexistent-xyz')
  assert.equal(emptySearch.length, 0)
})

test('wrapCanvasLines wraps long messages cleanly within maxCharsPerLine and maxLines', () => {
  const lines = wrapCanvasLines(
    'May your home be filled with warmth, laughter, quiet joy, and moments you will treasure all year long.',
    28,
    3
  )
  assert.equal(lines.length, 3)
  assert.ok(lines[2].endsWith('…'))
  for (const line of lines) {
    assert.ok(line.length <= 29)
  }

  assert.deepEqual(wrapCanvasLines('', 20, 2), [])
})

test('formatMonogram and getExportFilename sanitize user text predictably', () => {
  assert.equal(formatMonogram('a&d', 'Amara & David'), 'A&D')
  assert.equal(formatMonogram('', 'Hearth Pine'), 'HP')
  assert.equal(getExportFilename('Merry Christmas 2026!', 'flyer', 'png'), 'pictura-merry-christmas-2026-flyer.png')
  assert.equal(getExportFilename('   ', 'square', 'svg'), 'pictura-celebration-square.svg')
})

test('buildDesignStateFromTemplate clones fields safely and falls back gracefully', () => {
  const fallback = getTemplateById('unknown-id')
  assert.equal(fallback.id, SEASONAL_TEMPLATES[0].id)

  const state = buildDesignStateFromTemplate(fallback)
  state.fields.headline = 'Edited'
  assert.notEqual(fallback.fields.headline, 'Edited')
  assert.equal(getPaletteById('unknown').id, COLOR_PALETTES[0].id)
})
