# X-Ray View

An evidence-first project brief builder that turns informal client requests into structured, traceable briefs, deliverables checklists, and prioritized clarification questions — built by **Team Impossible** (*Bysani Naga Beerendra Reddy* & *Sasanapuri Rohith*, **Annamacharya University**).

## Folder Structure

```text
d:\x-ray\
├── frontend\               # React + TypeScript + Vite UI
│   ├── public\             # Logo assets (logo-mark.png, logo.jpg, favicon.svg)
│   ├── src\
│   │   ├── components\     # Dashboard, X-Ray View, Classification, Outputs, Rules, Effects
│   │   ├── styles\         # Design tokens, global layout, dashboard, cinema effects
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── tsconfig*.json
│   └── vite.config.ts
├── backend\                # Pure TypeScript Rule Engine + Optional Local Node HTTP API
│   ├── src\
│   │   ├── engine\         # analyzer, rules, samples, types, workspace + Vitest tests
│   │   └── server.ts       # Optional zero-dependency local API (http://127.0.0.1:3001)
│   └── tsconfig.json
└── package.json            # Root scripts for frontend, backend, tests & builds
```

## Commands

```powershell
# Run frontend dev server (http://127.0.0.1:5173)
npm run dev

# Build & start optional local backend API (http://127.0.0.1:3001)
npm run build:backend
npm run start:backend

# Run all backend unit tests
npm test

# Build both backend and frontend
npm run build
```

## Privacy & Architecture

- The frontend imports the pure TypeScript engine directly via `@engine/*` so client messages are processed **100% locally in the browser** (zero external AI or remote API calls).
- The `backend/` package also exposes an optional local-only HTTP API (`GET /api/health`, `GET /api/samples`, `GET /api/tests`, `POST /api/analyze`) for headless verification or future integration.
