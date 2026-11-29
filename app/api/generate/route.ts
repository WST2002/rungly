import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// ---- Gemini structured-output schema (meaningful AI, reliable JSON) ----
const responseSchema = {
  type: "object",
  properties: {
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
        skillsToDevelop: { type: "array", items: { type: "string" } },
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
  required: ["careerPath", "skillAssessment", "skillGap", "roadmap", "projects"],
};

function buildPrompt(p: {
  targetRole: string;
  currentSkills: string;
  interests: string;
  weeklyHours: number;
  timelineWeeks: number;
}) {
  return `You are an experienced tech career mentor for students and fresh graduates in India.
A student has given you their profile. Produce a personalised, realistic, industry-aware career plan.

STUDENT PROFILE
- Target role: ${p.targetRole}
- Current skills: ${p.currentSkills || "none mentioned"}
- Interests: ${p.interests || "not specified"}
- Available learning time: ${p.weeklyHours} hours per week
- Target timeline: ${p.timelineWeeks} weeks

REQUIREMENTS
1. careerPath: the target role's title, a 2-3 sentence summary of what the role does, and a one-line note on current industry demand.
2. skillAssessment: infer their level (Beginner/Intermediate/Advanced) from their current skills, list the concrete existing skills, and their strengths.
3. skillGap: the specific skills they still need for the target role, a short identifiedGap statement, and a concrete nextStep.
4. roadmap: one entry PER WEEK for exactly ${p.timelineWeeks} weeks (week 1..${p.timelineWeeks}). Each week has a focus, 2-4 concrete activities sized to ${p.weeklyHours} hours, and a measurable milestone. Make it progressive and build on earlier weeks.
5. projects: 3 practical portfolio projects matched to their level and target role, each with a short description, the skills it exercises, and a difficulty.
Be specific and practical. Use real tools, frameworks and concepts. No fluff.`;
}

export async function POST(req: NextRequest) {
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
  const targetRole = String(body.targetRole ?? "").trim();
  const currentSkills = String(body.currentSkills ?? "").trim();
  const interests = String(body.interests ?? "").trim();
  const weeklyHours = Math.min(60, Math.max(1, Number(body.weeklyHours) || 8));
  const timelineWeeks = Math.min(24, Math.max(2, Number(body.timelineWeeks) || 8));

  if (!targetRole) {
    return NextResponse.json({ error: "Please choose or enter a target role." }, { status: 400 });
  }

  const prompt = buildPrompt({ targetRole, currentSkills, interests, weeklyHours, timelineWeeks });
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=" +
    key;

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
          temperature: 0.7,
        },
      }),
    });
    if (!r.ok) {
      const t = await r.text();
      return NextResponse.json(
        { error: "AI service error. Please try again in a moment.", detail: t.slice(0, 300) },
        { status: 502 }
      );
    }
    const data = await r.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return NextResponse.json({ error: "AI returned an empty response. Please retry." }, { status: 502 });
    }
    const plan = JSON.parse(text);
    return NextResponse.json({ plan });
  } catch (e) {
    return NextResponse.json(
      { error: "Could not generate your plan. Please retry.", detail: String(e).slice(0, 200) },
      { status: 500 }
    );
  }
}
