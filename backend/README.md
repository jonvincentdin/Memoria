# Memoria backend

One Java 17 Spring Boot application built with the Maven wrapper in this folder.
The canonical entry is `src/main/java/com/csit321g1/lukydizy/memoria/MemoriaApplication.java`.
Open the repository root (or `Memoria.code-workspace`), then open this canonical
entry and use Java's Run button or the `MemoriaApplication` launch configuration.
The launch configuration selects the Maven project, backend working directory,
and local PostgreSQL connection.

If VS Code was open before the directory flattening, its old folder workspace can
retain a duplicate `memoria` project pointing at `backend/memoria`. If Run reports
`SpringApplication cannot be resolved`, inspect the launch command: a classpath
containing only `jdt.ls-java-project/bin` means Java is treating the entry point as
a loose file instead of importing `backend/pom.xml`.

Run **Java: Clean Java Language Server Workspace**, allow the restart, and wait
for the Maven import/build to finish. Reopen the canonical entry above. The
`memoria` project should point to `backend`, with a Maven Dependencies container.
Keep one `MemoriaApplication` launch entry with `projectName: memoria`; remove any
duplicate generated entry that contains only `mainClass`. Do not recreate the old
nested application directory or add Spring jars manually to the project.

**Terminal > Run Task > Backend: run (Local PostgreSQL)** runs the Maven wrapper
without depending on the Java language server's project cache. Stop any running
backend before starting another instance on port 8080.

## Feature packages

Code lives under `com.csit321g1.lukydizy.memoria`. Each feature owns its controller,
DTOs, services, entities, and repositories. Tests mirror those boundaries.

| Package | Responsibility | API prefix |
| --- | --- | --- |
| `auth` | Registration, login, session, CSRF, email verification and password reset | `/api/auth` |
| `users` | Account operations and current-user settings | `/api/users`, `/api/account` |
| `notes` | CRUD, import and archive/restore | `/api/notes` |
| `reviewers` | Reviewers and linked notes | `/api/reviewers` |
| `quizzes` | Authoring, linked reviewers and taking | `/api/quizzes` |
| `attempts` | Grading, saved attempts and results | `/api/attempts` |
| `flashcards` | Cards, reviews, scheduling and progress | `/api/flashcards` |
| `sharing` | Public view links, invitations (view/edit) and Book publishing with password/expiry | `/api/share`, `/api/public` |
| `ai` | Encrypted personal provider keys, shared key and generation | `/api/ai` |
| `integrations` | Google Drive and Notion OAuth, document lists and note import | `/api/integrations`, `/api/notes/import/{google,notion}` |
| `workspaces` | Three-day shared workspaces: members, versioned note saves, conflict detection | `/api/workspaces` |
| `workbench` | Owned preferences, metadata, diagrams, collections and drafts | `/api/workbench` |
| `shared.security` | Sessions, BCrypt, CSRF and current user | Shared |
| `shared.error` | Error payloads and exception handling | Shared |

Keep the application class above every feature for Spring component/entity/repository
discovery. Add new domains as sibling packages, not global controller/service folders.

## Run and verify

Configure PostgreSQL using [SETUP.md](../SETUP.md).

```powershell
.\mvnw.cmd spring-boot:run
.\mvnw.cmd clean test
.\mvnw.cmd package
java -jar target/memoria-0.0.1-SNAPSHOT.jar
```

Use `sh ./mvnw` on macOS/Linux. Health: <http://localhost:8080/actuator/health>.
The backend does not serve the frontend at `/`.
Tests activate `application-test.properties` and use in-memory H2.

File imports keep their full extracted text, with no note-body character cap.
The 5 MB upload limit and non-empty content/title validation still apply. Imported
notes can be edited and saved without shortening their contents.

## Configuration

| Variable | Default / purpose |
| --- | --- |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/memoria` |
| `SPRING_DATASOURCE_USERNAME` | `memoria` locally |
| `SPRING_DATASOURCE_PASSWORD` | Local development password; override for your database |
| `SPRING_PROFILES_ACTIVE` | Local by default; `supabase` for explicitly configured hosted access |
| `SERVER_PORT` | `8080` |
| `SESSION_COOKIE_SECURE` | `false` locally; `true` by default for Supabase |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` | SMTP server for verification codes and reset links. Unset = email features report "not configured" |
| `MAIL_FROM` | Sender address, e.g. `Memoria <no-reply@example.com>`; required with the SMTP host |
| `APP_BASE_URL` | Frontend address used in emailed links and OAuth redirects; `http://localhost:5173` |
| `AI_KEY_ENCRYPTION_SECRET` | Long random secret that encrypts saved personal AI keys (AES-256-GCM). Unset = personal keys unavailable. Don't change it later or saved keys stop working |
| `AI_SYSTEM_PROVIDER`, `AI_SYSTEM_API_KEY`, `AI_SYSTEM_MODEL` | Optional shared "Memoria AI" key (`OPENAI`, `ANTHROPIC` or `GEMINI`) |
| `AI_SYSTEM_BASE_URL` | Optional OpenAI-compatible gateway for the shared key |
| `INTEGRATION_ENCRYPTION_SECRET` | Long random secret that encrypts stored Google/Notion tokens (AES-256-GCM). Required for both connections |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth web client; scope `drive.file`. Redirect URI: `<APP_BASE_URL>/api/integrations/google/callback` |
| `GOOGLE_PICKER_API_KEY`, `GOOGLE_APP_ID` | Browser API key and Cloud project number for the Drive picker |
| `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET` | Notion public integration. Redirect URI: `<APP_BASE_URL>/api/integrations/notion/callback` |

With email configured, new accounts must enter a six-digit code (15 minutes, 5 tries)
before signing in, and reset links work once for 30 minutes. Only SHA-256 hashes of
codes and links are stored. Accounts created while email was off are not blocked.

The CLI does not automatically load `.env.local`. Export variables or use VS Code's
launch entry with `envFile`. Never put credentials in the frontend.
Existing Hibernate schema-update behavior is retained: use an isolated development
database and design reviewed migrations before production.

Old implementation/test guides were moved to [docs/reference/](../docs/reference/);
their package paths describe the previous structure.
