import { ApiError, nativeFetch, read, resetReads, send, spring } from './spring'
import { modelRows, defaultSettings } from '@/lib/db'
import { buildNoteReformatPrompt } from '@/lib/prompts/note-prompt'
import { buildQuizGenerationPrompt } from '@/lib/prompts/quiz-prompt'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const unsupported = (feature: string): never => { throw new ApiError(`${feature} is not configured for this installation. Your existing material is safe.`, 501) }
const plural: Record<string,string> = { note:'notes',reviewer:'reviewers',quiz:'quizzes',flashcard:'flashcards' }
async function metadata(type: string, id: string, changes: Record<string,unknown>) {
  const existing = (await read<any[]>('/api/workbench/resourceMeta')).find(item => item.resourceId === id && item.resourceType === type)
  const data = { ...existing, resourceType: type, resourceId: id, ...changes }
  const result = await send(`/api/workbench/resourceMeta${existing ? `/${existing.id}` : ''}`,data,existing ? 'PUT' : 'POST'); resetReads(); return result
}
async function current(type: string, id: string) {
  const item = await spring(`/api/${plural[type]}/${encodeURIComponent(id)}`)
  return item
}
async function writeResource(type: string, id: string, data: any, initHeaders?: HeadersInit) {
  const before = await current(type,id)
  const body = type === 'note' ? { title: data.title ?? before.title, content: data.content ?? before.content }
    : type === 'reviewer' ? { title: data.title ?? before.title, content: data.content ?? before.content, style: data.style ?? before.style, noteIds: data.noteIds ?? before.notes.map((note:any) => note.id) }
    : type === 'quiz' ? { title: data.title ?? before.title, mode: 'PRACTICE', questions: before.questions, reviewerIds: data.reviewerIds ?? before.reviewers.map((reviewer:any) => reviewer.id) }
    : { reviewerId: before.reviewerId, front: data.front ?? before.front, back: data.back ?? before.back }
  const autosave = new Headers(initHeaders).get('X-Memora-Autosave')
  const saved = await spring(`/api/${plural[type]}/${id}`, { method: 'PUT', body: JSON.stringify(body), headers: autosave ? { 'X-Memora-Autosave': autosave } : undefined }); resetReads(); return saved
}
async function collectionData(id?: string) { return (await modelRows('shareCollection')).find(item => item.id === id) }
const sharingKeys = ['isPublished','password','expiresAt','allowExport','linkPermission']
/** Copies the server's Book sharing state (never the password) into the owner's Book document for display. */
async function mirrorBookSharing(id: string, state: any, extra: Record<string,unknown> = {}) {
  const collection = await collectionData(id); if (!collection) return
  const { owner: _owner, feedback: _feedback, _count, ...document } = collection
  await send(`/api/workbench/shareCollection/${id}`,{...document,...extra,isPublished:state.isPublished,allowExport:state.allowExport,linkPermission:state.linkPermission,expiresAt:state.expiresAt,passwordHash:state.passwordProtected ? 'protected' : null,members:state.members},'PUT'); resetReads()
}

export async function contractFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : String(input), location.origin)
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/') || url.pathname.startsWith('/api/workbench/')) return nativeFetch(input,init)
  const path = url.pathname, method = (init.method || (input instanceof Request ? input.method : 'GET')).toUpperCase()
  const data = typeof init.body === 'string' ? JSON.parse(init.body) : {}
  try {
    const exportMatch = path.match(/^\/api\/(notes|reviewers|quizzes)\/export$/)
    if (exportMatch) {
      const type = ({notes:'note',reviewers:'reviewer',quizzes:'quiz'} as Record<string,string>)[exportMatch[1]]
      const item = (await modelRows(type)).find(row => row.id === url.searchParams.get('id')); if (!item) throw new ApiError('This material is unavailable.',404)
      const format = url.searchParams.get('format') || 'json'
      const output = format === 'json' ? JSON.stringify({format:`memoria-${type}-export`,version:'1',title:item.title,description:item.description,content:item.content,style:item.style,settings:item.configuration,questions:item.questions},null,2) : item.content || item.questions.map((q:any,index:number) => `${index+1}. ${q.question}`).join('\n\n')
      return new Response(output,{headers:{'Content-Type':format==='json'?'application/json':'text/plain;charset=utf-8','Content-Disposition':`attachment; filename="${type}.${format}"`}})
    }
    if (path === '/api/account/export') {
      const data: Record<string,unknown> = {}
      for (const type of ['user','note','reviewer','quiz','quizAttempt','flashcard','flashcardReview','diagram','shareCollection','userSettings','tag']) data[type] = await modelRows(type)
      return new Response(JSON.stringify({format:'memoria-account-export',version:'1',...data},null,2),{headers:{'Content-Type':'application/json','Content-Disposition':'attachment; filename="memoria-account.json"'}})
    }
    if (path === '/api/auth/register') { const result = await send(path,data); resetReads(); return json(result.requiresVerification ? result : { user: result },201) }
    if (['/api/auth/login','/api/auth/logout','/api/auth/csrf','/api/auth/me'].includes(path)) return json(await spring(path,init))
    if (path === '/api/settings') {
      const existing = (await read<any[]>('/api/workbench/userSettings'))[0]
      if (method === 'GET') return json({ settings: { ...defaultSettings, ...existing } })
      const settings = await send(`/api/workbench/userSettings${existing ? `/${existing.id}` : ''}`,{...defaultSettings,...existing,...data},existing ? 'PUT' : 'POST'); resetReads(); return json({ settings })
    }
    if (path === '/api/onboarding' && method === 'POST') {
      const existing = (await read<any[]>('/api/workbench/userSettings'))[0]
      const settings = await send(`/api/workbench/userSettings${existing ? `/${existing.id}` : ''}`,{...defaultSettings,...existing,onboardingCompletedAt:new Date().toISOString()},existing ? 'PUT' : 'POST'); resetReads(); return json({ ok:true, onboardingCompletedAt:settings?.onboardingCompletedAt })
    }
    if (path === '/api/workspaces' || path.startsWith('/api/workspaces/')) {
      // Raw pass-through: the workspace screen reads 304s, 409 conflict bodies and 410 expiry directly.
      const headers = new Headers(init.headers)
      if (method !== 'GET') { const token = await (await nativeFetch('/api/auth/csrf',{credentials:'include'})).json(); headers.set(token.headerName,token.token) }
      return nativeFetch(path,{...init,headers,credentials:'include'})
    }
    if (path === '/api/notifications') {
      if (method === 'GET') return json(await spring(path))
      if (method === 'PATCH') {
        const saved = await spring(path, { method: 'PATCH', body: init.body ? JSON.stringify(data) : undefined })
        resetReads()
        return json(saved)
      }
    }
    if (path === '/api/account') { const saved = await spring(path,init); resetReads(); return json(saved) }
    if (path.startsWith('/api/ai/')) { const result = await spring(path + url.search,init); if (path === '/api/ai/connections' && method !== 'GET') resetReads(); return json(result,method === 'POST' && path === '/api/ai/connections' ? 201 : 200) }
    if (path === '/api/integrations' || path.startsWith('/api/integrations/')) { const result = await spring(path + url.search,init); if (method !== 'GET') resetReads(); return json(result) }
    if (path.startsWith('/api/notes/import/')) { const result = await spring(path,init); resetReads(); return json(result,201) }
    if (path === '/api/guest/extract' && method === 'POST' && init.body instanceof FormData) {
      const file = init.body.get('file')
      if (!(file instanceof File)) throw new ApiError('Choose a file to extract.', 400)
      if (file.size > 5 * 1024 * 1024) throw new ApiError('Each file must be 5 MB or smaller.', 400)
      if (!/\.(md|txt|pdf|docx|pptx|json)$/i.test(file.name)) throw new ApiError('Choose MD, TXT, PDF, DOCX, PPTX or Memoria JSON files.', 400)
      const form = new FormData(); form.set('file', file)
      return json(await spring('/api/guest/extract', { method: 'POST', body: form }))
    }
    if (path === '/api/guest/prompts/note' && method === 'POST') {
      const content = typeof data.content === 'string' && data.content.trim() ? data.content : '[Paste your notes here before sending this prompt to the AI]'
      const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'My notes'
      return json({ text: buildNoteReformatPrompt([{ title, content }], data.style || 'balanced') })
    }
    if (path === '/api/guest/prompts/quiz' && method === 'POST') {
      const content = typeof data.content === 'string' && data.content.trim() ? data.content : '[Paste your notes here before sending this prompt to the AI]'
      const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'My notes'
      return json({ text: buildQuizGenerationPrompt([{ title, content }], data.options || {}) })
    }
    if (path.startsWith('/api/prompts/')) {
      const notes = (await modelRows('note')).filter(note => data.noteIds?.includes(note.id))
      if (path.endsWith('/note')) return json({ text: buildNoteReformatPrompt(notes,data.style || 'balanced') })
      const guides = (await modelRows('reviewer')).filter(reviewer => data.reviewerIds?.includes(reviewer.id))
      return json({ text: buildQuizGenerationPrompt([...notes,...guides],data.options) })
    }
    if (path === '/api/notes/import' && init.body instanceof FormData) {
      const files = init.body.getAll('file').filter((item): item is File => item instanceof File)
      if (init.body.get('mode') === 'preview') {
        const previews: any[] = []
        for (const file of files) {
          if (file.size > 5 * 1024 * 1024) throw new ApiError('Each file must be 5 MB or smaller.',400)
          if (!/\.(md|txt|pdf|docx|pptx|json)$/i.test(file.name)) throw new ApiError('Choose MD, TXT, PDF, DOCX, PPTX or Memoria JSON files.',400)
          if (/\.json$/i.test(file.name)) { const parsed = JSON.parse(await file.text()); if (typeof parsed.title !== 'string' || typeof parsed.content !== 'string') throw new ApiError('Choose a Memoria note or reviewer JSON export.',400) }
          else { const form = new FormData(); form.set('file',file); previews.push(await spring('/api/notes/import/preview',{method:'POST',body:form})) }
        }
        return json({ hasImageIssue: previews.some((preview:any) => preview.hasImageIssue), errors: previews.flatMap((preview:any) => preview.errors || []), extractionPrompt: previews[0]?.extractionPrompt })
      }
      const notes: any[] = [], errors: Array<{filename:string;error:string}> = []
      for (const file of files) { try { if (/\.json$/i.test(file.name)) { const parsed = JSON.parse(await file.text()); notes.push(await send('/api/notes',{title:parsed.title,content:parsed.content})); continue } const form = new FormData(); form.set('file',file); notes.push(await spring(path,{method:'POST',body:form})) } catch (error) { errors.push({ filename:file.name,error:(error as Error).message }) } }
      resetReads(); return notes.length ? json({ notes,note:notes.length === 1 ? notes[0] : undefined,errors,redirect:notes.length === 1 ? `/notes/${notes[0].id}` : '/library' }) : json({error:errors[0]?.error || 'Choose a file to import.'},400)
    }
    if (path === '/api/library' && method === 'PATCH') {
      const type = String(data.resourceType).toLowerCase()
      for (const id of data.resourceIds || []) {
        if (['archive','restore'].includes(data.action) && type === 'note') await send(`/api/notes/${id}/${data.action}`,{})
        else if (['archive','restore'].includes(data.action)) await metadata(type,id,{ archivedAt: data.action === 'archive' ? new Date().toISOString() : null })
        else if (['favorite','unfavorite'].includes(data.action)) await metadata(type,id,{ isFavorite: data.action === 'favorite' })
        else if (data.action === 'delete') await spring(`/api/${plural[type]}/${id}`,{method:'DELETE'})
        else if (data.action === 'duplicate') { const item = await current(type,id); const response = await contractFetch(`/api/${plural[type]}`,{method:'POST',body:JSON.stringify({...item,title:`${item.title} (copy)`,noteIds:item.notes?.map((note:any) => note.id),reviewerIds:item.reviewers?.map((reviewer:any) => reviewer.id)})}); const result = await response.json(); if (!response.ok) return response; return json({ created: result[type] }) }
      }
      resetReads(); return json({ok:true})
    }
    if (path === '/api/search') {
      const query = (url.searchParams.get('q') || '').toLowerCase()
      const names = { notes:'note',reviewers:'reviewer',quizzes:'quiz',diagrams:'diagram',collections:'shareCollection' }
      const result: Record<string,any> = {}
      await Promise.all(Object.entries(names).map(async ([name,type]) => { result[name] = (await modelRows(type)).filter(item => `${item.title} ${item.content || ''}`.toLowerCase().includes(query)).slice(0,30) }))
      return json(result)
    }
    if (path === '/api/tags') {
      const type = data.resourceType?.toLowerCase() || url.searchParams.get('resourceType')?.toLowerCase(), id = data.resourceId || url.searchParams.get('resourceId')
      const all = await modelRows('tag')
      if (method === 'PATCH') {
        const tag = all.find(item => item.id === data.tagId); if (!tag) throw new ApiError('Choose a tag.',400)
        const saved = await send(`/api/workbench/tag/${tag.id}`,{...tag,color:data.color},'PUT')
        for (const meta of await read<any[]>('/api/workbench/resourceMeta')) {
          if (meta.tags?.some((item:any) => (item.tag?.id || item.id) === tag.id)) await send(`/api/workbench/resourceMeta/${meta.id}`,{...meta,tags:meta.tags.map((item:any) => (item.tag?.id || item.id) === tag.id ? {tag:saved} : item)},'PUT')
        }
        resetReads(); return json({tag:saved})
      }
      const selected = (await read<any[]>('/api/workbench/resourceMeta')).find(meta => meta.resourceId === id && meta.resourceType === type)?.tags || []
      if (method === 'GET') return json({tags:selected.map((item:any) => item.tag || item),allTags:all})
      if (method === 'DELETE') { await metadata(type,id,{tags:selected.filter((item:any) => (item.tag?.id || item.id) !== url.searchParams.get('tagId'))}); return json({ok:true}) }
      const tag = data.tagId ? all.find(item => item.id === data.tagId) : all.find(item => item.name.toLowerCase() === data.name?.toLowerCase()) || await send('/api/workbench/tag',{name:data.name,color:data.color || null})
      if (!tag) throw new ApiError('Choose a tag.',400)
      await metadata(type,id,{ tags:[...selected.filter((item:any) => (item.tag?.id || item.id) !== tag.id),{tag}] }); return json({tag})
    }
    if (path === '/api/study/sessions') {
      if (method === 'POST') return json({session:await send('/api/workbench/studySession',{reviewed:0,correct:0,completedAt:null})})
      const session = (await spring<any[]>('/api/workbench/studySession')).find(item => item.id === data.sessionId)
      if (!session) throw new ApiError('Session not found.',404)
      const saved = await send(`/api/workbench/studySession/${session.id}`,{...session,completedAt:new Date().toISOString()},'PUT'); resetReads(); return json({session:saved})
    }
    const review = path.match(/^\/api\/flashcards\/([^/]+)\/review$/)
    if (review) {
      const saved = await send(path,{rating:({1:1,2:2,3:4,4:5} as Record<number,number>)[data.grade] || data.rating})
      if (data.sessionId) { const session = (await spring<any[]>('/api/workbench/studySession')).find(item => item.id === data.sessionId); if (session) await send(`/api/workbench/studySession/${session.id}`,{...session,reviewed:session.reviewed + 1,correct:session.correct + (data.grade >= 3 ? 1 : 0)},'PUT') }
      resetReads(); return json(saved)
    }
    const start = path.match(/^\/api\/quizzes\/([^/]+)\/attempts\/start$/)
    if (start) {
      const drafts = await spring<any[]>('/api/workbench/quizDraft')
      const existing = drafts.find(item => item.quizId === start[1] && item.testMode === data.testMode)
      const attempt = existing || await send('/api/workbench/quizDraft',{quizId:start[1],testMode:data.testMode,answers:{},flagged:[],questionOrder:[],deadline:null})
      return json({attempt})
    }
    const draft = path.match(/^\/api\/quizzes\/([^/]+)\/attempts\/([^/]+)$/)
    if (draft && method === 'PATCH') { const before = (await spring<any[]>('/api/workbench/quizDraft')).find(item => item.id === draft[2] && item.quizId === draft[1]); if (!before) throw new ApiError('Attempt not found.',404); return json({attempt:await send(`/api/workbench/quizDraft/${before.id}`,{...before,...data},'PUT')}) }
    const submit = path.match(/^\/api\/quizzes\/([^/]+)\/attempts$/)
    if (submit && method === 'POST') {
      const quiz = await current('quiz',submit[1]); const selections = quiz.questions.flatMap((q:any,index:number) => { const id = q.structured?.id || 'q-' + index; return id in (data.answers || {}) ? [{questionIndex:index,answer:data.answers[id]}] : [] })
      const attempt = await send(path,{answers:selections})
      if (data.attemptId) await spring(`/api/workbench/quizDraft/${data.attemptId}`,{method:'DELETE'})
      resetReads(); return json({attempt})
    }
    const resource = path.match(/^\/api\/(notes|reviewers|quizzes|flashcards)(?:\/([^/]+))?$/)
    if (resource) {
      const type = ({notes:'note',reviewers:'reviewer',quizzes:'quiz',flashcards:'flashcard'} as Record<string,string>)[resource[1]], id = resource[2]
      if (method === 'DELETE') { await spring(path,{method}); resetReads(); return json({ok:true}) }
      if (method === 'PATCH' && id) return json({[type]:await writeResource(type,id,data,init.headers)})
      if (method === 'GET') return json({[id ? type : resource[1]]:id ? (await modelRows(type)).find(item => item.id === id) : await modelRows(type)})
      if (method === 'POST') {
        let body = data
        if (type === 'quiz') {
          body = {...data,reviewerIds:data.reviewerIds || [],mode:'PRACTICE',questions:data.questions.map((q:any) => q.text && !q.type ? q : ({text:q.question,choices:q.choices || null,correctIndex:q.type === 'multiple_choice' ? q.answer : null,structured:q}))}
        }
        const saved = await send(path,body)
        if (type === 'quiz') await metadata(type,saved.id,{mode:data.mode,configuration:data.configuration})
        resetReads(); return json({[type]:saved},201)
      }
    }
    const preview = path.match(/^\/api\/diagrams\/([^/]+)\/preview$/)
    if (preview) { const diagram = (await modelRows('diagram')).find(item => item.id === preview[1]); if (!diagram) throw new ApiError('Diagram not found.',404); await send(`/api/workbench/diagram/${diagram.id}`,{...diagram,previewDataUrl:data.dataUrl},'PUT'); resetReads(); return json({ok:true}) }
    const duplicate = path.match(/^\/api\/diagrams\/([^/]+)\/duplicate$/)
    if (duplicate) { const original = (await modelRows('diagram')).find(item => item.id === duplicate[1]); if (!original) throw new ApiError('Diagram not found.',404); const diagram = await send('/api/workbench/diagram',{...original,title:`${original.title} (copy)`}); resetReads(); return json({diagram}) }
    if (path === '/api/diagrams' || /^\/api\/diagrams\/[^/]+$/.test(path)) {
      const id = path.split('/')[3]
      if (method === 'GET') return json(id ? {diagram:(await modelRows('diagram')).find(item => item.id === id)} : {diagrams:await modelRows('diagram')})
      if (method === 'DELETE') { await spring(`/api/workbench/diagram/${id}`,{method}); resetReads(); return json({ok:true}) }
      const before = id ? (await modelRows('diagram')).find(item => item.id === id) : {}
      const diagram = await send(`/api/workbench/diagram${id ? `/${id}` : ''}`,{...before,...data},id ? 'PUT' : 'POST'); resetReads(); return json({diagram})
    }
    // Public reads pass through untouched so status-specific bodies (like a Book's password prompt) survive.
    if (path.startsWith('/api/public/') && method === 'GET') return nativeFetch(input,init)
    if (path === '/api/share' || path.startsWith('/api/share/') || path === '/api/users/search') return json(await spring(path + url.search,init))
    const publicBook = path.match(/^\/api\/collections\/public\/([^/]+)\/(unlock|export)$/)
    if (publicBook?.[2] === 'unlock') return json(await send(`/api/public/books/${publicBook[1]}/unlock`,data))
    if (publicBook) {
      const book = await spring(`/api/public/books/${publicBook[1]}`); if (!book.canExport) throw new ApiError('Exporting is turned off for this Book.',403)
      return new Response(JSON.stringify({format:'memoria-collection-export',version:'1',...book}),{headers:{'Content-Type':'application/json','Content-Disposition':'attachment; filename="memoria-book.json"'}})
    }
    const bookMembers = path.match(/^\/api\/collections\/([^/]+)\/members$/)
    if (bookMembers) {
      const result = await spring(`/api/share/books/${bookMembers[1]}/members${url.search}`,init)
      await mirrorBookSharing(bookMembers[1],await spring(`/api/share/books/${bookMembers[1]}`)); return json(result)
    }
    const collectionItems = path.match(/^\/api\/collections\/([^/]+)\/items$/)
    if (collectionItems) {
      const collection = await collectionData(collectionItems[1]); if (!collection) throw new ApiError('Book not found.',404)
      let items = collection.items || [], item
      if (method === 'POST') { const type = String(data.resourceType).toLowerCase(); if (!['note','reviewer','quiz'].includes(type)) throw new ApiError('Choose a note, guide or quiz.',400); await current(type,data.resourceId); item = items.find((value:any) => value.resourceId === data.resourceId && value.resourceType === data.resourceType) || {id:crypto.randomUUID(),resourceType:data.resourceType,resourceId:data.resourceId,subjectId:data.subjectId || null}; if (!items.some((value:any) => value.id === item.id)) items = [...items,item] }
      else if (method === 'DELETE') items = items.filter((value:any) => value.id !== url.searchParams.get('itemId'))
      else if (method === 'PATCH' && data.itemIds) items = data.itemIds.map((id:string) => items.find((value:any) => value.id === id)).filter(Boolean)
      await send(`/api/workbench/shareCollection/${collection.id}`,{...collection,items},'PUT'); resetReads(); return json({item,ok:true})
    }
    const collectionProgress = path.match(/^\/api\/collections\/([^/]+)\/progress$/)
    if (collectionProgress) {
      const collection = await collectionData(collectionProgress[1]); if (!collection) throw new ApiError('Book not found.',404)
      const progress = collection.readingProgress || {lastItemId:null,bookmarks:[]}
      if (method === 'GET') return json(progress)
      const next = {...progress,...data}
      await send(`/api/workbench/shareCollection/${collection.id}`,{...collection,readingProgress:next},'PUT'); resetReads(); return json(next)
    }
    const collectionExport = path.match(/^\/api\/collections\/([^/]+)\/(?:export|document)$/)
    if (collectionExport) {
      const saved = await collectionData(collectionExport[1]); if (!saved) throw new ApiError('Book not found.',404)
      const {getPublicCollectionBySlug} = await import('@/lib/share-collections-repo')
      const collection = await getPublicCollectionBySlug(saved.slug,true,(await read('/api/auth/me')).id); if (!collection) throw new ApiError('Book not found.',404)
      if (url.searchParams.get('format') === 'json') return new Response(JSON.stringify({format:'memoria-collection-export',version:'1',...collection}),{headers:{'Content-Type':'application/json','Content-Disposition':'attachment; filename="memoria-book.json"'}})
      const {resolveBookDocument} = await import('@/lib/books/resolve'); return json({book:await resolveBookDocument(collection,saved.ownerId)})
    }
    if (path === '/api/collections' || /^\/api\/collections\/[^/]+$/.test(path)) {
      const id = path.split('/')[3]
      if (method === 'GET') return json(id ? {collection:await collectionData(id)} : {collections:await modelRows('shareCollection')})
      if (method === 'DELETE') { await spring(`/api/share/books/${id}`,{method}); await spring(`/api/workbench/shareCollection/${id}`,{method}); resetReads(); return json({ok:true}) }
      if (id && sharingKeys.some(key => key in data)) {
        const changes = Object.fromEntries(sharingKeys.filter(key => key in data).map(key => [key,data[key]]))
        const state = await send(`/api/share/books/${id}`,changes,'PATCH')
        const rest = Object.fromEntries(Object.entries(data).filter(([key]) => !sharingKeys.includes(key)))
        await mirrorBookSharing(id,state,rest); return json({collection:await collectionData(id)})
      }
      const before = id ? await collectionData(id) : { items:[],members:[],progress:[],subjects:[],slug:crypto.randomUUID().slice(0,12),kind:'BOOK',subtitle:null,description:null,tocTitle:'Contents',isPublished:false,allowExport:true,linkPermission:'VIEW',expiresAt:null,passwordHash:null }
      const collection = await send(`/api/workbench/shareCollection${id ? `/${id}` : ''}`,{...before,...data},id ? 'PUT' : 'POST'); resetReads(); return json({collection})
    }
    if (path === '/api/revisions') {
      if (method === 'GET') return json(await spring(path + url.search))
      if (method === 'POST') { const restored = await send('/api/revisions', data); resetReads(); return json(restored) }
    }
    if (path.startsWith('/api/shares') || path.startsWith('/api/workspaces') || path.startsWith('/api/collections/') || path.includes('/share')) {
      if (method === 'GET') return json({shares:[],workspaces:[],collections:[],members:[],invites:[],feedback:[]})
      return unsupported('Shared collaboration')
    }
    return json(await spring(path,init))
  } catch (error) { return json({error:(error as Error).message || 'Request failed.'},(error as {status?:number}).status || 500) }
}
