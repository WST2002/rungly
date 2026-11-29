"use client";

import { useState } from "react";
import type { QuizQuestion, QuizResult } from "@/lib/types";

export default function Quiz({
  role,
  questions,
  onDone,
  onSkip,
  loading,
}: {
  role: string;
  questions: QuizQuestion[];
  onDone: (r: QuizResult) => void;
  onSkip: () => void;
  loading: boolean;
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  function result(): QuizResult {
    let score = 0;
    const weak: string[] = [];
    const strong: string[] = [];
    questions.forEach((q) => {
      if (answers[q.id] === q.answer) {
        score++;
        strong.push(q.skill);
      } else {
        weak.push(q.skill);
      }
    });
    return { score, total: questions.length, weakSkills: weak, strongSkills: strong };
  }

  const r = submitted ? result() : null;

  return (
    <div className="space-y-5">
      <div className="card">
        <div className="pill mb-2">Step 2 of 2 · Skill check</div>
        <h2 className="text-2xl font-bold">Quick skill check for {role}</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Answer {questions.length} questions so Rungly can calibrate your plan to what you actually
          know — not just what you typed.
        </p>
      </div>

      {questions.map((q, qi) => (
        <div key={q.id} className="card">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold">
              {qi + 1}. {q.question}
            </span>
            <span className="pill ml-2 shrink-0">{q.skill}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((opt, oi) => {
              const chosen = answers[q.id] === oi;
              const isCorrect = oi === q.answer;
              let cls = "border-[var(--border)] hover:border-[var(--brand)]";
              if (submitted) {
                if (isCorrect) cls = "border-[var(--good)] bg-[var(--good)]/10";
                else if (chosen) cls = "border-red-500 bg-red-500/10";
                else cls = "border-[var(--border)] opacity-60";
              } else if (chosen) {
                cls = "border-[var(--brand)] bg-[var(--brand)]/10";
              }
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={submitted}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                  className={`rounded-xl border px-3 py-2 text-left text-sm transition ${cls}`}
                >
                  {opt}
                  {submitted && isCorrect && <span className="ml-1 text-[var(--good)]">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {!submitted ? (
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setSubmitted(true)}
            disabled={!allAnswered}
            className="btn-primary w-full sm:w-auto"
          >
            {allAnswered ? "See my result →" : `Answer all ${questions.length} questions`}
          </button>
          <button type="button" onClick={onSkip} className="text-xs text-[var(--muted)] hover:text-[var(--text)]">
            Skip the quiz
          </button>
        </div>
      ) : (
        <div className="card text-center">
          <div className="text-3xl font-extrabold gradient-text">
            {r!.score} / {r!.total}
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {r!.weakSkills.length > 0
              ? `We'll give extra focus early on: ${[...new Set(r!.weakSkills)].join(", ")}.`
              : "Strong result — your plan will move at a faster pace."}
          </p>
          <button
            type="button"
            onClick={() => onDone(r!)}
            disabled={loading}
            className="btn-primary mt-4 w-full sm:w-auto"
          >
            {loading ? "Building your plan…" : "Build my personalised plan →"}
          </button>
        </div>
      )}
    </div>
  );
}
