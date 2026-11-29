// UI model contracts derived from the pinned upstream schema. No Prisma runtime or database client.
export const AccountTokenType = {"EMAIL_VERIFICATION":"EMAIL_VERIFICATION","PASSWORD_RESET":"PASSWORD_RESET"} as const
export type AccountTokenType = typeof AccountTokenType[keyof typeof AccountTokenType]
export const IntegrationProvider = {"GOOGLE":"GOOGLE","NOTION":"NOTION"} as const
export type IntegrationProvider = typeof IntegrationProvider[keyof typeof IntegrationProvider]
export const AiProvider = {"OPENAI":"OPENAI","ANTHROPIC":"ANTHROPIC","GEMINI":"GEMINI"} as const
export type AiProvider = typeof AiProvider[keyof typeof AiProvider]
export const Appearance = {"LIGHT":"LIGHT","DARK":"DARK","SYSTEM":"SYSTEM"} as const
export type Appearance = typeof Appearance[keyof typeof Appearance]
export const NoteSourceType = {"PDF":"PDF","MARKDOWN":"MARKDOWN","TXT":"TXT","DOCX":"DOCX","PPTX":"PPTX","GOOGLE_DOCS":"GOOGLE_DOCS","NOTION":"NOTION","MANUAL":"MANUAL"} as const
export type NoteSourceType = typeof NoteSourceType[keyof typeof NoteSourceType]
export const ReviewerStyle = {"COMPLETE":"COMPLETE","QUICK":"QUICK","EXAM":"EXAM","CONCEPT":"CONCEPT","DEFINITION":"DEFINITION","COMPARISON":"COMPARISON","CUSTOM":"CUSTOM"} as const
export type ReviewerStyle = typeof ReviewerStyle[keyof typeof ReviewerStyle]
export const QuizMode = {"QUIZ":"QUIZ","PRACTICE_EXAM":"PRACTICE_EXAM","MOCK_EXAM":"MOCK_EXAM","TIMED_EXAM":"TIMED_EXAM","MASTERY_TEST":"MASTERY_TEST"} as const
export type QuizMode = typeof QuizMode[keyof typeof QuizMode]
export const Difficulty = {"EASY":"EASY","NORMAL":"NORMAL","HARD":"HARD","MIXED":"MIXED"} as const
export type Difficulty = typeof Difficulty[keyof typeof Difficulty]
export const TestMode = {"REVIEW":"REVIEW","EXAM":"EXAM"} as const
export type TestMode = typeof TestMode[keyof typeof TestMode]
export const AttemptStatus = {"IN_PROGRESS":"IN_PROGRESS","COMPLETED":"COMPLETED","EXPIRED":"EXPIRED"} as const
export type AttemptStatus = typeof AttemptStatus[keyof typeof AttemptStatus]
export const ResourceType = {"NOTE":"NOTE","REVIEWER":"REVIEWER","QUIZ":"QUIZ","DIAGRAM":"DIAGRAM"} as const
export type ResourceType = typeof ResourceType[keyof typeof ResourceType]
export const MediaKind = {"UPLOADED":"UPLOADED"} as const
export type MediaKind = typeof MediaKind[keyof typeof MediaKind]
export const Permission = {"VIEW":"VIEW","EDIT":"EDIT","OWNER":"OWNER"} as const
export type Permission = typeof Permission[keyof typeof Permission]
export interface User { id: string; name: string; email: string; passwordHash: string; image: string | null; emailVerified: Date | null; passwordChangedAt: Date | null; onboardingCompletedAt: Date | null; createdAt: Date; updatedAt: Date; notes: Note[]; reviewers: Reviewer[]; quizzes: Quiz[]; diagrams: Diagram[]; media: Media[]; quizAttempts: QuizAttempt[]; sharesGiven: ResourceShare[]; sharesGranted: ResourceShare[]; publicLinksGiven: PublicResourceLink[]; settings: UserSettings | null; collections: ShareCollection[]; integrations: IntegrationConnection[]; accountTokens: AccountToken[]; flashcards: Flashcard[]; flashcardProgress: FlashcardProgress[]; flashcardReviews: FlashcardReview[]; studySessions: StudySession[]; tags: Tag[]; revisions: ResourceRevision[]; notifications: Notification[]; aiConnections: AiConnection[]; invitesGiven: ResourceInvite[]; collectionMemberships: ShareCollectionMember[]; collectionProgress: ShareCollectionProgress[]; feedbackPosts: ShareFeedback[]; feedbackReports: FeedbackReport[]; activeSessions: ActiveSession[]; workspaces: Workspace[]; workspaceMemberships: WorkspaceMember[] }
export interface Workspace { id: string; ownerId: string; owner: User; title: string; version: number; createdAt: Date; updatedAt: Date; expiresAt: Date; notes: WorkspaceNote[]; members: WorkspaceMember[] }
export interface WorkspaceNote { id: string; workspaceId: string; workspace: Workspace; title: string; content: any; version: number; updatedAt: Date }
export interface WorkspaceMember { id: string; workspaceId: string; workspace: Workspace; userId: string; user: User; permission: Permission }
export interface AccountToken { id: string; userId: string; user: User; type: AccountTokenType; tokenHash: string; expiresAt: Date; usedAt: Date | null; createdAt: Date }
export interface IntegrationConnection { id: string; userId: string; user: User; provider: IntegrationProvider; accessToken: any; refreshToken: any | null; expiresAt: Date | null; metadata: any | null; createdAt: Date; updatedAt: Date }
export interface AiConnection { id: string; userId: string; user: User; provider: AiProvider; label: string | null; apiKey: any; model: string | null; createdAt: Date; updatedAt: Date }
export interface UserSettings { id: string; userId: string; user: User; appearance: Appearance; defaultQuestionCount: number; defaultDifficulty: Difficulty; defaultQuizMode: QuizMode; showExplanations: boolean; autoSave: boolean; sidebarMode: string; sidebarCollapsed: boolean; compactLayout: boolean; reduceMotion: boolean; codeTheme: string; updatedAt: Date }
export interface ActiveSession { id: string; userId: string; user: User; userAgent: string | null; lastSeenAt: Date; createdAt: Date }
export interface Note { id: string; ownerId: string; owner: User; title: string; description: string | null; originalFilename: string | null; sourceType: NoteSourceType; sourceUrl: string | null; content: any; fileExtension: string | null; sourceExternalId: string | null; sourceSyncedAt: Date | null; archivedAt: Date | null; isFavorite: boolean; createdAt: Date; updatedAt: Date; reviewerLinks: ReviewerNote[]; tags: NoteTag[] }
export interface Diagram { id: string; ownerId: string; owner: User; title: string; data: any; schemaVersion: number; previewImage: any | null; previewMimeType: string | null; createdAt: Date; updatedAt: Date }
export interface Reviewer { id: string; ownerId: string; owner: User; title: string; description: string | null; style: ReviewerStyle; content: any; archivedAt: Date | null; isFavorite: boolean; createdAt: Date; updatedAt: Date; noteLinks: ReviewerNote[]; quizLinks: QuizReviewer[]; flashcards: Flashcard[]; tags: ReviewerTag[] }
export interface ReviewerNote { reviewerId: string; reviewer: Reviewer; noteId: string; note: Note }
export interface Quiz { id: string; ownerId: string; owner: User; title: string; description: string | null; mode: QuizMode; configuration: any; questions: any; archivedAt: Date | null; isFavorite: boolean; createdAt: Date; updatedAt: Date; reviewerLinks: QuizReviewer[]; attempts: QuizAttempt[]; tags: QuizTag[] }
export interface QuizReviewer { quizId: string; quiz: Quiz; reviewerId: string; reviewer: Reviewer }
export interface QuizAttempt { id: string; userId: string; user: User; quizId: string; quiz: Quiz; score: number; totalQuestions: number; answers: any }
export interface Flashcard { id: string; ownerId: string; owner: User; reviewerId: string | null; reviewer: Reviewer | null; front: string; back: string; sourceText: string | null; createdAt: Date; updatedAt: Date; progress: FlashcardProgress[]; reviews: FlashcardReview[] }
export interface FlashcardProgress { id: string; userId: string; user: User; flashcardId: string; flashcard: Flashcard; dueAt: Date; intervalDays: number; easeFactor: number; repetitions: number; lapses: number; lastGrade: number | null; updatedAt: Date }
export interface FlashcardReview { id: string; userId: string; user: User; flashcardId: string; flashcard: Flashcard; grade: number; reviewedAt: Date }
export interface StudySession { id: string; userId: string; user: User; reviewed: number; correct: number; startedAt: Date; completedAt: Date | null }
export interface Tag { id: string; ownerId: string; owner: User; name: string; color: string | null; createdAt: Date; notes: NoteTag[]; reviewers: ReviewerTag[]; quizzes: QuizTag[] }
export interface NoteTag { noteId: string; note: Note; tagId: string; tag: Tag }
export interface ReviewerTag { reviewerId: string; reviewer: Reviewer; tagId: string; tag: Tag }
export interface QuizTag { quizId: string; quiz: Quiz; tagId: string; tag: Tag }
export interface ResourceRevision { id: string; ownerId: string; owner: User; resourceId: string; resourceType: ResourceType; snapshot: any; createdAt: Date }
export interface Notification { id: string; userId: string; user: User; type: string; title: string; message: string | null; href: string | null; readAt: Date | null; createdAt: Date }
export interface Media { id: string; ownerId: string; owner: User; kind: MediaKind; mimeType: string; data: any; createdAt: Date }
export interface ResourceShare { id: string; resourceId: string; resourceType: ResourceType; ownerId: string; owner: User; userId: string; user: User; permission: Permission; createdAt: Date }
export interface ResourceInvite { id: string; resourceId: string; resourceType: ResourceType; ownerId: string; owner: User; email: string; permission: Permission; expiresAt: Date; createdAt: Date }
export interface PublicResourceLink { id: string; resourceId: string; resourceType: ResourceType; ownerId: string; owner: User; token: string; createdAt: Date; updatedAt: Date }
export interface ShareCollection { id: string; ownerId: string; owner: User; slug: string; title: string; subtitle: string | null; description: string | null; tocTitle: string; kind: string; subjects: any; isPublished: boolean; linkPermission: Permission; allowExport: boolean; isFavorite: boolean; passwordHash: any | null; expiresAt: Date | null; createdAt: Date; updatedAt: Date; items: ShareCollectionItem[]; feedback: ShareFeedback[]; members: ShareCollectionMember[]; progress: ShareCollectionProgress[] }
export interface ShareCollectionMember { id: string; collectionId: string; collection: ShareCollection; userId: string; user: User; permission: Permission; allowExport: boolean; createdAt: Date }
export interface ShareCollectionProgress { id: string; collectionId: string; collection: ShareCollection; userId: string; user: User; lastItemId: string | null; bookmarks: any; lastAccessedAt: Date; updatedAt: Date }
export interface ShareCollectionItem { id: string; collectionId: string; collection: ShareCollection; resourceType: ResourceType; resourceId: string; subjectId: string | null; position: number; createdAt: Date }
export interface ShareFeedback { id: string; collectionId: string; collection: ShareCollection; resourceType: ResourceType | null; resourceId: string | null; authorName: string | null; authorUserId: string | null; authorUser: User | null; parentId: string | null; parent: ShareFeedback | null; replies: ShareFeedback[]; message: string; updatedAt: Date; createdAt: Date; reports: FeedbackReport[] }
export interface FeedbackReport { id: string; feedbackId: string; feedback: ShareFeedback; userId: string; user: User; reason: string | null; createdAt: Date }
export interface RateLimitBucket { key: string; count: number; windowStart: Date; expiresAt: Date }
export namespace Prisma { export type ReviewerInclude = Record<string, unknown>; export type InputJsonValue = any; export type InputJsonObject = Record<string, any>; export type TransactionClient = any; export const TransactionIsolationLevel = { Serializable: "Serializable" }; export class PrismaClientKnownRequestError extends Error { code = "" }; export const sql = (parts: TemplateStringsArray, ...args: unknown[]) => ({ parts, args }) }
