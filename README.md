# CareerOS — AI-Powered Personal Career Companion

CareerOS is a unified, AI-powered career planning, skill-building, and readiness platform built for college students. Rather than scattering career discovery, skill gap checks, roadmaps, portfolio projects, resumes, opportunities, and mock interviews across separate tools, CareerOS connects everything around a single student profile and live **Career Readiness Score**.

## Platform Navigation & Features

CareerOS is organized into six core navigation hubs plus an embedded AI Career Mentor and Live Speech Translation studio:

1. **Overview Dashboard (`/`)**
   - Personalized welcome, current career goal, weekly study pace, consecutive-day activity streak, and badge counter.
   - Dynamic **Career Readiness Score (0–100)** calculated transparently across six weighted categories (Technical Skills, Practical Projects, Resume & Identity, Interview Readiness, Learning Progress, and Experience & Outreach), along with current strengths, priority gaps, and suggested next actions.
   - Live summaries of skill development progress, active learning roadmap, matched sample roles, upcoming opportunity cycles, and achievements.

2. **Discover (`/discover`)**
   - **AI Career Path Discovery**: Tailored career recommendations with beginner-friendly explanations, suitability reasoning, matched vs. missing skills, and immediate 1–2 week next steps.
   - **Career Path Simulator**: Side-by-side comparison of any two career tracks across technical skills, overlap with the student's stack, prerequisites, suggested projects, learning milestones, entry roles, and relevant student opportunities.

3. **Learn (`/learn`, `/roadmap`)**
   - **AI Skill Gap Detector**: Benchmarks the student's skills and portfolio projects against a target role, classifying skills as `Strong`, `Intermediate`, `Basic`, or `Missing` with a visual distribution chart, recommended bridge projects (with 1-click portfolio import), and 1-click roadmap connection.
   - **Focused Learning Resources**: Curated documentation and tutorials filtered across Beginner, Intermediate, and Advanced levels with progress tracking.
   - **Interactive Learning Roadmap**: Beginner-to-advanced weekly schedule calibrated to weekly study hours (`2–40 hrs/week`), featuring weekly milestones, project checkpoints, task types (`Daily Practice`, `Assignment`, `Project Checkpoint`), and adaptive regeneration.

4. **Build (`/build`, `/portfolio`)**
   - **AI Project Idea Studio**: Generates difficulty-calibrated project concepts with problem statements, recommended tech stacks, expected outcomes, and step-by-step milestones.
   - **Portfolio Manager & Public Showcase**: Guided 3-step onboarding for beginners, GitHub/live demo link tracking, status management (`Planned`, `In Progress`, `Shipped`), and a printable `/portfolio` showcase.

5. **Opportunities (`/opportunities`, `/jobs`, `/interview`)**
   - **AI Opportunity Matching Engine**: Unifies internships, new-grad/co-op roles, hackathons, competitions, scholarships, workshops, and student programmes ranked by deterministic match percentage and clear fit explanations. Sample listings are explicitly labeled **Sample Listing**.
   - **Tracker, Deadline Reminders & Application History**: Save/track pipelines, custom opportunity creation, role-specific notes, and chronological status history.
   - **AI Mock Interview Studio**: Practice `HR`, `Technical`, and `Behavioral` interviews with 4 tailored questions, text responses (plus optional browser speech-to-text dictation), rubric scoring (`Relevance`, `Clarity`, `Depth`), weak-answer improvement structures, and final performance reports.

6. **Profile (`/profile`, `/identity`)**
   - **Resume & ATS Studio**: Assemble drafts directly from verified profile/project data, compare against pasted Job Descriptions for missing keywords and ATS findings, edit AI-generated summaries/LinkedIn copy, and preview/export a clean single-column PDF.
   - **Career Achievement System**: Badges and streaks unlocked from real roadmap, project, ATS, opportunity, and mock interview progress.
   - **Dual Workspace Modes**: Create a personal profile (`careeros_personal_v1`) or switch to the pre-populated **Sample Demo** (*Maya Chen · CS Junior*, `careeros_demo_v1`) at any time without overwriting personal data.

7. **AI Career Mentor (`/agent` + Persistent Floating Drawer) & Live Speech Translation (`/translate`)**
   - **AI Career Mentor**: Connected to the student's live Readiness Score, Skill Gaps, Roadmap, Projects, Resume/ATS report, Tracked Opportunities, and Mock Interview scores.
   - **Live Speech-to-Speech Translation**: Real-time bidirectional audio translation across major global languages powered by the Gemini Live API (`gemini-3.5-live-translate-preview`).

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router (`BrowserRouter` in Full App, `HashRouter` in Preview Build), Lucide Icons
- **Backend**: Node.js 22, Express, `ws` WebSocket server at `/ws/translate`
- **AI**: Google Gemini API via official `@google/genai` SDK (`gemini-4-hydrogen` with automatic fallback to `gemini-3.1-flash-lite` on quota/transient errors; `gemini-3.5-live-translate-preview` for real-time speech-to-speech translation). All client AI requests route through a unified `aiService` interface (`liveAdapter` for full-stack server mode vs. `mockAdapter` for offline preview builds).
- **Persistence**: Isolated browser `localStorage` namespaces (`careeros_personal_v1`, `careeros_demo_v1`, `careeros_active_mode_v1`, `careeros_theme_v1`) with schema migration (`migrateWorkspace`) and JSON export/import
- **Deployment**: Docker + Google Cloud Run (`PORT=8080`) or standalone offline HTML (`dist-preview/index.html`)

## Two Deliverables from One Codebase

1. **Full App (`npm run dev` / `npm run build` + `npm start`)**
   - Uses `BrowserRouter`, server-side Express API (`/api/ai/*`), and `/ws/translate` WebSocket bridge for live Gemini speech translation.
2. **Self-Contained Preview Build (`npm run build:preview`)**
   - Outputs one standalone HTML file at `dist-preview/index.html` via `vite-plugin-singlefile` with `HashRouter`, no backend required, and realistic sample AI outputs explicitly badged **Sample AI output** (with Live Speech Translation visibly disabled).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
3. Start the full-stack development server on port 3000:
   ```bash
   npm run dev
   ```
4. Or build the single-file offline preview deliverable (`dist-preview/index.html`):
   ```bash
   npm run build:preview
   ```

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Server-side Google Gemini API key (never exposed to browser bundles) |
| `PORT` | No | HTTP server port (defaults to `3000`, `8080` in Docker/Cloud Run) |
| `APP_URL` | No | Public deployment URL |

## Deployment (Docker & Google Cloud Run)

1. Build the container image:
   ```bash
   docker build -t careeros .
   ```
2. Deploy to Cloud Run:
   ```bash
   gcloud run deploy careeros \
     --source . \
     --platform managed \
     --region asia-southeast1 \
     --allow-unauthenticated \
     --set-env-vars NODE_ENV=production \
     --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
   ```

## Limitations

- Opportunity and job listings shipped with the app are clearly labeled **Sample Listing** for demonstration and planning; they do not scrape live external job boards.
- Workspace data is stored locally in the browser (`localStorage`), so clearing browser storage resets local progress.
- Mock Interview Studio evaluates written response quality (and optional browser speech-to-text transcripts) only—it does not analyze facial expressions or vocal tone.
- Live speech-to-speech translation requires microphone permissions and a modern WebAudio-capable browser.
