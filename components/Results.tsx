"use client";

import { useEffect, useMemo, useState } from "react";
import { computeProgress, planKey, type CareerPlan, type PlanMeta } from "@/lib/types";

function Check({
  checked,
  onToggle,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-start gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/5"
    >
      <span
        aria-hidden
        className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-md border text-xs ${
          checked
            ? "border-[var(--good)] bg-[var(--good)] text-black"
            : "border-[var(--border)] text-transparent"
        }`}
      >
        ✓
      </span>
      <span className={checked ? "text-[var(--muted)] line-through" : ""}>{children}</span>
    </button>
  );
}

function Ring({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const off = c - (pct / 100) * c;
  return (
    <div className="relative h-24 w-24 flex-none">
      <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--border)" strokeWidth="8" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="var(--good)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          style={{ transition: "stroke-dashoffset 0.5s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xl font-bold">
        {pct}%
      </div>
    </div>
  );
}

export default function Results({
  plan,
  meta,
  onRestart,
}: {
  plan: CareerPlan;
  meta?: PlanMeta | null;
  onRestart: () => void;
}) {
  const storageKey = useMemo(() => planKey(plan), [plan]);

  // Every checkable task gets a stable id.
  const taskIds = useMemo(() => {
    const ids: string[] = [];
    plan.roadmap.forEach((w) =>
      w.activities.forEach((_, i) => ids.push(`w${w.week}-a${i}`))
    );
    plan.projects.forEach((_, i) => ids.push(`p${i}`));
    return ids;
  }, [plan]);

  const [done, setDone] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setDone(new Set(JSON.parse(raw) as string[]));
    } catch {
      /* ignore storage errors */
    }
  }, [storageKey]);

  function toggle(id: string) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...next]));
      } catch {
        /* ignore storage errors */
      }
      return next;
    });
  }

  const pct = computeProgress(
    taskIds.filter((id) => done.has(id)).length,
    taskIds.length
  );

  const weeksComplete = plan.roadmap.filter(
    (w) => w.activities.length > 0 && w.activities.every((_, i) => done.has(`w${w.week}-a${i}`))
  ).length;

  const a = plan.skillAssessment;
  const g = plan.skillGap;

  return (
    <div className="space-y-5">
      {/* Header + progress */}
      <div className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="pill mb-2">Your plan is ready</div>
          <h2 className="text-2xl font-bold">{plan.careerPath.title}</h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--muted)]">{plan.careerPath.summary}</p>
          <p className="mt-2 text-sm">
            <span className="text-[var(--accent)]">Industry demand:</span>{" "}
            <span className="text-[var(--muted)]">{plan.careerPath.demand}</span>
          </p>
        </div>
        <div className="flex flex-none items-center gap-3">
          <Ring pct={pct} />
          <div className="text-sm text-[var(--muted)]">
            <div className="font-semibold text-[var(--text)]">Progress</div>
            <div>
              {taskIds.filter((id) => done.has(id)).length} / {taskIds.length} tasks
            </div>
            <div className="mt-0.5 text-[var(--good)]">
              {weeksComplete} / {plan.roadmap.length} weeks done
            </div>
            {meta && (
              <div className="mt-1 text-xs opacity-70">
                ⚡ generated in {(meta.generatedInMs / 1000).toFixed(1)}s · {meta.model}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Skill assessment */}
        <div className="card">
          <h3 className="section-title mb-3">
            <span>📋</span> Skill assessment
          </h3>
          <p className="mb-2 text-sm">
            Current level: <span className="pill">{a.level}</span>
          </p>
          <p className="label">What you already have</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {a.existingSkills.map((s) => (
              <span key={s} className="pill">
                {s}
              </span>
            ))}
          </div>
          <p className="label">Your strengths</p>
          <ul className="list-inside list-disc text-sm text-[var(--muted)]">
            {a.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        {/* Skill gap */}
        <div className="card">
          <h3 className="section-title mb-3">
            <span>🎯</span> AI skill-gap analysis
          </h3>
          <p className="label">Skills to develop</p>
          <ul className="mb-3 space-y-2">
            {g.skillsToDevelop.map((s) => (
              <li key={s.skill} className="text-sm">
                <span className="inline-flex items-center rounded-md border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2 py-0.5 font-medium text-amber-200">
                  {s.skill}
                </span>
                <span className="ml-2 text-[var(--muted)]">{s.reason}</span>
              </li>
            ))}
          </ul>
          <p className="mb-2 text-sm">
            <span className="font-semibold">Gap: </span>
            <span className="text-[var(--muted)]">{g.identifiedGap}</span>
          </p>
          <p className="text-sm">
            <span className="font-semibold">Next step: </span>
            <span className="text-[var(--muted)]">{g.nextStep}</span>
          </p>
        </div>
      </div>

      {/* Roadmap */}
      <div className="card">
        <h3 className="section-title mb-4">
          <span>🗺️</span> Your personalised roadmap
          <span className="ml-1 text-sm font-normal text-[var(--muted)]">
            ({plan.roadmap.length} weeks)
          </span>
        </h3>
        <ol className="relative space-y-4 border-l border-[var(--border)] pl-5">
          {plan.roadmap.map((w) => (
            <li key={w.week} className="relative">
              <span className="absolute -left-[26px] flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand)] text-xs font-bold text-white">
                {w.week}
              </span>
              <div className="rounded-xl border border-[var(--border)] bg-black/20 p-3">
                <div className="font-semibold">{w.focus}</div>
                <div className="mt-2">
                  {w.activities.map((act, i) => (
                    <Check
                      key={i}
                      checked={done.has(`w${w.week}-a${i}`)}
                      onToggle={() => toggle(`w${w.week}-a${i}`)}
                    >
                      {act}
                    </Check>
                  ))}
                </div>
                <div className="mt-2 text-sm">
                  <span className="text-[var(--good)]">🏁 Milestone: </span>
                  <span className="text-[var(--muted)]">{w.milestone}</span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Projects */}
      <div className="card">
        <h3 className="section-title mb-4">
          <span>🛠️</span> Portfolio projects to build
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {plan.projects.map((p, i) => (
            <div key={i} className="rounded-xl border border-[var(--border)] bg-black/20 p-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs text-[var(--muted)]">{p.difficulty}</span>
                <Check checked={done.has(`p${i}`)} onToggle={() => toggle(`p${i}`)}>
                  <span className="sr-only">done</span>
                </Check>
              </div>
              <div className="font-semibold">{p.title}</div>
              <p className="mt-1 text-sm text-[var(--muted)]">{p.description}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {p.skills.map((s) => (
                  <span key={s} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-[var(--muted)]">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center pt-2">
        <button type="button" onClick={onRestart} className="btn-ghost">
          ← Start a new plan
        </button>
      </div>
    </div>
  );
}
