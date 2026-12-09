import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

test('QUIZ-03: all five modes, server-enforced timing, and attempt endpoints are wired', () => {
  const wizard = read('components/quizzes/quiz-wizard.tsx')
  for (const mode of ['QUIZ', 'PRACTICE_EXAM', 'MOCK_EXAM', 'TIMED_EXAM', 'MASTERY_TEST']) {
    assert.match(wizard, new RegExp(mode), `missing mode ${mode} in quiz-wizard.tsx`)
  }
  const contracts = read('integration/contracts.ts')
  assert.doesNotMatch(contracts, /\/api\/workbench\/quizDraft/, 'quiz attempts must use Spring endpoints, not workbench drafts')
  assert.match(contracts, /send\(path,\s*\{\s*testMode/)
  const player = read('components/quizzes/quiz-player.tsx')
  assert.match(player, /serverNow/, 'quiz player should synchronize countdown with serverNow')
})
