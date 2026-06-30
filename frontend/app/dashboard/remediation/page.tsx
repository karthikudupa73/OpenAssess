"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRemediationHistory, getRemediationPlan } from "@/lib/api";
import { Card, PageHeader } from "@/components/ui";
import type { RemediationHistory, RemediationPlan } from "@/lib/types";

export default function RemediationPage() {
  const [history, setHistory] = useState<RemediationHistory | null>(null);
  const [plan, setPlan] = useState<RemediationPlan | null>(null);
  const [selectedAttemptId, setSelectedAttemptId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getRemediationHistory()
      .then(setHistory)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!history?.attempts?.length) {
      return;
    }
    if (selectedAttemptId !== null) {
      return;
    }
    void loadPlan(history.attempts[0].attempt_id);
  }, [history, selectedAttemptId]);

  async function loadPlan(attemptId: number) {
    setSelectedAttemptId(attemptId);
    setPlanLoading(true);
    setPlan(null);
    try {
      const data = await getRemediationPlan(attemptId);
      setPlan(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load plan");
    } finally {
      setPlanLoading(false);
    }
  }

  const displayedWrongCount = plan
    ? Math.max(0, (plan.total_question_count ?? plan.total) - (plan.score ?? 0))
    : 0;
  const displayedTotalCount = plan ? (plan.total_question_count ?? plan.total) : 0;

  return (
    <div className="mx-auto max-w-5xl animate-fade-in-up">
      <PageHeader
        title="Remedial Learning"
        description="Personalised study plans for topics where you need improvement."
      />

      {loading ? (
        <p className="text-slate-500">Loading your history…</p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : !history?.attempts.length ? (
        <Card className="p-8 text-center">
          <p className="text-4xl">🎉</p>
          <p className="mt-3 text-lg font-semibold text-slate-900">All caught up!</p>
          <p className="mt-1 text-sm text-slate-500">
            No failed assessments found. Keep up the great work!
          </p>
          <Link
            href="/dashboard/assessment"
            className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Take an Assessment
          </Link>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Left: list of failed attempts */}
          <div className="lg:col-span-2">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Failed Assessments ({history.attempts.length})
            </h2>
            <div className="space-y-2">
              {history.attempts.map((a) => (
                <button
                  key={a.attempt_id}
                  type="button"
                  onClick={() => void loadPlan(a.attempt_id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selectedAttemptId === a.attempt_id
                      ? "border-indigo-300 bg-indigo-50"
                      : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/50"
                  }`}
                >
                  <p className="font-semibold text-slate-900">{a.topic_name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Score: {a.score}/{a.total} ({a.percentage}%)
                  </p>
                  <p className="text-xs text-slate-400">
                    {new Date(a.completed_at).toLocaleDateString("en-IN")}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-red-400"
                      style={{ width: `${a.percentage}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: study plan */}
          <div className="lg:col-span-3">
            {planLoading ? (
              <Card className="flex items-center justify-center p-12">
                <div className="text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
                  <p className="mt-3 text-sm text-slate-500">Generating study plan…</p>
                </div>
              </Card>
            ) : plan ? (
              <div className="space-y-4">
                {/* Header */}
                <Card className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{plan.topic_name}</h3>
                      <p className="mt-0.5 text-sm text-slate-500">
                        Score: {plan.score}/{plan.total} ({plan.percentage}%)
                      </p>
                    </div>
                    <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                      Needs Improvement
                    </span>
                  </div>

                  {/* Score bar */}
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-red-400 to-amber-400"
                      style={{ width: `${plan.percentage}%` }}
                    />
                  </div>
                  <p className="mt-1 text-right text-xs text-slate-400">
                    {displayedWrongCount} wrong out of {displayedTotalCount} questions
                  </p>
                </Card>

                {/* Weak subtopics */}
                {plan.weak_subtopics.length > 0 && (
                  <Card className="p-5">
                    <h4 className="mb-3 text-sm font-semibold text-slate-900">⚠ Weak Areas</h4>
                    <div className="flex flex-wrap gap-2">
                      {plan.weak_subtopics.map((s) => (
                        <span key={s} className="rounded-lg bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                          {s}
                        </span>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Study plan */}
                <Card className="p-5">
                  <h4 className="mb-3 text-sm font-semibold text-slate-900">📋 Study Plan</h4>
                  <ol className="space-y-2">
                    {plan.study_plan.map((step, i) => (
                      <li key={i} className="flex gap-3 text-sm text-slate-700">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-600">
                          {i + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </Card>

                {/* Resources */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {(["courses", "videos", "practice", "notes"] as const).map((type) => {
                    const icons: Record<string, string> = { courses: "🎓", videos: "▶️", practice: "✏️", notes: "📄" };
                    const labels: Record<string, string> = { courses: "Courses", videos: "Videos", practice: "Practice", notes: "Notes" };
                    const items = plan.resources[type];
                    if (!items?.length) return null;
                    return (
                      <Card key={type} className="p-4">
                        <h5 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                          {icons[type]} {labels[type]}
                        </h5>
                        <ul className="space-y-1">
                          {items.map((item, i) => (
                            <li key={i} className="text-xs text-slate-600">• {item}</li>
                          ))}
                        </ul>
                      </Card>
                    );
                  })}
                </div>

                {/* Next steps */}
                <Card className="p-5">
                  <h4 className="mb-3 text-sm font-semibold text-slate-900">🚀 Next Steps</h4>
                  <ol className="space-y-1.5">
                    {plan.next_steps.map((step, i) => (
                      <li key={i} className="text-sm text-slate-700">{step}</li>
                    ))}
                  </ol>
                  <Link
                    href="/dashboard/assessment"
                    className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    Retry Assessment →
                  </Link>
                </Card>
              </div>
            ) : (
              <Card className="flex items-center justify-center p-12 text-center">
                <div>
                  <p className="text-4xl">👈</p>
                  <p className="mt-3 text-sm text-slate-500">
                    Select a failed assessment to see your personalised study plan
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
