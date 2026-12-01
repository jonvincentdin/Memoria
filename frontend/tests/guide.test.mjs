import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { walkthroughs } from '../src/lib/walkthrough.ts'

const src = path => new URL(`../src/${path}`, import.meta.url)
const read = path => readFileSync(src(path), 'utf8')

test('unavailable guides are labelled and available guides make no claims about unavailable services', () => {
  for (const guide of walkthroughs) {
    if (!guide.available) assert.ok(guide.notice, `${guide.slug} needs a notice`)
    else assert.doesNotMatch(JSON.stringify(guide.steps), /Google Drive|Notion|Connected sources/)
  }
  assert.deepEqual(walkthroughs.filter(guide => !guide.available).map(guide => guide.slug), ['workspaces', 'sharing'])
})

test('guide actions open screens that exist', () => {
  for (const guide of walkthroughs) {
    const folder = guide.href.split('/').filter(Boolean)
    const base = ['pages/(app)', 'pages'].find(root => existsSync(src(`${root}/${folder[0]}`)))
    assert.ok(base, `${guide.slug}: ${guide.href} has no page`)
  }
})

test('onboarding offers only available steps and records real completion', () => {
  const flow = read('components/onboarding/onboarding-flow.tsx')
  assert.doesNotMatch(flow, /Google Drive|Notion|api\/ai|Workspaces expire/)
  assert.match(flow, /api\/onboarding/)
  assert.doesNotMatch(read('lib/db/index.ts'), /onboardingCompletedAt: new Date\(\)/)
  assert.match(read('integration/contracts.ts'), /path === '\/api\/onboarding'/)
  assert.match(read('pages/(app)/dashboard/page.tsx'), /redirect\("\/onboarding"\)/)
})
