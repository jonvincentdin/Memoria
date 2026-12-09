import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

test('NOTIF-01: notifications menu, shell unread count, and Spring contract forwarding are wired', () => {
  const contracts = read('integration/contracts.js')
  assert.doesNotMatch(contracts, /if \(path === '\/api\/notifications'\) return json\(\{ notifications: \[\], unreadCount: 0 \}\)/)
  assert.match(contracts, /if \(path === '\/api\/notifications'\)/)
  const app = read('App.jsx')
  assert.doesNotMatch(app, /unreadNotifications=\{0\}/)
  assert.match(app, /\/api\/notifications/)
  const db = read('lib/db/index.js')
  assert.match(db, /if \(model === 'notification'\)/)
})
