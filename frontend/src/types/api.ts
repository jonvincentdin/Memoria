/**
 * ============================================================================
 * FILE: src/types/api.ts
 * PURPOSE:
 *   Defines TypeScript interfaces that match the Spring Boot backend DTOs
 *   (Data Transfer Objects) 1-to-1.
 *
 * PRESENTATION NOTE (Backend Data Structures):
 *   Every interface here mirrors a Java `record` inside:
 *   `backend/src/main/java/com/csit321g1/lukydizy/memoria/`
 * ============================================================================
 */

// --- Auth & User (mirrors UserDto.java) ---

export interface UserProfile {
  userId: string
  name: string
  email: string
  createdAt: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
}

// --- Notes (mirrors NoteDto.java) ---

export interface NoteRequest {
  title: string
  content: string
}

export interface Note {
  id: string
  title: string
  content: string
  sourceType: string
  sourceFilename: string | null
  archived: boolean
  archivedAt: string | null
  createdAt: string
}

// --- Reviewers (mirrors ReviewerDto.java & ReviewerNoteDto.java) ---

export interface LinkedNote {
  id: string
  title: string
}

export interface ReviewerRequest {
  title: string
  style: string
  content: string
  noteIds: string[]
}

export interface Reviewer {
  id: string
  title: string
  style: string
  content: string
  createdAt: string
  notes: LinkedNote[]
}

// --- Quizzes & Attempts (mirrors QuizDto.java & QuizAttemptDto.java) ---

export interface QuizQuestion {
  text: string
  choices?: string[] | null
  correctIndex?: number | null
  structured?: {
    id?: string
    type?: string
    question?: string
    choices?: string[]
    explanation?: string
    sourceSection?: string
  } | null
}

export interface LinkedReviewer {
  id: string
  title: string
}

export interface QuizRequest {
  title: string
  mode: 'PRACTICE'
  questions: QuizQuestion[]
  reviewerIds: string[]
}

export interface Quiz {
  id: string
  title: string
  mode: string
  questions: QuizQuestion[]
  createdAt: string
  hasAttempts: boolean
  reviewers: LinkedReviewer[]
}

export interface QuizTakeQuestion {
  text: string
  choices: string[]
}

export interface QuizTakeResponse {
  title: string
  questions: QuizTakeQuestion[]
}

export interface AnswerSelection {
  questionIndex: number
  choiceIndex?: number | null
  answer?: unknown
}

export interface AttemptSubmissionRequest {
  answers: AnswerSelection[]
}

export interface QuizAttempt {
  id: string
  quizId: string
  quizTitle: string
  score: number
  totalQuestions: number
  percentage: number
  status: string
  completedAt: string
  answerDetails: string | null
}

// --- Flashcards (mirrors FlashcardDto.java) ---

export interface FlashcardRequest {
  reviewerId: string
  front: string
  back: string
}

export interface Flashcard {
  id: string
  reviewerId: string
  front: string
  back: string
  createdAt: string
  repetitionCount: number
  intervalDays: number
  easeFactor: number
  lastRating: number | null
  lastReviewedAt: string | null
  nextReviewAt: string | null
  due: boolean
  status: 'NEW' | 'LEARNING' | 'MASTERED' | string
}

export interface FlashcardReviewResponse {
  reviewId: string
  flashcardId: string
  rating: number
  repetitionCount: number
  intervalDays: number
  easeFactor: number
  reviewedAt: string
  nextReviewAt: string
  status: string
}

export interface FlashcardProgress {
  totalCards: number
  dueCards: number
  newCards: number
  learningCards: number
  masteredCards: number
  totalReviews: number
  reviewsToday: number
  averageRating: number | null
  lastReviewedAt: string | null
  nextDueAt: string | null
}
