import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AFRICAN_STORY_TEMPLATES,
  CONSISTENT_AFRICAN_AVATARS,
  searchStoryProjectsAndTemplates,
  createBlankStoryProject,
  stripStoryTagsForSpeech,
  renderAfricanSampleWav,
} from './african-story-samples'

test('provides 4 distinct original African story templates and 4 consistent African avatars', () => {
  assert.equal(AFRICAN_STORY_TEMPLATES.length, 4)
  assert.equal(CONSISTENT_AFRICAN_AVATARS.length, 4)

  const titles = new Set(AFRICAN_STORY_TEMPLATES.map((t) => t.title))
  assert.equal(titles.size, 4)
  for (const tpl of AFRICAN_STORY_TEMPLATES) {
    assert.ok(tpl.chapters.length >= 1)
    assert.ok(tpl.chapters[0].blocks.length >= 2)
    assert.ok(tpl.speakers.length >= 2)
  }
})

test('searchStoryProjectsAndTemplates filters user projects and templates accurately', () => {
  const custom = createBlankStoryProject('Abuja Morning Brief')
  const res = searchStoryProjectsAndTemplates([custom], AFRICAN_STORY_TEMPLATES, 'benin')
  assert.equal(res.projects.length, 0)
  assert.equal(res.templates.length, 1)
  assert.equal(res.templates[0].id, 'brass-guild-benin')

  const customRes = searchStoryProjectsAndTemplates([custom], AFRICAN_STORY_TEMPLATES, 'abuja')
  assert.equal(customRes.projects.length, 1)
  assert.equal(customRes.templates.length, 0)
})

test('stripStoryTagsForSpeech preserves natural pauses and removes tag markup', () => {
  const clean = stripStoryTagsForSpeech('[soft] Stay still. [pause] <whisper>Listen.</whisper>')
  assert.equal(clean, 'Stay still. ... Listen.')
})

test('renderAfricanSampleWav builds distinct valid RIFF/WAVE files for each African soundscape', () => {
  const wavA = renderAfricanSampleWav('harmattan', 3, 22050)
  const wavB = renderAfricanSampleWav('sahel', 3, 22050)

  assert.equal(String.fromCharCode(wavA[0], wavA[1], wavA[2], wavA[3]), 'RIFF')
  assert.equal(String.fromCharCode(wavA[8], wavA[9], wavA[10], wavA[11]), 'WAVE')
  assert.equal(wavA.byteLength, 44 + 3 * 22050 * 2)

  // Confirm samples differ acoustically
  let diffs = 0
  for (let i = 44; i < 400; i++) {
    if (wavA[i] !== wavB[i]) diffs++
  }
  assert.ok(diffs > 20)
})
