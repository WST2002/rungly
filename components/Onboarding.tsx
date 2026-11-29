"use client";

import { useState } from "react";
import { CAREER_PATHS, type ProfileInput } from "@/lib/types";

export default function Onboarding({
  onSubmit,
  loading,
}: {
  onSubmit: (p: ProfileInput) => void;
  loading: boolean;
}) {
  const [targetRole, setTargetRole] = useState("");
  const [currentSkills, setCurrentSkills] = useState("");
  const [interests, setInterests] = useState("");
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [timelineWeeks, setTimelineWeeks] = useState(8);
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetRole.trim()) {
      setError("Pick a career path above, or type your target role.");
      return;
    }
    setError("");
    onSubmit({
      targetRole: targetRole.trim(),
      currentSkills: currentSkills.trim(),
      interests: interests.trim(),
      weeklyHours,
      timelineWeeks,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <h2 className="section-title mb-1">
          <span>🧭</span> Explore a career path
        </h2>
        <p className="mb-4 text-sm text-[var(--muted)]">
          Choose where you want to go — or type your own target role below.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CAREER_PATHS.map((c) => {
            const active = targetRole === c.title;
            return (
              <button
                type="button"
                key={c.title}
                onClick={() => setTargetRole(c.title)}
                title={c.blurb}
                className={`card !p-3 text-left transition ${
                  active
                    ? "!border-[var(--brand)] ring-2 ring-[var(--brand)]/40"
                    : "hover:!border-[var(--brand)]"
                }`}
              >
                <div className="text-2xl">{c.icon}</div>
                <div className="mt-1 text-sm font-semibold leading-tight">{c.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card space-y-5">
        <div>
          <label className="label" htmlFor="role">
            Target role
          </label>
          <input
            id="role"
            className="input"
            placeholder="e.g. Full Stack Developer, AI/ML Engineer"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="skills">
            Your current skills
          </label>
          <input
            id="skills"
            className="input"
            placeholder="e.g. HTML, CSS, JavaScript, basic Python"
            value={currentSkills}
            onChange={(e) => setCurrentSkills(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="interests">
            Interests <span className="opacity-60">(optional)</span>
          </label>
          <input
            id="interests"
            className="input"
            placeholder="e.g. building products, data, design, problem solving"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="hours">
              Learning time: <span className="text-[var(--text)]">{weeklyHours} hrs / week</span>
            </label>
            <input
              id="hours"
              type="range"
              min={2}
              max={30}
              step={1}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-full accent-[var(--brand)]"
            />
          </div>
          <div>
            <label className="label" htmlFor="weeks">
              Target timeline: <span className="text-[var(--text)]">{timelineWeeks} weeks</span>
            </label>
            <input
              id="weeks"
              type="range"
              min={4}
              max={16}
              step={1}
              value={timelineWeeks}
              onChange={(e) => setTimelineWeeks(Number(e.target.value))}
              className="w-full accent-[var(--brand)]"
            />
          </div>
        </div>

        {error && <p className="text-sm text-amber-400">{error}</p>}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "Building your plan…" : "Generate my career plan →"}
        </button>
        <p className="text-center text-xs text-[var(--muted)]">
          Powered by AI · your plan is personalised to your skills, time and goal.
        </p>
      </div>
    </form>
  );
}
