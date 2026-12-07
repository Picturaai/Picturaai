import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  CELEBRATION_TEMPLATES,
  CELEBRATION_PALETTES,
  createDesignFromTemplate,
  buildCelebrationSvg,
  wrapSvgText,
  escapeXml,
} from './celebration-templates'

describe('Seasonal Celebration & Logo Studio templates', () => {
  it('includes a rich library of seasonal celebrations and logos with valid palettes', () => {
    assert.ok(CELEBRATION_TEMPLATES.length >= 16, 'Expected at least 16 distinct templates')
    const paletteIds = new Set(CELEBRATION_PALETTES.map((p) => p.id))
    const logoTemplates = CELEBRATION_TEMPLATES.filter((t) => t.category === 'logos')
    assert.ok(logoTemplates.length >= 3, 'Expected at least 3 logo templates')

    for (const tpl of CELEBRATION_TEMPLATES) {
      assert.ok(paletteIds.has(tpl.defaults.paletteId), `Template ${tpl.id} has unknown palette`)
    }
  })

  it('builds flat valid SVG for every template with zero gradients and zero drop shadows', () => {
    for (const tpl of CELEBRATION_TEMPLATES) {
      const design = createDesignFromTemplate(tpl.id)
      const svg = buildCelebrationSvg(design)
      assert.ok(svg.startsWith('<svg '), `Template ${tpl.id} should render root <svg>`)
      assert.ok(svg.endsWith('</svg>'), `Template ${tpl.id} should close </svg>`)
      assert.equal(svg.includes('linearGradient'), false, `Template ${tpl.id} must not use linearGradient`)
      assert.equal(svg.includes('radialGradient'), false, `Template ${tpl.id} must not use radialGradient`)
      assert.equal(svg.includes('feDropShadow'), false, `Template ${tpl.id} must not use drop-shadow filters`)
    }
  })

  it('XML-escapes user-typed text cleanly so custom input never injects markup into exported SVG', () => {
    const design = createDesignFromTemplate('christmas-warm-postcard')
    design.headline = 'Merry <script>alert(1)</script> & Joy'
    design.recipient = 'For "Amara" & \'Family\''
    const svg = buildCelebrationSvg(design)
    assert.equal(svg.includes('<script>'), false)
    assert.equal(svg.includes('&lt;script&gt;'), true)
    assert.equal(escapeXml('A & B < C'), 'A &amp; B &lt; C')
  })

  it('wraps long headlines and notes cleanly without exceeding line cap', () => {
    const lines = wrapSvgText(
      'Wishing our wonderful family and friends endless peace, laughter, and warmth throughout this festive holiday season',
      26,
      3
    )
    assert.equal(lines.length, 3)
    assert.ok(lines[2].endsWith('...'))
  })
})
