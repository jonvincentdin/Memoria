import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
let respond
const calls = []
globalThis.window = Object.assign(new EventTarget(), { fetch: async (...args) => { calls.push(args); return respond(...args) } })
const { spring, send, read, resetReads, ApiError } = await import('../src/integration/spring.js')
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}})
beforeEach(() => { calls.length=0; resetReads() })
test('same-origin reads carry the session and normalize Spring user IDs',async () => {
  respond = async () => json({userId:'user-1',name:'Mina'})
  const result = await spring('/api/auth/me')
  assert.equal(result.id,'user-1'); assert.equal(calls[0][1].credentials,'include')
})
test('every write fetches a fresh CSRF token',async () => {
  let token=0
  respond = async (path,options) => path.endsWith('/csrf') ? json({headerName:'X-CSRF-TOKEN',token:`token-${++token}`}) : (assert.equal(options.headers.get('X-CSRF-TOKEN'),`token-${token}`),json({saved:true}))
  await send('/api/notes',{title:'First'});await send('/api/notes',{title:'Second'})
  assert.equal(token,2);assert.equal(calls[1][1].headers.get('Content-Type'),'application/json')
})
test('multipart uploads retain the browser boundary and empty responses work',async () => {
  respond = async path => path.endsWith('/csrf') ? json({headerName:'X-CSRF-TOKEN',token:'token'}) : new Response(null,{status:204})
  const form=new FormData();form.set('file',new Blob(['text']),'lesson.txt')
  assert.equal(await spring('/api/notes/import',{method:'POST',body:form}),undefined)
  assert.equal(calls[1][1].headers.has('Content-Type'),false);assert.equal(calls[1][1].body,form)
})
test('failed CSRF requests prevent writes',async () => {
  respond=async()=>json({error:'Forbidden'},403)
  await assert.rejects(send('/api/notes',{}),error=>error instanceof ApiError && error.status===403);assert.equal(calls.length,1)
})
test('API errors preserve server messages and private expiry emits an event',async () => {
  let expired=0;window.addEventListener('memoria:expired',()=>expired++,{once:true})
  respond=async()=>json({error:'Session expired'},401)
  await assert.rejects(spring('/api/notes'),error=>error instanceof ApiError && error.message==='Session expired' && error.status===401)
  assert.equal(expired,1)
})
test('external destinations are rejected before sending credentials',async () => {
  await assert.rejects(spring('https://example.test/api/notes'));assert.equal(calls.length,0)
})
test('route reads share requests and invalidation fetches fresh data',async () => {
  respond=async()=>json({version:calls.length})
  const [a,b]=await Promise.all([read('/api/notes'),read('/api/notes')]);assert.deepEqual(a,b);assert.equal(calls.length,1)
  resetReads();await read('/api/notes');assert.equal(calls.length,2)
})
