"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, PageHeader, Select, SkeletonCard, useToast } from "@/components/ui";
import { aiService } from "@/services/ai.service";
import { getTopics } from "@/lib/api";
import type { GeneratedQuestion, Topic } from "@/lib/types";

const DIFFICULTIES = ["easy", "medium", "hard"];
const COUNTS = [5, 10, 15, 20];

export default function AIGeneratePage() {
  const { toast } = useToast();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicId, setTopicId] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState("medium");
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [topicsLoading, setTopicsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const EXAM_MODULES = [
    { value: "", label: "None" },
    { value: "CBSE", label: "CBSE" },
    { value: "ICSE", label: "ICSE" },
    { value: "State Board", label: "State Board" },
    { value: "IIT-JEE", label: "IIT-JEE" },
    { value: "NEET", label: "NEET" },
    { value: "UPSC", label: "UPSC" },
    { value: "University Exams", label: "University Exams" },
  ];
  const [examModule, setExamModule] = useState<string>("");

  useEffect(() => {
    getTopics()
      .then((t) => {
        const deduped = t.filter((x, i, a) => i === a.findIndex((y) => y.name === x.name));
        setTopics(deduped);
        if (deduped.length > 0) setTopicId(deduped[0].id);
      })
      .catch((e) => setError(e.message))
      .finally(() => setTopicsLoading(false));
  }, []);

  async function handleGenerate(saveToDb = false) {
    if (!topicId) return;
    const topic = topics.find((t) => t.id === topicId);
    if (!topic) return;
    setError(null);
    setQuestions([]);
    setExpandedIndex(null);
    if (saveToDb) {
      setSaving(true);
    } else {
      setLoading(true);
    }
    try {
      const generated = await aiService.generateAIQuestions({
        topic: topic.name,
        topic_id: topicId,
        difficulty,
        count,
        save_to_db: saveToDb,
        exam_module: examModule || null,
      });
      setQuestions(generated);
      if (saveToDb) {
        toast(`Saved ${generated.length} AI-generated questions to ${topic.name}.`, "success");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate questions");
    } finally {
      if (saveToDb) {
        setSaving(false);
      } else {
        setLoading(false);
      }
    }
  }

  const selectedTopic = topics.find((t) => t.id === topicId);

  return (
    <div className="mx-auto max-w-4xl animate-fade-in-up space-y-8">
      <PageHeader
        title="AI Question Generator"
        description="Use AI to generate practice questions for any topic, with custom difficulty and count."
      />

      {/* Config Panel */}
      <Card className="p-6">
        <h2 className="mb-5 text-base font-semibold text-slate-900">
          Configure Generation
        </h2>

        {topicsLoading ? (
          <SkeletonCard lines={2} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="topic-select" className="mb-1.5 block text-sm font-medium text-slate-700">
                Topic
              </label>
              <Select
                id="topic-select"
                value={topicId ?? ""}
                onChange={(e) => setTopicId(Number(e.target.value))}
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="difficulty-select" className="mb-1.5 block text-sm font-medium text-slate-700">
                Difficulty
              </label>
              <Select
                id="difficulty-select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d.charAt(0).toUpperCase() + d.slice(1)}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="count-select" className="mb-1.5 block text-sm font-medium text-slate-700">
                Question Count
              </label>
              <Select
                id="count-select"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              >
                {COUNTS.map((c) => (
                  <option key={c} value={c}>
                    {c} questions
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="exam-module-select" className="mb-1.5 block text-sm font-medium text-slate-700">
                Exam Module
              </label>
              <Select
                id="exam-module-select"
                value={examModule}
                onChange={(e) => setExamModule(e.target.value)}
              >
                {EXAM_MODULES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}

        {selectedTopic && (
          <div className="mt-4 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
            <span className="font-semibold">{selectedTopic.name}</span>
            {selectedTopic.subject && ` · ${selectedTopic.subject}`}
            {selectedTopic.description && (
              <p className="mt-1 text-indigo-700/80">{selectedTopic.description}</p>
            )}
          </div>
        )}

              
        <div className="mt-5 flex gap-3">
          <Button
            onClick={() => void handleGenerate(false)}
            disabled={loading || saving || !topicId}
            className="flex-1 sm:flex-none sm:px-8"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Generating…
              </span>
            ) : (
              "✦ Generate Questions"
            )}
          </Button>
          <Button
            variant="secondary"
            onClick={() => void handleGenerate(true)}
            disabled={loading || saving || !topicId}
          >
            {saving ? "Saving…" : "Generate & Save"}
          </Button>
          {questions.length > 0 && (
            <Button
              variant="secondary"
              onClick={() => void handleGenerate(false)}
              disabled={loading || saving}
            >
              Regenerate
            </Button>
          )}
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </Card>

      {/* Generated Questions */}
      {questions.length > 0 && (
        <div>
          <div className="mb-4 flex items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Generated Questions
            </h2>
            <Badge variant="brand">{questions.length} questions</Badge>
            <Badge
              variant={
                difficulty === "hard" ? "warning" : difficulty === "medium" ? "brand" : "success"
              }
            >
              {difficulty}
            </Badge>
          </div>

          <div className="space-y-4">
            {questions.map((q, index) => (
              <Card key={index} className="overflow-hidden">
                <button
                  type="button"
                  className="w-full p-5 text-left"
                  onClick={() =>
                    setExpandedIndex(expandedIndex === index ? null : index)
                  }
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                      {index + 1}
                    </span>
                    <p className="flex-1 text-sm font-medium text-slate-900 leading-relaxed">
                      {q.text}
                    </p>
                    <span className="text-slate-400 text-sm">
                      {expandedIndex === index ? "▲" : "▼"}
                    </span>
                  </div>
                </button>

                {expandedIndex === index && (
                  <div className="border-t border-slate-100 px-5 pb-5 pt-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, optIdx) => {
                        const label = ["A", "B", "C", "D"][optIdx] as "A" | "B" | "C" | "D";
                        const isCorrect = label === q.correct_option;
                        return (
                          <div
                            key={optIdx}
                            className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm ${
                              isCorrect
                                ? "bg-emerald-50 ring-1 ring-emerald-300"
                                : "bg-slate-50"
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                isCorrect
                                  ? "bg-emerald-600 text-white"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {label}
                            </span>
                            <span
                              className={
                                isCorrect ? "font-medium text-emerald-900" : "text-slate-700"
                              }
                            >
                              {opt}
                              {isCorrect && (
                                <span className="ml-2 text-xs font-semibold text-emerald-600">
                                  ✓ Correct
                                </span>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="mt-4 rounded-xl bg-indigo-50 px-4 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                          Explanation
                        </p>
                        <p className="mt-1 text-sm text-indigo-900">{q.explanation}</p>
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-2">
                      <Badge
                        variant={
                          q.difficulty === "hard"
                            ? "warning"
                            : q.difficulty === "medium"
                              ? "brand"
                              : "success"
                        }
                      >
                        {q.difficulty}
                      </Badge>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-sm text-slate-500">
            These are AI-generated practice questions. Use them to prepare for your assessment or save them directly to the topic question bank.
          </div>
        </div>
      )}

      {/* Empty state if nothing generated yet */}
      {!loading && questions.length === 0 && !error && (
        <div className="flex flex-col items-center py-16 text-center">
          <span className="text-5xl">✦</span>
          <h3 className="mt-4 text-lg font-semibold text-slate-900">
            Ready to generate
          </h3>
          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Configure your topic, difficulty, and count above, then click Generate Questions.
          </p>
        </div>
      )}
    </div>
  );
}
