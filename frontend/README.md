# Memoria frontend

A fresh React/TypeScript Vite project copying the UI from
[DandD-Official/Memoria](https://github.com/DandD-Official/Memoria), pinned to
`88ec3d1783913726f852048c1e7998b68d512e71`. Spring owns persistent data.
See [port scope and provenance](../docs/frontend-port.md).

Use Node.js 24 LTS and start the backend on port 8080:

```powershell
npm ci
npm run dev
```

Open http://localhost:5173. Optional `.env.local`: `BACKEND_URL=http://localhost:8080`.
This configures the Vite proxy. Never put credentials here.

```powershell
npm test
npm run lint
npm run build
npm run preview
```

Preview runs on port 4173; allow that origin in Spring for writes. Production hosting
must route `/api` to Spring, preserve session cookies and serve `index.html` for
other application paths. Vite's development proxy is not a production API server.

- `src/pages`: copied views and original styles.
- `src/components`: copied controls, readers and editors.
- `src/compat`: Vite navigation, links and session adapters.
- `src/integration`: Spring transport, contract translation and downloads.
- `src/lib/db`: browser read model; no Prisma client or database connection.
- `public/brand/memoria`: supplied brand archive assets.

Lint covers the adapters and integration code. TypeScript checks all copied views.
Transport tests cover cookies, CSRF, multipart requests, errors and caching.
Cloud providers, collaboration, email and offline sync need additional backend work.
