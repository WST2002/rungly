import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "gemini-flash-lite-latest";

// ---- Gemini structured-output schema (meaningful AI, reliable JSON) ----
const responseSchema = {
  type: "object",
  properties: {
    relevant: { type: "boolean" },
    suggestedRoles: { type: "array", items: { type: "string" } },
    careerPath: {
      type: "object",
      properties: {
        title: { type: "string" },
        summary: { type: "string" },
        demand: { type: "string" },
      },
      required: ["title", "summary", "demand"],
    },
    skillAssessment: {
      type: "object",
      properties: {
        level: { type: "string" },
        existingSkills: { type: "array", items: { type: "string" } },
        strengths: { type: "array", items: { type: "string" } },
      },
      required: ["level", "existingSkills", "strengths"],
    },
    skillGap: {
      type: "object",
      properties: {
        skillsToDevelop: {
          type: "array",
          items: {
            type: "object",
            properties: {
              skill: { type: "string" },
              reason: { type: "string" },
            },
            required: ["skill", "reason"],
          },
        },
        identifiedGap: { type: "string" },
        nextStep: { type: "string" },
      },
      required: ["skillsToDevelop", "identifiedGap", "nextStep"],
    },
    roadmap: {
      type: "array",
      items: {
        type: "object",
        properties: {
          week: { type: "integer" },
          focus: { type: "string" },
          activities: { type: "array", items: { type: "string" } },
          milestone: { type: "string" },
        },
        required: ["week", "focus", "activities", "milestone"],
      },
    },
    projects: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          skills: { type: "array", items: { type: "string" } },
          difficulty: { type: "string" },
        },
        required: ["title", "description", "skills", "difficulty"],
      },
    },
  },
  required: ["relevant", "careerPath", "skillAssessment", "skillGap", "roadmap", "projects"],
};

function buildPrompt(p: {
  targetRole: string;
  currentSkills: string;
  interests: string;
  weeklyHours: number;
  timelineWeeks: number;
  assessment?: string;
}) {
  return `You are an experienced tech career mentor for students and fresh graduates in India.
A student has given you their profile. Produce a personalised, realistic, industry-aware career plan.

STUDENT PROFILE
- Target role: ${p.targetRole}
- Current skills: ${p.currentSkills || "none mentioned"}
- Interests: ${p.interests || "not specified"}
- Available learning time: ${p.weeklyHours} hours per week
- Target timeline: ${p.timelineWeeks} weeks${p.assessment ? `\n\nSKILL-CHECK RESULT (use this to calibrate — this is tested, not self-reported):\n${p.assessment}\nCalibrate their level from this score, and give the weak-scoring skills extra focus in the EARLY weeks of the roadmap.` : ""}

RELEVANCE GUARD
- Set "relevant" to false ONLY if the target role is clearly NOT a technology / software / data / digital career (e.g. "astronaut", "chef", "doctor"). In that case put 2-4 real adjacent tech roles in "suggestedRoles" and keep the rest minimal.
- Otherwise set "relevant" to true and fill everything below in full.

REQUIREMENTS
1. careerPath: the role title, a 2-3 sentence summary of what the role does, and a one-line note on current industry demand in India.
2. skillAssessment: infer their level (Beginner / Intermediate / Advanced) from their current skills, list the concrete existing skills, and their strengths.
3. skillGap: skillsToDevelop is a list where EACH item has { skill, reason }. The reason must ground why that skill matters for this role (e.g. "Required in most ${p.targetRole} job postings", "Core to building production ${p.targetRole} work"). Also give a short identifiedGap statement and a concrete nextStep.
4. roadmap: EXACTLY ${p.timelineWeeks} entries, one per week, week 1..${p.timelineWeeks}. Each week has a focus, 2-4 activities sized to ${p.weeklyHours} hours total, and a measurable milestone. Make it progressive — each week builds on the last.
5. projects: exactly 3 practical portfolio projects matched to their level and target role (title, short description, skills, difficulty).

QUALITY RULES (strict)
- Every activity must name a SPECIFIC tool, library, concept or resource. BAN vague filler like "practice coding", "learn the basics", "study hard", "get familiar with X". Replace with concrete tasks (e.g. "Build a REST API with Express and test it with Postman").
- Milestones must be checkable outcomes ("Deploy a working X", "Pass Y"), not "understand Z".
- Be specific, practical and current. No fluff, no repetition across weeks.

Example of a GOOD roadmap week (style only):
{ "week": 2, "focus": "React fundamentals", "activities": ["Build a todo app with useState and props", "Fetch and render data from a public API with useEffect", "Style it with Tailwind utility classes"], "milestone": "Deploy a working React todo app to Vercel" }`;
}

const SAFE_ACT = ["Review the week's focus with a focused study session."];

// Normalise/repair the roadmap so it always has exactly `weeks` entries, numbered 1..weeks.
function repairRoadmap(roadmap: unknown, weeks: number) {
  const arr = Array.isArray(roadmap) ? [...roadmap] : [];
  const out = arr.slice(0, weeks).map((w, i) => {
    const o = (w ?? {}) as Record<string, unknown>;
    const acts = Array.isArray(o.activities) && o.activities.length ? o.activities : SAFE_ACT;
    return {
      week: i + 1,
      focus: String(o.focus ?? `Week ${i + 1}`),
      activities: acts.map((a) => String(a)),
      milestone: String(o.milestone ?? "Complete this week's activities."),
    };
  });
  // pad if the model returned too few weeks
  for (let i = out.length; i < weeks; i++) {
    out.push({
      week: i + 1,
      focus: `Week ${i + 1}: consolidate and apply`,
      activities: ["Revisit earlier topics you found hard", "Extend your project with one new feature"],
      milestone: "Ship one concrete improvement to your project.",
    });
  }
  return out;
}

async function callGemini(key: string, prompt: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;
  const payload = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema, temperature: 0.7 },
  });

  let lastErr = "";
  // up to 3 attempts with backoff + per-attempt timeout
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (r.status === 429 || r.status >= 500) {
        lastErr = `upstream ${r.status}`;
        await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
        continue;
      }
      if (!r.ok) {
        lastErr = (await r.text()).slice(0, 200);
        break;
      }
      const data = await r.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        lastErr = "empty response";
        await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
        continue;
      }
      return { ok: true as const, text };
    } catch (e) {
      clearTimeout(timer);
      lastErr = e instanceof Error ? e.message : String(e);
      await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
    }
  }
  return { ok: false as const, error: lastErr };
}

export async function POST(req: NextRequest) {
  const started = Date.now();
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "Server is missing GEMINI_API_KEY." }, { status: 500 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const targetRole = String(body.targetRole ?? "").trim().slice(0, 80);
  const currentSkills = String(body.currentSkills ?? "").trim().slice(0, 300);
  const interests = String(body.interests ?? "").trim().slice(0, 300);
  const weeklyHours = Math.min(60, Math.max(1, Number(body.weeklyHours) || 8));
  const timelineWeeks = Math.min(24, Math.max(2, Number(body.timelineWeeks) || 8));

  if (!targetRole) {
    return NextResponse.json({ error: "Please choose or enter a target role." }, { status: 400 });
  }

  // Optional tested skill-check result, folded into the prompt for a calibrated plan.
  let assessment: string | undefined;
  const a = body.assessment as
    | { score?: unknown; total?: unknown; weakSkills?: unknown; strongSkills?: unknown }
    | undefined;
  if (a && typeof a.score === "number" && typeof a.total === "number") {
    const weak = Array.isArray(a.weakSkills) ? a.weakSkills.map(String).slice(0, 8) : [];
    const strong = Array.isArray(a.strongSkills) ? a.strongSkills.map(String).slice(0, 8) : [];
    assessment =
      `- Quiz score: ${a.score}/${a.total}\n` +
      `- Answered correctly on: ${strong.length ? strong.join(", ") : "none"}\n` +
      `- Struggled with: ${weak.length ? weak.join(", ") : "none"}`;
  }

  const prompt = buildPrompt({ targetRole, currentSkills, interests, weeklyHours, timelineWeeks, assessment });
  const res = await callGemini(key, prompt);
  if (!res.ok) {
    return NextResponse.json(
      { error: "Couldn't reach the AI just now. Please try again — your answers are saved." },
      { status: 502 }
    );
  }

  let plan: Record<string, unknown>;
  try {
    plan = JSON.parse(res.text);
  } catch {
    return NextResponse.json(
      { error: "The AI returned an unexpected response. Please try again." },
      { status: 502 }
    );
  }

  // Graceful refusal for non-tech roles.
  if (plan.relevant === false) {
    return NextResponse.json({
      relevant: false,
      suggestedRoles: Array.isArray(plan.suggestedRoles) ? plan.suggestedRoles.slice(0, 5) : [],
    });
  }

  // Deterministically guarantee the roadmap matches the requested timeline.
  plan.roadmap = repairRoadmap(plan.roadmap, timelineWeeks);

  return NextResponse.json({
    plan,
    meta: { generatedInMs: Date.now() - started, model: MODEL },
  });
}
