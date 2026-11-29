"use client";

import { useEffect, useState } from "react";
import Onboarding from "@/components/Onboarding";
import Quiz from "@/components/Quiz";
import Results from "@/components/Results";
import type { CareerPlan, PlanMeta, ProfileInput, QuizQuestion, QuizResult } from "@/lib/types";

const PLAN_KEY = "rungly_current_plan_v1";

export default function Home() {
  const [plan, setPlan] = useState<CareerPlan | null>(null);
  const [meta, setMeta] = useState<PlanMeta | null>(null);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<string[] | null>(null);

  const [profile, setProfile] = useState<ProfileInput | null>(null);
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [lastAssessment, setLastAssessment] = useState<QuizResult | null>(null);

  // Restore the last generated plan so a reload keeps the roadmap and progress.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PLAN_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { plan: CareerPlan; meta?: PlanMeta };
        if (saved.plan) {
          setPlan(saved.plan);
          setMeta(saved.meta ?? null);
        }
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);

  // Step 1: after the form, build a quick skill-check quiz (fall back to the plan if it fails).
  async function startAssessment(input: ProfileInput) {
    setProfile(input);
    setError("");
    setSuggestions(null);
    setQuizLoading(true);
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: input.targetRole, currentSkills: input.currentSkills }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.questions) && data.questions.length >= 3) {
        setQuiz(data.questions as QuizQuestion[]);
      } else {
        await generate(input, null);
      }
    } catch {
      await generate(input, null);
    } finally {
      setQuizLoading(false);
    }
  }

  // Step 2: build the plan, calibrated by the quiz result when present.
  async function generate(input: ProfileInput, assessment: QuizResult | null) {
    setGenLoading(true);
    setError("");
    setSuggestions(null);
    setLastAssessment(assessment);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, assessment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Something went wrong.");

      if (data.relevant === false) {
        setSuggestions(Array.isArray(data.suggestedRoles) ? data.suggestedRoles : []);
        setQuiz(null);
        return;
      }

      const newPlan = data.plan as CareerPlan;
      const newMeta = (data.meta as PlanMeta) ?? null;
      setPlan(newPlan);
      setMeta(newMeta);
      setQuiz(null);
      try {
        localStorage.setItem(PLAN_KEY, JSON.stringify({ plan: newPlan, meta: newMeta }));
      } catch {
        /* ignore storage errors */
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate your plan.");
    } finally {
      setGenLoading(false);
    }
  }

  function restart() {
    setPlan(null);
    setMeta(null);
    setQuiz(null);
    setProfile(null);
    setSuggestions(null);
    try {
      localStorage.removeItem(PLAN_KEY);
    } catch {
      /* ignore storage errors */
    }
  }

  const showForm = !plan && !quiz;

  return (
    <main className="container-cc py-8 sm:py-12">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2 text-lg font-bold">
          <span className="text-2xl">🪜</span>
          <span className="gradient-text">Rungly</span>
        </div>
        <a
          href="https://github.com/WST2002"
          target="_blank"
          rel="noreferrer"
          className="text-sm text-[var(--muted)] hover:text-[var(--text)]"
        >
          AI career companion
        </a>
      </header>

      {showForm && (
        <section className="mb-10 text-center">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            From <span className="text-amber-400">career confusion</span> to an{" "}
            <span className="gradient-text">industry-ready</span> plan
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[var(--muted)]">
            Tell Rungly your goal, take a 1-minute skill check, and get a week-by-week roadmap
            calibrated to what you actually know.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
            <span className="pill">🧪 AI skill check</span>
            <span className="pill">🎯 Skill-gap analysis</span>
            <span className="pill">🗺️ Personalised roadmap</span>
            <span className="pill">📈 Progress tracking</span>
          </div>
        </section>
      )}

      {error && (
        <div className="mb-5 flex flex-col gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          {profile && (
            <button
              type="button"
              onClick={() => generate(profile, lastAssessment)}
              disabled={genLoading}
              className="btn-ghost shrink-0 !py-1.5 !text-red-100"
            >
              ↻ Try again
            </button>
          )}
        </div>
      )}

      {suggestions && (
        <div className="mb-5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-4 py-4 text-sm">
          <p className="font-semibold text-amber-200">Rungly focuses on technology careers.</p>
          <p className="mt-1 text-[var(--muted)]">
            That role doesn&apos;t look like a tech path. Try one of these instead:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => startAssessment({ ...(profile as ProfileInput), targetRole: role })}
                className="pill hover:border-[var(--brand)]"
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      )}

      {quizLoading && (
        <div className="card mb-6 flex items-center gap-3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand)] border-t-transparent" />
          <span className="text-sm text-[var(--muted)]">Building a quick skill check for your role…</span>
        </div>
      )}

      {genLoading && !plan && (
        <div className="card mb-6 flex items-center gap-3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand)] border-t-transparent" />
          <span className="text-sm text-[var(--muted)]">
            Analysing your profile → finding your skill gaps → drafting your week-by-week roadmap…
          </span>
        </div>
      )}

      {plan ? (
        <Results plan={plan} meta={meta} onRestart={restart} />
      ) : quiz && profile ? (
        <Quiz
          role={profile.targetRole}
          questions={quiz}
          loading={genLoading}
          onDone={(r) => generate(profile, r)}
          onSkip={() => generate(profile, null)}
        />
      ) : (
        <Onboarding onSubmit={startAssessment} loading={quizLoading} />
      )}

      <footer className="mt-12 border-t border-[var(--border)] pt-6 text-center text-xs text-[var(--muted)]">
        Rungly · built for the UnsaidTalks AI-Powered Career Development Hackathon.
      </footer>
    </main>
  );
}
