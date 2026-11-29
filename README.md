# 🪜 Rungly — Your AI Career Companion

**From career confusion to an industry-ready plan.**

Built for the **UnsaidTalks AI-Powered Career Development Platform Hackathon** (29 Nov 2026).

🔗 **Live demo:** <https://rungly-three.vercel.app>
🎥 **Working demo video:** <https://drive.google.com/file/d/1Z7n5ht5Hr55ZrsQ1_wWUYARHBYTVhE6I/view?usp=sharing>

---

## The problem

Students and fresh graduates struggle to know **which career path to pursue, what skills to build, and how to become industry-ready.** They rely on scattered resources and generic roadmaps, spend time learning without a clear direction, and have no real sense of progress.

## The solution

Rungly is an intelligent career companion. A student tells it their current skills, the time they can give, and their goal — and it turns that into a **structured, personalised development journey**, powered by AI.

## What it does (core features)

1. **Career Exploration** — pick from ten technology career paths, or type your own target role.
2. **AI Skill Check** — before building anything, Rungly generates a short 5-question quiz on the core skills for your chosen role. You answer; it scores you. The assessment is **tested, not just self-reported.**
3. **Skill Assessment** — your level and strengths, calibrated by how you actually did on the quiz.
4. **AI-Powered Skill-Gap Analysis** — the skills you still need, each with a short reason why it matters for the role, plus your identified gap and next step.
5. **Personalised Learning Roadmap** — a week-by-week plan sized to your available hours and timeline. The skills you scored *weakest* on get extra focus in the early weeks.
6. **Project Recommendations** — three portfolio projects matched to your level and goal.
7. **Progress Tracking** — tick off activities and projects; a live progress ring and a "weeks done" count show how far you've come. Your plan **and** progress persist across reloads.

## How the AI works

Rungly makes two **Google Gemini** calls, both with a **structured-output JSON schema** so the model returns reliable, typed data (never free-text to parse by hand):

1. `POST /api/quiz` — generates the skill-check questions for the chosen role.
2. `POST /api/generate` — takes the profile **plus the quiz result** and returns the full plan (career path, assessment, skill gap, roadmap, projects). The quiz score is folded into the prompt so the roadmap is calibrated to tested knowledge — the weak-scoring skills are front-loaded.

**Reliability (a non-functional demo loses):** each call has a 25-second timeout and up to 3 retries with backoff on rate-limits / 5xx; the roadmap length is validated and repaired server-side so it always matches the requested number of weeks; a relevance guard steers clearly non-tech roles to suggestions instead of a hallucinated plan. The API key never leaves the server.

## Tech stack

- **Next.js 16** (App Router) + **TypeScript**
- **Tailwind CSS** for a responsive, dark, accessible UI
- **Google Gemini** (`gemini-flash-lite-latest`) with structured output — chosen for low latency during a live demo; the response schema keeps output quality prompt-bounded rather than model-bounded
- **localStorage** for plan + progress persistence
- Deployed on **Vercel**

## Run locally

```bash
git clone https://github.com/WST2002/rungly.git
cd rungly
npm install

# add your Google AI Studio key
cp .env.example .env.local
# edit .env.local and set GEMINI_API_KEY=...

npm run dev          # http://localhost:3000
```

Other scripts:

```bash
npm test             # unit tests for progress + plan-key logic
npm run build        # production build
```

Get a free Gemini API key at <https://aistudio.google.com/app/apikey>.

## Project structure

```
app/
  page.tsx                 # flow: onboarding → skill quiz → calibrated plan
  api/quiz/route.ts        # Gemini-generated skill-check questions (structured output)
  api/generate/route.ts    # Gemini plan generation, calibrated by the quiz (retry + validation)
  layout.tsx, globals.css  # theme + metadata
components/
  Onboarding.tsx           # career-path picker + profile form
  Quiz.tsx                 # skill-check questions, scoring and review
  Results.tsx              # assessment, gap, roadmap, projects, progress tracking
lib/
  types.ts                 # shared types + progress helpers
test/
  logic.test.ts            # unit tests
```

---

Made by **Wageesha Tripathi** · [LinkedIn](https://www.linkedin.com/in/wst2002/) · [Email](mailto:tripathiwageesha2002@gmail.com) · [GitHub](https://github.com/WST2002)
