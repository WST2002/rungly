import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "gemini-flash-lite-latest";

const responseSchema = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          skill: { type: "string" },
          question: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          answer: { type: "integer" },
        },
        required: ["skill", "question", "options", "answer"],
      },
    },
  },
  required: ["questions"],
};

function buildPrompt(role: string, skills: string) {
  return `Create a short skill-assessment quiz for a student who wants to become a ${role}.
Their self-reported current skills: ${skills || "not specified"}.

Write EXACTLY 5 multiple-choice questions that test the CORE foundational knowledge needed for this role.
- Cover different core skills (one "skill" tag per question).
- Mix difficulty: start basic, build to intermediate.
- Each question has EXACTLY 4 options and exactly ONE unambiguously correct option.
- "answer" is the 0-based index (0-3) of the correct option.
- Make questions concrete and real (about actual tools, concepts, syntax or decisions), not trivia or opinion.
- Keep each question and option to one short line.`;
}

async function callGemini(key: string, prompt: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;
  const payload = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema, temperature: 0.6 },
  });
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
        await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
        continue;
      }
      if (!r.ok) return { ok: false as const };
      const data = await r.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
        continue;
      }
      return { ok: true as const, text };
    } catch {
      clearTimeout(timer);
      await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
    }
  }
  return { ok: false as const };
}

type RawQ = { skill?: unknown; question?: unknown; options?: unknown; answer?: unknown };

export async function POST(req: NextRequest) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ error: "Server is missing GEMINI_API_KEY." }, { status: 500 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const role = String(body.targetRole ?? "").trim().slice(0, 80);
  const skills = String(body.currentSkills ?? "").trim().slice(0, 300);
  if (!role) return NextResponse.json({ error: "Please choose a target role." }, { status: 400 });

  const res = await callGemini(key, buildPrompt(role, skills));
  if (!res.ok) return NextResponse.json({ error: "Couldn't build the quiz. You can skip it." }, { status: 502 });

  let parsed: { questions?: RawQ[] };
  try {
    parsed = JSON.parse(res.text);
  } catch {
    return NextResponse.json({ error: "Quiz was malformed. You can skip it." }, { status: 502 });
  }

  // Keep only well-formed questions with 4 options and a valid answer index.
  const questions = (parsed.questions ?? [])
    .filter(
      (q) =>
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        typeof q.answer === "number" &&
        q.answer >= 0 &&
        q.answer <= 3 &&
        typeof q.question === "string"
    )
    .slice(0, 5)
    .map((q, i) => ({
      id: i,
      skill: String(q.skill ?? "Core skill"),
      question: String(q.question),
      options: (q.options as unknown[]).map((o) => String(o)),
      answer: q.answer as number,
    }));

  if (questions.length < 3) {
    return NextResponse.json({ error: "Couldn't build a good quiz. You can skip it." }, { status: 502 });
  }

  return NextResponse.json({ questions });
}
