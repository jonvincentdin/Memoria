import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
const privacy = read('pages/legal/PrivacyPolicyPage.jsx')
const terms = read('pages/legal/TermsOfServicePage.jsx')
const sources = [privacy, terms, read('components/legal/legal-contact.jsx'), read('components/settings/integration-connections.jsx')]

test('legal pages never read process.env in the browser', () => {
  assert.ok(!read('components/legal/legal-contact.jsx').includes('process.env'))
})

test('legal pages accurately describe implemented features and data handling', () => {
  assert.doesNotMatch(terms, /not available in this version/i)
  assert.doesNotMatch(privacy, /Features that are not available/i)
  assert.match(privacy, /AES-256-GCM/)
  assert.match(privacy, /72 hours/)
  assert.match(privacy, /offline/i)
  assert.match(terms, /72 hours/)
})

test('every privacy policy anchor linked from the app exists', () => {
  const ids = new Set([...privacy.matchAll(/id: "([^"]+)"/g)].map(match => match[1]))
  for (const source of sources) {
    for (const match of source.matchAll(/\/privacy-policy#([a-z-]+)/g)) assert.ok(ids.has(match[1]), `missing #${match[1]}`)
  }
})
