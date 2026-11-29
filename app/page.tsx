"use client";

import { useEffect, useState } from "react";
import Onboarding from "@/components/Onboarding";
import Results from "@/components/Results";
import type { CareerPlan, PlanMeta, ProfileInput } from "@/lib/types";

const PLAN_KEY = "rungly_current_plan_v1";

export default function Home() {
  const [plan, setPlan] = useState<CareerPlan | null>(null);
  const [meta, setMeta] = useState<PlanMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastInput, setLastInput] = useState<ProfileInput | null>(null);
  const [suggestions, setSuggestions] = useState<string[] | null>(null);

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

  async function generate(input: ProfileInput) {
    setLoading(true);
    setError("");
    setSuggestions(null);
    setLastInput(input);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Something went wrong.");

      if (data.relevant === false) {
        setSuggestions(Array.isArray(data.suggestedRoles) ? data.suggestedRoles : []);
        return;
      }

      const newPlan = data.plan as CareerPlan;
      const newMeta = (data.meta as PlanMeta) ?? null;
      setPlan(newPlan);
      setMeta(newMeta);
      try {
        localStorage.setItem(PLAN_KEY, JSON.stringify({ plan: newPlan, meta: newMeta }));
      } catch {
        /* ignore storage errors */
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate your plan.");
    } finally {
      setLoading(false);
    }
  }

  function restart() {
    setPlan(null);
    setMeta(null);
    setSuggestions(null);
    try {
      localStorage.removeItem(PLAN_KEY);
    } catch {
      /* ignore storage errors */
    }
  }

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

      {!plan && (
        <section className="mb-10 text-center">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            From <span className="text-amber-400">career confusion</span> to an{" "}
            <span className="gradient-text">industry-ready</span> plan
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[var(--muted)]">
            Tell Rungly your skills, time and goal. It assesses where you are, finds your
            skill gaps, and builds a week-by-week roadmap with projects — so you always know your
            next step.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
            <span className="pill">🎯 AI skill-gap analysis</span>
            <span className="pill">🗺️ Personalised roadmap</span>
            <span className="pill">🛠️ Project ideas</span>
            <span className="pill">📈 Progress tracking</span>
          </div>
        </section>
      )}

      {error && (
        <div className="mb-5 flex flex-col gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          {lastInput && (
            <button
              type="button"
              onClick={() => generate(lastInput)}
              disabled={loading}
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
            {suggestions.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => generate({ ...(lastInput as ProfileInput), targetRole: r })}
                className="pill hover:border-[var(--brand)]"
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading && !plan && (
        <div className="card mb-6 flex items-center gap-3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand)] border-t-transparent" />
          <span className="text-sm text-[var(--muted)]">
            Analysing your profile → finding your skill gaps → drafting your week-by-week roadmap…
          </span>
        </div>
      )}

      {plan ? (
        <Results plan={plan} meta={meta} onRestart={restart} />
      ) : (
        <Onboarding onSubmit={generate} loading={loading} />
      )}

      <footer className="mt-12 border-t border-[var(--border)] pt-6 text-center text-xs text-[var(--muted)]">
        Rungly · built for the UnsaidTalks AI-Powered Career Development Hackathon.
      </footer>
    </main>
  );
}
