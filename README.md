# 🧭 CareerCompass — Your AI Career Companion

**From career confusion to an industry-ready plan.**

Built for the **UnsaidTalks AI-Powered Career Development Platform Hackathon** (29 Nov 2026).

🔗 **Live demo:** _add after deploy_
🎥 **Working demo video:** _add Google Drive link after recording_

---

## The problem

Students and fresh graduates struggle to know **which career path to pursue, what skills to build, and how to become industry-ready.** They rely on scattered resources and generic roadmaps, spend time learning without a clear direction, and have no real sense of progress.

## The solution

CareerCompass is an intelligent career companion. A student tells it their current skills, the time they can give, and their goal — and it turns that into a **structured, personalised development journey**, powered by AI.

## What it does (core features)

1. **Career Exploration** — pick from ten technology career paths, or type your own target role.
2. **Skill Assessment** — infers your current level and lists the concrete skills and strengths you already have.
3. **AI-Powered Skill-Gap Analysis** — identifies exactly which skills you still need for your chosen role, the gap, and your next step.
4. **Personalised Learning Roadmap** — an AI-generated, week-by-week plan sized to your available hours and target timeline, with concrete activities and a measurable milestone each week.
5. **Project Recommendations** — three portfolio projects matched to your level and goal.
6. **Progress Tracking** — tick off activities and projects; a live progress ring shows how far you've come. Progress is saved in your browser so it persists across visits.
7. **Meaningful AI** — every recommendation (assessment, gap, roadmap, projects) is generated for *your* profile, not a fixed template.

## How the AI works

The app sends the student's profile to **Google Gemini** with a **structured-output schema**, so the model returns a reliable, typed JSON plan (career path, skill assessment, skill gap, week-by-week roadmap, projects). The key never leaves the server — all AI calls happen in a Next.js route handler (`app/api/generate/route.ts`).

## Tech stack

- **Next.js 15** (App Router) + **TypeScript**
- **Tailwind CSS** for a responsive, dark, accessible UI
- **Google Gemini** (`gemini-flash-lite`) with structured output
- **localStorage** for progress persistence
- Deployable on **Vercel**

## Run locally

```bash
git clone https://github.com/WST2002/careercompass.git
cd careercompass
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
  page.tsx                 # landing → onboarding → results flow
  api/generate/route.ts    # Gemini-backed plan generation (structured output)
  layout.tsx, globals.css  # theme + metadata
components/
  Onboarding.tsx           # career-path picker + profile form
  Results.tsx              # assessment, gap, roadmap, projects, progress tracking
lib/
  types.ts                 # shared types + progress helpers
test/
  logic.test.ts            # unit tests
```

---

Made by **Wageesha Tripathi** · [LinkedIn](https://www.linkedin.com/in/wst2002/) · [Email](mailto:tripathiwageesha2002@gmail.com) · [GitHub](https://github.com/WST2002)
