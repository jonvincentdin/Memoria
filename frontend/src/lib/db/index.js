/**
 * ============================================================================
 * FILE: src/lib/db/index.js
 * PURPOSE:
 *   Shared Db utility/domain module for Index (defaultSettings, questionView, extra, modelRows, prisma).
 *
 * REACT & ARCHITECTURE NOTES:
 *   - REST API / Data    : REST endpoints (/api/workbench/:id, /api/auth/me, /api/notes, /api/reviewers, /api/quizzes, /api/attempts, /api/flashcards, /api/flashcards/reviews); data repository/model queries backed by Spring Boot API
 * ============================================================================
 */
/** Read adapter for the copied route views. All persistent data remains in Spring. */
import { read, send, spring, utc, resetReads } from '@/integration/spring';
export const defaultSettings = { appearance: 'SYSTEM', defaultQuestionCount: 10, defaultDifficulty: 'MIXED', defaultQuizMode: 'QUIZ', showExplanations: true, autoSave: true, sidebarMode: 'MANUAL', sidebarCollapsed: false, compactLayout: false, reduceMotion: false, codeTheme: 'memoria-dark' };
export const questionView = (q, index) => q.structured || ({ id: `q-${index}`, type: 'multiple_choice', question: q.text, choices: q.choices, answer: q.correctIndex });
export async function extra(model) { return read(`/api/workbench/${model}`); }
function base(item, ownerId, metadata = {}) {
    const { id: _metadataId, createdAt: _metadataCreatedAt, ...rest } = metadata;
    return { description: null, isFavorite: false, tags: [], items: [], members: [], progress: [], noteLinks: [], reviewerLinks: [], quizLinks: [], _count: { items: 0, feedback: 0, members: 0 }, configuration: { difficulty: 'MIXED' }, ...item, ...rest, ownerId, userId: ownerId, id: item.id, createdAt: utc(item.createdAt) || new Date(), updatedAt: utc(metadata.updatedAt || item.updatedAt || item.createdAt) || new Date(), archivedAt: metadata.archivedAt ? utc(metadata.archivedAt) : item.archived ? utc(item.archivedAt) : null, originalFilename: item.sourceFilename || null };
}
export async function modelRows(model) {
    const user = await read('/api/auth/me');
    if (model === 'user') {
        const settings = (await extra('userSettings'))[0];
        return [{ ...user, onboardingCompletedAt: settings?.onboardingCompletedAt ? utc(settings.onboardingCompletedAt) : null, emailVerifiedAt: null, createdAt: utc(user.createdAt) }];
    }
    if (model === 'userSettings')
        return [{ ...defaultSettings, userId: user.id, ...(await extra(model))[0] }];
    const metadata = ['note', 'reviewer', 'quiz'].includes(model) ? await extra('resourceMeta') : [];
    const decorate = (item) => base(item, user.id, metadata.find(meta => meta.resourceId === item.id && meta.resourceType?.toLowerCase() === model) || {});
    if (model === 'note') {
        const [active, archived, reviewers] = await Promise.all([read('/api/notes'), read('/api/notes?archived=true'), read('/api/reviewers')]);
        return [...active, ...archived].map(item => { const links = reviewers.filter((reviewer) => reviewer.notes.some((note) => note.id === item.id)).map((reviewer) => ({ reviewerId: reviewer.id })); return { ...decorate(item), reviewerLinks: links, _count: { reviewerLinks: links.length } }; });
    }
    if (model === 'reviewer') {
        const [items, quizzes] = await Promise.all([read('/api/reviewers'), read('/api/quizzes')]);
        return items.map((item) => { const noteLinks = item.notes.map((note) => ({ noteId: note.id, note })); const quizLinks = quizzes.filter((quiz) => quiz.reviewers.some((reviewer) => reviewer.id === item.id)).map((quiz) => ({ quizId: quiz.id, quiz })); return { ...decorate(item), noteLinks, quizLinks, _count: { noteLinks: noteLinks.length, quizLinks: quizLinks.length } }; });
    }
    if (model === 'quiz')
        return (await read('/api/quizzes')).map((item) => {
            const meta = metadata.find(entry => entry.resourceId === item.id);
            const mode = item.mode && item.mode !== 'PRACTICE' ? item.mode : (meta?.mode || 'QUIZ');
            const configuration = { difficulty: 'MIXED', ...(meta?.configuration || {}), ...(item.configuration || {}), ...(item.timeLimitMinutes ? { timeLimitMinutes: item.timeLimitMinutes } : {}) };
            return { ...decorate(item), mode, timeLimitMinutes: item.timeLimitMinutes ?? configuration.timeLimitMinutes ?? null, configuration, questions: item.questions.map(questionView), reviewerLinks: item.reviewers.map((reviewer) => ({ reviewerId: reviewer.id, reviewer })) };
        });
    if (model === 'quizAttempt') {
        const [saved, quizzes] = await Promise.all([read('/api/attempts?includeInProgress=true'), modelRows('quiz')]);
        const quizFor = (item) => quizzes.find(quiz => quiz.id === item.quizId) || { id: item.quizId, title: item.quizTitle, archivedAt: null };
        return saved.map((item) => ({
            ...base(item, user.id),
            ...item,
            quiz: quizFor(item),
            testMode: String(item.testMode || 'REVIEW').toUpperCase(),
            status: item.status || 'COMPLETED',
            answers: item.answerDetails ? JSON.parse(item.answerDetails) : {},
            questionOrder: [],
            startedAt: utc(item.startedAt),
            deadline: utc(item.deadline),
            completedAt: utc(item.completedAt),
        }));
    }
    if (model === 'flashcard')
        return (await read('/api/flashcards')).map((item) => ({ ...base(item, user.id), progress: item.nextReviewAt ? [{ userId: user.id, dueAt: utc(item.nextReviewAt) }] : [], due: item.due }));
    if (model === 'flashcardReview')
        return (await read('/api/flashcards/reviews')).map((item) => ({ ...base(item, user.id), reviewedAt: utc(item.reviewedAt), grade: item.rating >= 4 ? item.rating - 1 : item.rating }));
    if (model === 'flashcardProgress')
        return (await read('/api/flashcards')).filter((item) => item.nextReviewAt).map((item) => ({ flashcardId: item.id, userId: user.id, dueAt: utc(item.nextReviewAt) }));
    if (model === 'notification') {
        const response = await read('/api/notifications');
        return (response?.notifications || []).map((item) => ({
            ...item,
            userId: user.id,
            createdAt: utc(item.createdAt) || new Date(),
            readAt: utc(item.readAt),
        }));
    }
    return (await extra(model)).map(item => ({ ...base(item, user.id), owner: user, feedback: item.feedback || [], completedAt: utc(item.completedAt), expiresAt: utc(item.expiresAt), _count: { items: item.items?.length || 0, feedback: 0, members: item.members?.length || 0 } }));
}
/** A note, study guide or quiz someone shared with this user; Spring checks the share on every read. */
async function sharedRow(model, id) {
    const plural = { note: 'notes', reviewer: 'reviewers', quiz: 'quizzes' }[model];
    if (!plural || typeof id !== 'string')
        return null;
    const [item, access] = await Promise.all([spring(`/api/${plural}/${encodeURIComponent(id)}`).catch(() => null), spring(`/api/share/access?resourceType=${model === 'reviewer' ? 'REVIEWER' : model.toUpperCase()}&resourceId=${encodeURIComponent(id)}`).catch(() => null)]);
    if (!item || !access?.ownerId)
        return null;
    const row = base(item, access.ownerId);
    if (model === 'reviewer')
        return { ...row, noteLinks: item.notes.map((note) => ({ noteId: note.id, note })), quizLinks: [] };
    if (model === 'quiz')
        return { ...row, mode: 'QUIZ', questions: item.questions.map(questionView), reviewerLinks: item.reviewers.map((reviewer) => ({ reviewerId: reviewer.id, reviewer })) };
    return row;
}
function matches(value, where) {
    if (!where || !Object.keys(where).length)
        return true;
    return Object.entries(where).every(([key, condition]) => {
        if (condition === undefined)
            return true;
        if (key === 'OR')
            return condition.some((part) => matches(value, part));
        if (key === 'AND')
            return (Array.isArray(condition) ? condition : [condition]).every((part) => matches(value, part));
        const target = value?.[key];
        if (condition === null)
            return target == null;
        if (typeof condition !== 'object' || condition instanceof Date)
            return target === condition;
        if ('some' in condition)
            return Array.isArray(target) && target.some(item => matches(item, condition.some));
        if ('none' in condition)
            return !Array.isArray(target) || !target.some(item => matches(item, condition.none));
        if ('in' in condition && !condition.in.includes(target))
            return false;
        if ('contains' in condition && !String(target || '').toLowerCase().includes(String(condition.contains).toLowerCase()))
            return false;
        if ('not' in condition && (condition.not === null ? target == null : matches({ v: target }, { v: condition.not })))
            return false;
        if ('gte' in condition && !(target >= condition.gte))
            return false;
        if ('lte' in condition && !(target <= condition.lte))
            return false;
        if ('gt' in condition && !(target > condition.gt))
            return false;
        if ('lt' in condition && !(target < condition.lt))
            return false;
        const operators = ['in', 'contains', 'mode', 'not', 'gte', 'lte', 'gt', 'lt'];
        return Object.keys(condition).every(name => operators.includes(name) || matches(target, { [name]: condition[name] }));
    });
}
function filtered(rows, query = {}) {
    let result = rows.filter(item => matches(item, query.where));
    if (query.orderBy) {
        const [key, direction] = Object.entries(query.orderBy)[0];
        result = result.sort((a, b) => { const left = a[key], right = b[key]; return (left < right ? -1 : left > right ? 1 : 0) * (direction === 'desc' ? -1 : 1); });
    }
    if (query.skip)
        result = result.slice(query.skip);
    if (query.take)
        result = result.slice(0, query.take);
    return result;
}
export const prisma = new Proxy({}, { get(_target, model) {
        return {
            findMany: async (query) => filtered(await modelRows(model), query),
            findUnique: async (query) => filtered(await modelRows(model), query)[0] || await sharedRow(model, query?.where?.id) || null,
            findFirst: async (query) => filtered(await modelRows(model), query)[0] || null,
            count: async (query) => filtered(await modelRows(model), query).length,
            upsert: async () => (await modelRows(model))[0] || defaultSettings,
            create: async ({ data }) => { if (model === 'flashcard') {
                const result = await send('/api/flashcards', data);
                resetReads();
                return result;
            } const result = await send(`/api/workbench/${model}`, data); resetReads(); return result; },
            createMany: async ({ data }) => { const results = await Promise.all(data.map((item) => send(model === 'flashcard' ? '/api/flashcards' : `/api/workbench/${model}`, item))); resetReads(); return { count: results.length }; },
            update: async ({ where, data }) => { const result = await send(`/api/workbench/${model}/${where.id}`, data, 'PUT'); resetReads(); return result; },
            delete: async ({ where }) => { await spring(`/api/workbench/${model}/${where.id}`, { method: 'DELETE' }); resetReads(); },
        };
    } });
