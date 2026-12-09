import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const testsDir = path.dirname(fileURLToPath(import.meta.url))
const frontendDir = path.resolve(testsDir, '..')

function collectDisallowedFiles(dir, disallowed = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') {
      continue
    }
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectDisallowedFiles(fullPath, disallowed)
    } else if (/\.(ts|tsx|mjs)$/i.test(entry.name)) {
      disallowed.push(path.relative(frontendDir, fullPath))
    }
  }
  return disallowed
}

describe('frontend structure and routes', () => {
  it('index.html references /src/main.jsx', () => {
    const html = fs.readFileSync(path.join(frontendDir, 'index.html'), 'utf8')
    assert.match(html, /src="\/src\/main\.jsx"/)
    assert.doesNotMatch(html, /src="\/src\/main\.tsx"/)
  })

  it('tailwind.config.js includes ./src/**/*.{js,jsx}', async () => {
    const configPath = path.join(frontendDir, 'tailwind.config.js')
    assert.equal(fs.existsSync(configPath), true, 'tailwind.config.js must exist')
    const { default: tailwindConfig } = await import(new URL('../tailwind.config.js', import.meta.url))
    assert.ok(
      Array.isArray(tailwindConfig.content) &&
        tailwindConfig.content.includes('./src/**/*.{js,jsx}'),
      'tailwind.config.js content must include ./src/**/*.{js,jsx}'
    )
  })

  it('src/App.jsx registers all public and protected routes', () => {
    const appSource = fs.readFileSync(path.join(frontendDir, 'src', 'App.jsx'), 'utf8')

    const expectedRoutes = [
      '/',
      '/login',
      '/register',
      '/forgot-password',
      '/reset-password',
      '/verify-email',
      '/guest',
      '/walkthrough',
      '/walkthrough/:slug',
      '/privacy-policy',
      '/terms-of-service',
      '/s/:token',
      '/c/:slug',
      '/dashboard',
      '/library',
      '/notes',
      '/notes/:id',
      '/reviewers',
      '/reviewers/:id',
      '/quizzes',
      '/quizzes/:id/take',
      '/quizzes/:id/results',
      '/attempts/:id',
      '/favorites',
      '/archive',
      '/search',
      '/study',
      '/flashcards',
      '/study/review',
      '/study/flashcards/:reviewerId',
      '/progress',
      '/books',
      '/books/:id',
      '/notebooks',
      '/notebooks/:id',
      '/shared',
      '/workspaces',
      '/workspaces/:id',
      '/notifications',
      '/settings',
      '/onboarding',
    ]

    for (const routePath of expectedRoutes) {
      assert.ok(
        appSource.includes(`path="${routePath}"`),
        `Expected src/App.jsx to register route "${routePath}"`
      )
    }

    assert.match(appSource, /<Route\s+element=\{\s*<ProtectedRoute\s*\/>\s*\}>/)
  })

  it('no .ts, .tsx, or .mjs files remain under frontend/ (excluding node_modules and dist)', () => {
    const remaining = collectDisallowedFiles(frontendDir)
    assert.deepEqual(remaining, [])
  })
})

