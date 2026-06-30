"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { Badge, Card, PageHeader } from "@/components/ui";
import { getHeatmap, getTopics } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { HeatmapItem, Topic } from "@/lib/types";

const ACCENTS = [
  "from-indigo-500 to-blue-600",
  "from-teal-500 to-cyan-600",
  "from-violet-500 to-purple-600",
  "from-amber-500 to-orange-600",
];

export default function TopicSelectionPage() {
  const router = useRouter();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [heatmap, setHeatmap] = useState<HeatmapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getTopics(), getHeatmap()])
      .then(([topicList, heat]) => {
        setTopics(topicList);
        setHeatmap(heat);
      })
      .catch((err) => setError(err.message ?? "Failed to load topics"))
      .finally(() => setLoading(false));
  }, []);

  function masteryFor(topicName: string): number | null {
    const item = heatmap.find(
      (h) => h.topic.toLowerCase() === topicName.toLowerCase()
    );
    return item ? item.avg_score : null;
  }

  const visibleTopics = topics.filter(
    (topic, index, self) =>
      index === self.findIndex((item) => item.name === topic.name)
  );

  return (
    <div className="mx-auto max-w-6xl animate-fade-in-up">
      <PageHeader
        title="Choose a Topic"
        description="Select a subject to begin an assessment. Retry unlimited times until you reach mastery."
      />

      <div className="mb-6 rounded-2xl border border-indigo-200/60 bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <p className="text-sm text-indigo-900">
          <span className="font-semibold">Philosophy:</span> Learn → Assess →
          Improve → Retry → Mastery
        </p>
        <Badge variant="brand">Unlimited retries</Badge>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading topics…</p>
      ) : error ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : (
        <>
          <section className="grid gap-6 sm:grid-cols-2">
            {visibleTopics.map((topic, index) => {
            const mastery = masteryFor(topic.name);
            const subtopicCount = topic.subtopics.length;
            const questionCount = topic.question_count ?? 0;
            
            return (
              <Card
                key={topic.id}
                className="group flex flex-col overflow-hidden transition hover:shadow-md hover:shadow-slate-200/80"
              >
                <div
                  className={`h-1.5 bg-gradient-to-r ${ACCENTS[index % ACCENTS.length]}`}
                />
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {topic.name}
                    </h2>
                    <div className="flex gap-2">
                      <Badge>
                        {subtopicCount} subtopic{subtopicCount === 1 ? "" : "s"}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">
                    {topic.description ?? "Assessment topic"}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                    <span>
                      {questionCount} question{questionCount === 1 ? "" : "s"}
                    </span>
                    <span>
                      {subtopicCount} subtopic{subtopicCount === 1 ? "" : "s"}
                    </span>
                    {mastery !== null ? (
                      <span className="text-indigo-600">{mastery}% mastery</span>
                    ) : (
                      <span className="text-slate-400">Not attempted yet</span>
                    )}
                  </div>
                  
                  <Link
                      href={`/dashboard/assessment/take?topic_id=${topic.id}&topic_name=${encodeURIComponent(topic.name)}`}
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition group-hover:bg-indigo-500"
                    >
                      Start Assessment
                      <IconArrowRight />
                    </Link>
                </div>
              </Card>
            );
            })}
          </section>
        </>
      )}
    </div>
  );
}
