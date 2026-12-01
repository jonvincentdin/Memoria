/* Memoria offline worker.
 * - App shell and built chunks are cached so the app opens without a connection.
 * - API reads are kept as AES-GCM encrypted copies; the key comes from the user's offline passphrase
 *   (PBKDF2) and is held as a non-extractable CryptoKey only while unlocked. Locking deletes it.
 * - Note and study-guide drafts made offline are queued (encrypted) and synced when back online.
 */
const SHELL = 'memoria-shell-v1'
const DB = 'memoria-offline'
const VERIFIER = 'memoria-offline-v1'
const SKIP = [/^\/api\/auth\/(csrf|login|logout|register)/, /^\/api\/public\//, /^\/api\/ai\//, /^\/api\/integrations/, /^\/api\/share/, /^\/api\/workspaces/, /^\/api\/offline/]

let progress = { preparation: { state: 'idle', completed: 0, total: 0, downloaded: 0, unchanged: 0, current: '', failed: [] }, synchronization: { state: 'idle', completed: 0, total: 0, error: '' } }

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

// ---------------------------------------------------------------- storage
function db() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('meta')
      request.result.createObjectStore('responses', { keyPath: 'url' })
      request.result.createObjectStore('documents', { keyPath: 'path' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function tx(store, mode, run) {
  const database = await db()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(store, mode)
      const result = run(transaction.objectStore(store))
      transaction.oncomplete = () => resolve(result && 'result' in result ? result.result : result)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error || new Error('Offline storage is full.'))
    })
  } finally { database.close() }
}
const getMeta = key => tx('meta', 'readonly', store => store.get(key))
const setMeta = (key, value) => tx('meta', 'readwrite', store => store.put(value, key))
const all = store => tx(store, 'readonly', s => s.getAll())

// ---------------------------------------------------------------- crypto
const text = new TextEncoder(), untext = new TextDecoder()
async function derive(passphrase, salt) {
  const base = await crypto.subtle.importKey('raw', text.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
async function seal(key, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  return { iv, data: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, text.encode(typeof value === 'string' ? value : JSON.stringify(value))) }
}
async function open(key, sealed) { return untext.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.iv }, key, sealed.data)) }
async function digest(body) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(body)))).map(b => b.toString(16).padStart(2, '0')).join('') }
const sessionKey = async () => (await getMeta('session'))?.key || null

// ---------------------------------------------------------------- network helpers
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'X-Memoria-Offline': '1' } })
async function storeResponse(key, url, body, type) {
  const hash = await digest(body)
  const existing = await tx('responses', 'readonly', store => store.get(url))
  if (existing?.hash === hash) return false
  const sealed = await seal(key, body)
  await tx('responses', 'readwrite', store => store.put({ url, hash, type, savedAt: new Date().toISOString(), ...sealed }))
  return true
}
async function cachedResponse(url) {
  const key = await sessionKey()
  if (!key) return json({ error: 'Offline access is locked. Sign in with your offline passphrase.' }, 401)
  const row = await tx('responses', 'readonly', store => store.get(url))
  if (!row) return json({ error: "You're offline and this page wasn't saved for offline use." }, 503)
  return new Response(await open(key, row), { status: 200, headers: { 'Content-Type': row.type || 'application/json', 'X-Memoria-Offline': '1' } })
}
async function csrfHeaders() {
  const token = await (await fetch('/api/auth/csrf', { credentials: 'include', cache: 'no-store' })).json()
  return { [token.headerName]: token.token, 'Content-Type': 'application/json' }
}

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || request.method !== 'GET') return
  if (url.pathname.startsWith('/api/')) {
    if (SKIP.some(pattern => pattern.test(url.pathname))) return
    const key = url.pathname + url.search
    event.respondWith(fetch(request).then(async response => {
      // Keep an encrypted copy of successful reads while unlocked.
      if (response.ok && (response.headers.get('content-type') || '').includes('json')) {
        const sessionKeyValue = await sessionKey().catch(() => null)
        if (sessionKeyValue) { const body = await response.clone().text(); storeResponse(sessionKeyValue, key, body, response.headers.get('content-type')).catch(() => undefined) }
      }
      return response
    }).catch(() => cachedResponse(key)))
    return
  }
  if (request.mode === 'navigate') {
    // Single-page app: any route can be served by the cached shell.
    event.respondWith(fetch(request).catch(async () => (await caches.match('/', { cacheName: SHELL })) || Response.error()))
    return
  }
  event.respondWith(caches.match(request, { cacheName: SHELL }).then(hit => hit || fetch(request)))
})

// ---------------------------------------------------------------- commands
async function status() {
  const config = await getMeta('config')
  const documents = config ? await all('documents') : []
  return {
    configured: Boolean(config), unlocked: Boolean(await sessionKey()),
    pending: documents.filter(doc => doc.pending).length, conflicts: 0,
    preparation: progress.preparation, synchronization: progress.synchronization,
    lastSyncedAt: config?.lastSyncedAt || null, lastPreparedAt: config?.lastPreparedAt || null,
  }
}

async function enroll({ passphrase }) {
  if (typeof passphrase !== 'string' || passphrase.length < 12) throw new Error('Use at least 12 characters.')
  if (await getMeta('config')) throw new Error('Offline access is already set up on this device. Unlock it instead.')
  const me = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
  if (!me.ok) throw new Error('Sign in online before enabling offline access.')
  const account = await me.json()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await derive(passphrase, salt)
  await setMeta('config', { salt, verifier: await seal(key, VERIFIER), accountId: account.id || account.userId, email: String(account.email).toLowerCase(), lastPreparedAt: null, lastSyncedAt: null })
  await setMeta('session', { key })
}

async function unlock({ passphrase, email }) {
  const config = await getMeta('config')
  if (!config) throw new Error('Offline access has not been set up on this device. Connect and enable it in Settings first.')
  if (email && String(email).trim().toLowerCase() !== config.email) throw new Error("This device's offline copy belongs to a different account.")
  const key = await derive(String(passphrase || ''), config.salt)
  try { if (await open(key, config.verifier) !== VERIFIER) throw new Error() } catch { throw new Error("That offline passphrase isn't right.") }
  await setMeta('session', { key })
}

async function lock() { await tx('meta', 'readwrite', store => store.delete('session')) }

async function remove() {
  await lock()
  await new Promise(resolve => { const request = indexedDB.deleteDatabase(DB); request.onsuccess = request.onerror = request.onblocked = () => resolve() })
  await caches.delete(SHELL)
  progress.preparation = { state: 'idle', completed: 0, total: 0, downloaded: 0, unchanged: 0, current: '', failed: [] }
}

async function getJson(path) {
  const response = await fetch(path, { credentials: 'include', cache: 'no-store' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return { body: await response.text(), type: response.headers.get('content-type') || 'application/json' }
}

/** Downloads the shell and library, then reads every saved item back before reporting success. */
async function prepare() {
  const key = await sessionKey()
  if (!key) throw new Error('Unlock offline access first.')
  const config = await getMeta('config')
  const me = await getJson('/api/auth/me').catch(() => null)
  if (!me) throw new Error('Connect and sign in to prepare your offline library.')
  const account = JSON.parse(me.body)
  if ((account.id || account.userId) !== config.accountId) throw new Error("This device's offline copy belongs to another account. Remove it first.")
  const state = progress.preparation = { state: 'preparing', completed: 0, total: 0, downloaded: 0, unchanged: 0, current: '', failed: [] }
  void (async () => {
    const assets = await fetch('/offline-assets.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => [])
    const shell = ['/', '/icon.svg', '/favicon.svg', '/manifest.webmanifest', ...assets]
    const lists = ['/api/auth/me', '/api/notes', '/api/notes?archived=true', '/api/reviewers', '/api/quizzes', '/api/attempts', '/api/flashcards', '/api/flashcards/reviews',
      ...['userSettings', 'resourceMeta', 'tag', 'diagram', 'shareCollection', 'studySession', 'quizDraft', 'attemptDetail'].map(kind => `/api/workbench/${kind}`)]
    state.total = shell.length + lists.length
    const cache = await caches.open(SHELL)
    for (const path of shell) {
      state.current = path
      try { await cache.add(new Request(path, { cache: 'reload' })); state.downloaded++ } catch (error) { if (path === '/' || assets.includes(path)) state.failed.push({ path, error: String(error.message || error) }) }
      state.completed++
    }
    const details = []
    for (const path of lists) {
      state.current = path
      try {
        const { body, type } = await getJson(path)
        if (await storeResponse(key, path, body, type)) state.downloaded++; else state.unchanged++
        if (['/api/notes', '/api/notes?archived=true', '/api/reviewers', '/api/quizzes'].includes(path)) {
          const base = path.split('?')[0]
          for (const item of JSON.parse(body)) details.push(`${base}/${item.id}`)
        }
      } catch (error) { state.failed.push({ path, error: String(error.message || error) }) }
      state.completed++
    }
    state.total += details.length
    for (const path of details) {
      state.current = path
      try { const { body, type } = await getJson(path); if (await storeResponse(key, path, body, type)) state.downloaded++; else state.unchanged++ }
      catch (error) { state.failed.push({ path, error: String(error.message || error) }) }
      state.completed++
    }
    // Verify: every saved response must decrypt and parse, and the shell must be cached.
    state.current = 'Verifying saved copies'
    for (const row of await all('responses')) {
      try { JSON.parse(await open(key, row)) } catch { state.failed.push({ path: row.url, error: 'Saved copy could not be read back.' }) }
    }
    if (!(await caches.match('/', { cacheName: SHELL }))) state.failed.push({ path: '/', error: 'The app shell was not saved.' })
    state.current = ''
    state.state = state.failed.length ? 'partial' : 'complete'
    if (!state.failed.length) await setMeta('config', { ...(await getMeta('config')), lastPreparedAt: new Date().toISOString() })
  })().catch(error => { state.state = 'error'; state.failed.push({ path: state.current, error: String(error.message || error) }) })
}

async function localDocument(path) {
  const key = await sessionKey()
  if (!key) throw new Error('Offline access is locked.')
  const row = await tx('documents', 'readonly', store => store.get(path))
  return row ? { ...JSON.parse(await open(key, row)), path, pending: row.pending, conflict: false } : null
}

async function saveDocument({ path, title, content, updatedAt }) {
  if (!/^\/api\/(notes|reviewers)\/[^/]+$/.test(path)) throw new Error('Only notes and study guides can be edited offline.')
  const key = await sessionKey()
  if (!key) throw new Error('Offline access is locked.')
  // Online saves go through the editor's normal request; only offline edits are queued.
  if (self.navigator.onLine) { await tx('documents', 'readwrite', store => store.delete(path)); return { path, title, content, updatedAt, pending: false } }
  const savedAt = new Date().toISOString()
  const sealed = await seal(key, { title, content, updatedAt: savedAt })
  await tx('documents', 'readwrite', store => store.put({ path, pending: true, ...sealed }))
  return { path, title, content, updatedAt: savedAt, pending: true }
}

async function syncDocuments() {
  const key = await sessionKey()
  if (!key || !self.navigator.onLine) return
  const pending = (await all('documents')).filter(doc => doc.pending)
  const sync = progress.synchronization = { state: 'syncing', completed: 0, total: pending.length, error: '' }
  try {
    for (const row of pending) {
      const draft = JSON.parse(await open(key, row))
      const current = await fetch(row.path, { credentials: 'include', cache: 'no-store' })
      if (current.status === 401) throw new Error('Sign in online to sync your offline changes.')
      if (!current.ok) throw new Error(`Couldn't sync ${draft.title}: it may have been deleted.`)
      const server = await current.json()
      const body = row.path.startsWith('/api/notes/') ? { title: draft.title, content: draft.content }
        : { title: draft.title, content: draft.content, style: server.style, noteIds: (server.notes || []).map(note => note.id) }
      const saved = await fetch(row.path, { method: 'PUT', credentials: 'include', headers: await csrfHeaders(), body: JSON.stringify(body) })
      if (!saved.ok) throw new Error(`Couldn't sync ${draft.title} (${saved.status}).`)
      await tx('documents', 'readwrite', store => store.delete(row.path))
      const savedBody = await saved.text()
      await storeResponse(key, row.path, savedBody, 'application/json')
      for (const client of await self.clients.matchAll()) client.postMessage({ type: 'OFFLINE_DOCUMENT', document: { path: row.path, title: draft.title, content: draft.content, updatedAt: new Date().toISOString(), pending: false } })
      sync.completed++
    }
    sync.state = 'complete'
    if (pending.length) {
      await setMeta('config', { ...(await getMeta('config')), lastSyncedAt: new Date().toISOString() })
      for (const client of await self.clients.matchAll()) client.postMessage({ type: 'OFFLINE_NOTICE', message: `${pending.length} offline ${pending.length === 1 ? 'change' : 'changes'} synced.` })
    }
  } catch (error) { sync.state = 'error'; sync.error = String(error.message || error) }
}

async function loadRemote({ path }) {
  const response = await fetch(path, { credentials: 'include', cache: 'no-store' })
  if (!response.ok) throw new Error("Couldn't load the online version.")
  const server = await response.json()
  await tx('documents', 'readwrite', store => store.delete(path))
  return { path, title: server.title, content: server.content, updatedAt: new Date().toISOString(), pending: false, conflict: false }
}

const commands = {
  STATUS: status, ENROLL: enroll, UNLOCK: unlock, LOCK: lock, REMOVE: remove, PREPARE: prepare,
  SYNC: syncDocuments, CAPTURE: async () => null, PULL_DOCUMENT: async () => null,
  DOCUMENT: ({ document }) => localDocument(document.path), SAVE_DOCUMENT: saveDocument, LOAD_REMOTE: loadRemote,
}

self.addEventListener('message', event => {
  const port = event.ports[0]
  const { type, payload } = event.data || {}
  if (!port || !commands[type]) return
  event.waitUntil(Promise.resolve().then(() => commands[type](payload || {}))
    .then(result => port.postMessage({ ok: true, result: result ?? null }))
    .catch(error => port.postMessage({ ok: false, error: String(error && error.message || error) })))
})
