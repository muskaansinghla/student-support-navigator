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
| AI | Ollama running `qwen2.5:3b` locally, output checked with Zod |
| Charts | Recharts |
| Tests and quality | Vitest, ESLint, Prettier, GitHub Actions |

There is no separate backend server. All writes go through SQL functions that check permissions and allowed status changes, so the browser cannot skip a rule.

## Getting started

### Prerequisites

| Tool | Version | Check with |
| --- | --- | --- |
| Node.js | 20.19 or newer | `node -v` |
| Git | any recent | `git --version` |
| Ollama | any recent (optional) | `ollama -v` |
| Supabase account | free plan | [supabase.com](https://supabase.com) |

A GPU with 4 GB of memory runs `qwen2.5:3b` comfortably. Without a GPU the model still runs on the CPU, only slower.

### 1. Clone and install

```bash
git clone https://github.com/muskaansinghla/student-support-navigator.git
cd student-support-navigator
npm install
```

### 2. Create the database

1. Create a new project on Supabase.
2. Open **SQL Editor**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.

### 3. Add your keys

Copy `.env.example` to `.env` and fill in the values from **Project Settings → API Keys**:

```bash
cp .env.example .env
```

| Variable | Where to find it |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role / secret key (used only by the seed script) |
| `VITE_OLLAMA_MODEL` | Model name, `qwen2.5:3b` by default |

Never commit `.env`. It is already in `.gitignore`.

### 4. Create demo accounts

```bash
npm run seed
```

### 5. Start the local model (optional)

```bash
ollama pull qwen2.5:3b
```

Ollama runs in the background after install. The app reaches it through the Vite dev proxy, so no extra setup is needed.

### 6. Run the app

```bash
npm run dev
```

The app opens at [http://localhost:5173](http://localhost:5173).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app with hot reload |
| `npm run build` | Builds for production into `dist/` |
| `npm run lint` | Checks code style |
| `npm test` | Runs the unit tests |
| `npm run seed` | Creates demo accounts and sample requests |
| `npm run evaluate` | Compares the model and the keyword fallback on 60 test cases |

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
├── supabase/schema.sql  Tables, Row Level Security, SQL functions, reference data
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
- Ollama has to run on the same machine as the app.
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

## Team

Built for the ServiceNow hackathon by Muskaan Singhla, Krrish Singh and Harsha.

## License

[MIT](LICENSE)
