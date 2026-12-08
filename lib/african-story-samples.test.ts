import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AFRICAN_STORY_SPEAKERS,
  AFRICAN_STORY_TEMPLATES,
  CONSISTENT_AFRICAN_AVATARS,
  createBlankStoryProject,
  formatStoryScriptForFishAudio,
  searchStoryProjectsAndTemplates,
} from './african-story-samples'

test('provides 4 distinct original African story templates and 4 consistent African avatars with real Fish Audio voice IDs', () => {
  assert.equal(AFRICAN_STORY_TEMPLATES.length, 4)
  assert.equal(CONSISTENT_AFRICAN_AVATARS.length, 4)

  const titles = new Set(AFRICAN_STORY_TEMPLATES.map((t) => t.title))
  assert.equal(titles.size, 4)

  for (const speaker of Object.values(AFRICAN_STORY_SPEAKERS)) {
    assert.ok(speaker.referenceId.length >= 16, `Speaker ${speaker.name} must have a real Fish Audio referenceId`)
    assert.ok(speaker.avatar.startsWith('/images/'))
  }

  for (const template of AFRICAN_STORY_TEMPLATES) {
    assert.ok(template.chapters.length >= 1)
    assert.ok(template.speakers.length >= 2)
    assert.ok(template.sampleNarration.length > 40)
  }
})

test('searchStoryProjectsAndTemplates filters user projects and templates accurately', () => {
  const custom = createBlankStoryProject('Kano Market Chronicles')
  const res = searchStoryProjectsAndTemplates([custom], AFRICAN_STORY_TEMPLATES, 'harmattan')
  assert.equal(res.projects.length, 0)
  assert.equal(res.templates.length, 1)
  assert.equal(res.templates[0].id, 'harmattan-vault')

  const res2 = searchStoryProjectsAndTemplates([custom], AFRICAN_STORY_TEMPLATES, 'kano')
  assert.equal(res2.projects.length, 1)
  assert.equal(res2.templates.length, 1)
})

test('formatStoryScriptForFishAudio converts editorial bracket cues to Fish Audio expressive syntax', () => {
  const formatted = formatStoryScriptForFishAudio(
    'The door opened. [pause] [whisper] Listen closely. [dramatic] Now!'
  )
  assert.ok(formatted.includes('...'))
  assert.ok(formatted.includes('(whisper)'))
  assert.ok(formatted.includes('(dramatic)'))
  assert.ok(!formatted.includes('['))
})
