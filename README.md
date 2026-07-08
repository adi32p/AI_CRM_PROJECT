# AI CRM Importer

Upload any CSV — a Facebook Lead export, a Google Ads export, a real-estate
sheet, a sales report, anything — and let an LLM map it into a clean
GrowEasy CRM record. No manual column mapping, ever.

The hard part isn't parsing CSVs. It's understanding that "Client", "Lead
Prospect" and "Full Name" all mean the same thing. That's the job Llama 3.3 70B
(via Groq) does here, batch by batch.

---

## 1. Project structure

```
project/
├── frontend/     Next.js 15 + TypeScript + Tailwind dashboard
├── backend/      Express + TypeScript API, Gemini integration
└── README.md     You are here
```

## 2. Architecture

```
┌──────────────────┐        1. Upload CSV        ┌──────────────────────┐
│                  │ ───────────────────────────▶ │                      │
│   Next.js App    │                              │   Express API        │
│  (Vercel)        │        2. { jobId }          │  (Railway)           │
│                  │ ◀─────────────────────────── │                      │
│  - Local preview │                              │  ┌────────────────┐  │
│  - Poll status   │        3. GET /status         │  │ CSV Service    │  │
│  - Render result │ ───────────────────────────▶ │  │ (parse, dedupe)│  │
│                  │ ◀─────────────────────────── │  └───────┬────────┘  │
└──────────────────┘        4. progress            │          │ batches   │
                                                     │  ┌───────▼────────┐  │
                                                     │  │ AI Service     │  │
                                                     │  │ (Groq/Llama,   │  │
                                                     │  │  25 rows/call, │  │
                                                     │  │  3 retries)    │  │
                                                     │  └───────┬────────┘  │
                                                     │          │          │
                                                     │  ┌───────▼────────┐  │
                                                     │  │ In-memory Job  │  │
                                                     │  │ Store          │  │
                                                     │  └────────────────┘  │
                                                     └──────────────────────┘
                                                                │
                                                                ▼
                                                     Groq (Llama 3.3 70B)
```

**Flow**

1. User drops a CSV → parsed **locally** with PapaParse for an instant preview.
   Nothing touches the server yet.
2. User clicks **Confirm Import** → the raw file is uploaded to
   `POST /api/upload`. The backend parses it, splits it into batches of 25
   rows, and starts an async job. It responds immediately with a `jobId`.
3. The frontend polls `GET /api/upload/:jobId/status` every ~1.2s to drive
   the progress bar, current batch, and ETA (derived from the running
   average batch duration).
4. Each batch is sent to Groq (Llama 3.3 70B) with a system prompt describing the
   GrowEasy CRM schema and semantic mapping rules. Failed batches are
   retried up to 3 times with exponential backoff; a batch that never
   succeeds is marked fully skipped rather than silently dropped.
5. Once every batch is done, duplicate records (matched on email or phone)
   are removed, and the frontend fetches `GET /api/upload/:jobId/result`
   for the final table, stats, and CSV export.

## 3. Backend structure

```
backend/src/
├── server.ts              entry point
├── app.ts                 express app, middleware wiring
├── config/env.ts          typed env access, no hardcoded values
├── routes/                upload.routes.ts
├── controllers/           upload.controller.ts
├── services/
│   ├── csv.service.ts      CSV parsing + duplicate detection
│   ├── prompt.service.ts   system + batch prompt construction
│   └── ai.service.ts       AI calls (Groq/OpenAI-compatible), JSON validation, retries
├── jobs/importJob.service.ts  in-memory job store + async batch orchestration
├── middlewares/            error handling, rate limiting, multer upload
├── types/                  CrmRecord, ImportJob, API response shapes
└── utils/                  logger, batching/sleep helpers
```

## 4. Setup

### Prerequisites
- Node.js 20+
- A Groq API key ([console.groq.com](https://console.groq.com)) — free, no card required

### Backend

```bash
cd backend
cp .env.example .env
# edit .env and set GROQ_API_KEY
npm install
npm run dev        # http://localhost:8080
```

### Frontend

```bash
cd frontend
cp .env.local.example .env.local
# edit .env.local if your backend isn't on localhost:8080
npm install
npm run dev         # http://localhost:3000
```

## 5. Environment variables

**backend/.env**

| Variable | Description | Default |
|---|---|---|
| `PORT` | API port | `8080` |
| `NODE_ENV` | environment | `development` |
| `FRONTEND_ORIGIN` | allowed CORS origin | `http://localhost:3000` |
| `GROQ_API_KEY` | your Groq API key | *(required)* |
| `GROQ_MODEL` | Groq model name | `llama-3.3-70b-versatile` |
| `AI_BASE_URL` | AI provider base URL | `https://api.groq.com/openai/v1` |
| `BATCH_SIZE` | rows sent to AI per call | `25` |
| `MAX_RETRIES` | retries per failed batch | `3` |
| `RATE_LIMIT_WINDOW_MS` | upload rate-limit window | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | max uploads per window | `20` |

**frontend/.env.local**

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | base URL of the backend API |

## 6. Deployment

**Backend → Railway**
1. Push `backend/` as its own service (or set the root directory to `backend`).
2. Set the environment variables from the table above in Railway's dashboard.
3. Build command: `npm run build` · Start command: `npm run start`.

**Frontend → Vercel**
1. Import the repo, set the root directory to `frontend`.
2. Set `NEXT_PUBLIC_API_BASE_URL` to your Railway backend URL.
3. Deploy — Vercel auto-detects Next.js.

## 7. Design notes

The UI leans into a "control room for messy data" feel: a dark slate
canvas, a mint/teal accent reserved for AI actions and success states, and
monospace type for raw data cells so users can visually tell "structured
CRM output" apart from "raw spreadsheet value" at a glance. Light mode is
available via the toggle in the header.

## 8. Known limitations / next steps

- Job state is stored in-memory, which is fine for a single instance but
  won't survive a restart or scale horizontally. A Redis-backed store would
  fix that with no change to the API contract.
- Very large CSVs (100k+ rows) would benefit from a streaming parser on the
  backend instead of buffering the whole file in memory.
- Table virtualization (e.g. `@tanstack/react-virtual`) would help once
  result sets grow into the tens of thousands of rows; pagination is used
  here to keep the bundle lean.
