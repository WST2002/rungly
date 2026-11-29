import { test } from "node:test";
import assert from "node:assert/strict";
import { computeProgress, planKey, type CareerPlan } from "../lib/types.ts";

test("computeProgress returns 0 when nothing is done", () => {
  assert.equal(computeProgress(0, 10), 0);
});

test("computeProgress returns 100 when all done", () => {
  assert.equal(computeProgress(10, 10), 100);
});

test("computeProgress rounds to nearest integer", () => {
  assert.equal(computeProgress(1, 3), 33);
  assert.equal(computeProgress(2, 3), 67);
});

test("computeProgress guards against zero total", () => {
  assert.equal(computeProgress(0, 0), 0);
  assert.equal(computeProgress(5, 0), 0);
});

test("computeProgress clamps out-of-range input", () => {
  assert.equal(computeProgress(12, 10), 100);
  assert.equal(computeProgress(-3, 10), 0);
});

test("planKey is stable and filesystem/localStorage safe", () => {
  const plan = {
    careerPath: { title: "AI / ML Engineer", summary: "", demand: "" },
    skillAssessment: { level: "Beginner", existingSkills: [], strengths: [] },
    skillGap: { skillsToDevelop: [], identifiedGap: "", nextStep: "" },
    roadmap: [
      { week: 1, focus: "", activities: [], milestone: "" },
      { week: 2, focus: "", activities: [], milestone: "" },
    ],
    projects: [],
  } satisfies CareerPlan;
  const key = planKey(plan);
  assert.equal(key, "rungly_progress_ai_ml_engineer_2");
  assert.match(key, /^[a-z0-9_]+$/);
  // same plan shape -> same key (progress persists)
  assert.equal(planKey(plan), key);
});
