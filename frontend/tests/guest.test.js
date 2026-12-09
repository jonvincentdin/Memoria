import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

test('GUEST-01: guest extraction, prompt endpoints, and truthful availability notice are present', () => {
  const guestPage = read('pages/guest/GuestPage.jsx')
  for (const tab of ['Study guide', 'Flashcards', 'Quiz', 'Exam']) {
    assert.match(guestPage, new RegExp(tab))
  }
  assert.match(guestPage, /Temporary guest session/)
  const contracts = read('integration/contracts.js')
  assert.match(contracts, /path === '\/api\/guest\/extract'/)
  assert.match(contracts, /path === '\/api\/guest\/prompts\/note'/)
  assert.match(contracts, /path === '\/api\/guest\/prompts\/quiz'/)
})
