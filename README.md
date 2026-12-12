# Student Support Navigator

**From "I need help" to "I've got the right help."**

[![CI](https://github.com/muskaansinghla/student-support-navigator/actions/workflows/ci.yml/badge.svg)](https://github.com/muskaansinghla/student-support-navigator/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-149eca)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ecf8e)
![Ollama](https://img.shields.io/badge/Ollama-local%20AI-black)
![License](https://img.shields.io/badge/license-MIT-blue)

Students shouldn't have to know which department can help them. Student Support Navigator lets a student describe a problem in their own words, suggests the right university support teams, hands the request to a named staff member, and tracks it until the student confirms it is resolved.

![Get support flow](docs/screenshots/get-support.png)

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Demo accounts](#demo-accounts)
- [Project structure](#project-structure)
- [Privacy and safety](#privacy-and-safety)
- [AI approach and results](#ai-approach-and-results)
- [Testing](#testing)
- [Known limits](#known-limits)
- [Roadmap](#roadmap)
- [Team](#team)

## Features

**Student portal**

- Three-step request flow: describe the problem, review the suggested teams, confirm who can read it.
- AI suggestions with a short reason for each team. The student can change categories and edit the summary.
- One concern can go to several departments at once, each with its own request.
- Live status tracker, next-step card, message thread and full history for every request.
- "Need help now?" is one tap away on every page, with emergency and helpline numbers.
- The student confirms when a request is resolved, or reopens it, and can rate the support.

**Staff dashboard**

- Overview with open, urgent, overdue and resolved counts, requests by category, average time to accept and how often staff corrected the AI.
- Queue with tabs for my requests, new, follow-ups and all, plus search and filters. Urgent requests stay on top.
- Accept a request, move it through each status, set a next step and a private follow-up date.
- Change urgency or send a request to another department, with a reason saved in the history.
- Internal notes that students never see.
- A Triage Coordinator role reviews unclear, "Other" and safety-flagged requests before they reach a department.

**Works without AI.** If Ollama is not running, a keyword classifier takes over and the user notices nothing except the label "Suggested by keyword match".

## Screenshots

| Sign in | Student home |
| --- | --- |
| ![Sign in](docs/screenshots/login.png) | ![Student home](docs/screenshots/student-home.png) |
| **Request tracking** | **Staff overview** |
| ![Request tracking](docs/screenshots/student-request.png) | ![Staff overview](docs/screenshots/staff-overview.png) |

![Staff request view](docs/screenshots/staff-request.png)

## How it works

```mermaid
flowchart LR
    A[Student describes concern] --> B{Safety phrases?}
    B -- yes --> H[Show help numbers now<br/>mark urgent]
    B -- no --> C[Classify with Ollama]
    H --> C
    C -- fails or slow --> K[Keyword fallback]
    C --> R[Student reviews and confirms]
    K --> R
    R --> S[(Supabase: one case,<br/>one request per team)]
    S --> Q{Needs review?}
    Q -- yes --> CO[Coordinator queue]
    Q -- no --> D[Department queue]
    CO --> D
    D --> AC[Staff accepts and sets next step]
    AC --> T[Student tracks, replies, confirms]
```

**Request statuses**

| Status | Meaning |
| --- | --- |
| Submitted | Waiting for coordinator review (only requests that need review start here) |
| Assigned | In a department's queue, nobody owns it yet |
| Accepted | A named staff member owns it |
| In Progress | Work has started |
| Awaiting Student | Staff need a reply from the student |
| Resolved | Staff think it is done; the student is asked to confirm |
| Closed | The student confirmed, withdrew it, or 7 days passed without a reply |

**Response targets:** Urgent within 1 hour, Priority within 24 hours, Routine within 72 hours. Requests that miss the target are flagged as overdue.

## Tech stack

| Layer | Tool |
| --- | --- |
| Frontend | React 19, Vite, React Router |
| Styling | Tailwind CSS 4, Motion for animations, lucide-react icons |
| Backend | Supabase: Postgres, Auth, Row Level Security, SQL functions, Realtime |
| Containers | Docker Compose: app served by nginx, plus Ollama |
| AI | Ollama running `qwen2.5:3b` locally, output checked with Zod |
| Charts | Recharts |
| Tests and quality | Vitest, ESLint, Prettier, GitHub Actions |

There is no separate backend server. All writes go through SQL functions that check permissions and allowed status changes, so the browser cannot skip a rule.

## Getting started

There are two ways to run the project. **Option A runs everything on your own PC with Docker** and needs no accounts or keys. Option B uses a Supabase cloud project.

### Prerequisites

| Tool | Version | Needed for | Check with |
| --- | --- | --- | --- |
| Git | any recent | both | `git --version` |
| Node.js | 20.19 or newer | both | `node -v` |
| Docker Desktop | any recent | Option A | `docker --version` |
| Ollama | any recent | Option B only, optional | `ollama -v` |

On Windows, Docker Desktop needs WSL 2. Restart the PC after installing it and keep Docker Desktop open while you work.

### Option A: everything local with Docker (recommended)

Each person gets their own database, filled with the same demo data from this repo. No Supabase account and no keys to copy.

```bash
git clone https://github.com/muskaansinghla/student-support-navigator.git
cd student-support-navigator
npm install
npm run db:start
npm run setup:local
docker compose up --build
```

| Step | What happens |
| --- | --- |
| `npm install` | Installs the packages, including the Supabase CLI |
| `npm run db:start` | Starts Supabase in Docker and creates the tables from `supabase/migrations`. The first run downloads images and takes several minutes |
| `npm run setup:local` | Writes `.env` with the local keys and creates the demo accounts |
| `docker compose up --build` | Builds the app and starts it with Ollama. The first run downloads the `qwen2.5:3b` model (about 2 GB) |

Open [http://localhost:5173](http://localhost:5173). AI suggestions start working once the model download finishes; until then the keyword fallback is used.

**NVIDIA GPU:** to let Ollama use the GPU, start with:

```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up --build
```

**Stop everything:** press `Ctrl+C`, then:

```bash
docker compose down
npm run db:stop
```

Your data is kept. Next time, run `npm run db:start` and `docker compose up`.

**Start over with fresh demo data:** `npm run db:reset`, then `npm run seed`.

| Local service | Address |
| --- | --- |
| App | http://localhost:5173 |
| Supabase Studio (database dashboard) | http://localhost:54323 |
| Supabase API | http://localhost:54321 |
| Postgres | `postgresql://postgres:postgres@localhost:54322/postgres` |

### Option B: Supabase cloud

1. Create a free project on [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the whole of [`supabase/migrations/20261212000000_schema.sql`](supabase/migrations/20261212000000_schema.sql) and click **Run**.
3. Copy `.env.example` to `.env` and fill in the values:

| Variable | Where to find it |
| --- | --- |
| `VITE_SUPABASE_URL` | Integrations → Data API → API URL, without `/rest/v1/` (looks like `https://abcdefgh.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Project Settings → API Keys → anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API Keys → service_role / secret key (used only by the seed script) |
| `VITE_OLLAMA_MODEL` | Model name, `qwen2.5:3b` by default |

4. Create the demo accounts, get the model and start the app:

```bash
npm run seed
ollama pull qwen2.5:3b
npm run dev
```

Never commit `.env`. It is already in `.gitignore`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app with hot reload |
| `npm run build` | Builds for production into `dist/` |
| `npm run lint` | Checks code style |
| `npm test` | Runs the unit tests |
| `npm run seed` | Creates demo accounts and sample requests |
| `npm run evaluate` | Compares the model and the keyword fallback on 60 test cases |
| `npm run db:start` / `db:stop` | Starts or stops the local Supabase in Docker |
| `npm run db:reset` | Rebuilds the local database from the migrations |
| `npm run setup:local` | Writes `.env` for the local Supabase and seeds demo data |

## Demo accounts

Every account uses the password **`Demo@2026`**. The login page also has one-click buttons for the main ones.

| Email | Name | Role |
| --- | --- | --- |
| `ananya@demo.edu` | Ananya Rao | Student |
| `rahul@demo.edu` | Rahul Mehta | Student |
| `priya@demo.edu` | Priya Sharma | Student |
| `finaid@demo.edu` | Neha Kapoor | Financial Aid |
| `advisor@demo.edu` | Arjun Sethi | Academic Advisor |
| `counsellor@demo.edu` | Dr. Meera Iyer | Counselling Team |
| `support@demo.edu` | Vikram Rao | Student Support Team |
| `itsupport@demo.edu` | Rohan Das | IT Support |
| `coordinator@demo.edu` | Kavya Nair | Triage Coordinator |

**Suggested demo:** open two browser windows. Sign in as Ananya in one and Neha (Financial Aid) in the other. As Ananya, submit *"I'm struggling with my studies because of financial problems, and I don't know whom to approach."* Watch it arrive in Neha's queue, accept it, set a next step and send a message. Ananya's page updates live.

## Project structure

```
student-support-navigator/
├── src/
│   ├── components/      Shared UI: shell, cards, messages, timeline, help panel
│   ├── context/         Signed-in user and profile
│   ├── hooks/           Data loading and Realtime subscriptions
│   ├── lib/             Constants, formatting, styles, Supabase client
│   ├── pages/
│   │   ├── student/     Home, Get Support, My Requests, request detail, Resources
│   │   └── staff/       Overview, Queue, request detail
│   └── services/        AI, keyword classifier, safety rules, triage, database calls
├── supabase/          Migrations: tables, Row Level Security, SQL functions, reference data
├── scripts/             Seed and evaluation scripts
├── tests/               Unit tests and the 60-case test set
└── docs/screenshots/
```

## Privacy and safety

- **Row Level Security** on every table. Students see only their own requests. Staff see only their department's requests.
- **Well-being stays private.** When a concern includes Mental Well-being, other departments see the summary the student approved, never the original text.
- **The student decides who reads it.** The confirm step lists every team and asks for consent before sending.
- **Text stays local.** The language model runs on the same machine through Ollama. Nothing is sent to an outside AI service.
- **Safety first, AI second.** A rule-based check runs before the model. A match shows emergency numbers right away and marks the request Urgent. The model can raise a concern for review but can never lower urgency.
- **No diagnosis.** The prompt forbids naming medical or mental health conditions.
- **Not an emergency service.** This is stated in the help panel, with 112 and the Tele-MANAS helpline (14416) always one tap away.

## AI approach and results

The model gets a short system prompt, one worked example and a JSON schema passed in Ollama's `format` field, with temperature 0. Every reply is checked with Zod. Unknown categories, bad JSON or a reply slower than 15 seconds all fall back to the keyword classifier.

Requests go to coordinator review when confidence is below 0.6, a safety phrase matches, the model flags a possible risk, more than two categories are chosen, or the category is Other.

Run `npm run evaluate` with Ollama running to compare both methods on [`tests/cases.json`](tests/cases.json): 60 messages across all six categories, including Hinglish, vague, multi-category and safety cases. The keyword fallback scores 97% on this set, partly because its keyword lists were tuned on it.

## Testing

```bash
npm test
```

Unit tests cover the safety rules, keyword classifier, urgency and review rules, detection of student changes, and validation of model replies. GitHub Actions runs lint, tests and a production build on every push and pull request.

The database rules were also tested by signing in as each role and checking that students cannot see each other's requests, staff cannot read well-being text from other departments, students never see internal notes, and status moves outside the allowed flow are rejected.

## Known limits

- Keyword safety rules are not a clinical tool and will miss some wording.
- Ollama has to run on the same machine as the app (in Docker or installed directly).
- University single sign-on is simulated with demo accounts.
- The demo campus security number is a placeholder.

## Roadmap

- Book a time slot straight from the next-step card
- Email notifications
- Saved reply templates for staff
- Voice input

## Restoring an older version

Every step of the build is a separate commit, so any earlier state can be brought back:

```bash
git log --oneline              # find the commit you want
git checkout <commit-id>       # look at that version
git checkout main              # come back to the latest
git revert <commit-id>         # undo one commit on main and keep history
```


## License

[MIT](LICENSE)
