import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { walkthroughs } from '../src/lib/walkthrough.ts'

const src = path => new URL(`../src/${path}`, import.meta.url)
const read = path => readFileSync(src(path), 'utf8')

test('all implemented walkthroughs are marked available and accurately describe live workflows', () => {
  for (const guide of walkthroughs) {
    assert.equal(guide.available, true, `${guide.slug} should be marked available`)
    assert.doesNotMatch(guide.notice ?? '', /not available in this installation|AI inside Memoria is not available/i)
  }
  assert.deepEqual(walkthroughs.map(guide => guide.slug), ['first-note', 'study', 'workspaces', 'sharing'])
  assert.equal(walkthroughs.find(guide => guide.slug === 'workspaces')?.href, '/workspaces')
  assert.equal(walkthroughs.find(guide => guide.slug === 'sharing')?.href, '/shared')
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
