"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { IconArrowRight, IconSparkles, IconFilter } from "@/components/icons";
import { Badge, Card, Input, PageHeader, Select, SkeletonCard } from "@/components/ui";
import { getExamCriteria, getExamModules, getHeatmap, getTopics } from "@/lib/api";
import { questionPaperService } from "@/services/question-paper.service";
import type { ExamCriteria, ExamModule, HeatmapItem, QuestionPaper, Topic } from "@/lib/types";

const ACCENTS = [
  "from-indigo-500 to-blue-600",
  "from-teal-500 to-cyan-600",
  "from-violet-500 to-purple-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-emerald-500 to-green-600",
];

const DIFFICULTY_LABELS = ["All", "Easy", "Medium", "Hard", "Adaptive"] as const;
const EXAM_TRACK_KEYWORDS = ["cbse", "icse", "neet", "jee", "upsc", "state board", "board exam", "university exam", "entrance exam"];

const BOARD_OPTIONS = ["All", "CBSE", "ICSE", "Karnataka State", "Maharashtra State", "Tamil Nadu State", "IIT-JEE", "NEET", "UPSC", "IB", "Cambridge IGCSE"];
const CLASS_OPTIONS = ["All", "Class 10", "Class 12", "Year 1", "Year 2", "Year 3"];
const SUBJECT_OPTIONS = ["All", "Mathematics", "Physics", "Chemistry", "Biology", "Science", "Social Science", "English", "Computer Science"];

export default function AssessmentLibraryPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [heatmap, setHeatmap] = useState<HeatmapItem[]>([]);
  const [papers, setPapers] = useState<QuestionPaper[]>([]);
  const [examModules, setExamModules] = useState<ExamModule[]>([]);
  const [criteria, setCriteria] = useState<ExamCriteria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [insightsError, setInsightsError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [boardFilter, setBoardFilter] = useState("All");
  const [classFilter, setClassFilter] = useState("All");
  
  // Question paper filters
  const [paperSearch, setPaperSearch] = useState("");
  const [paperCategoryFilter, setPaperCategoryFilter] = useState("All");
  const [paperBoardFilter, setPaperBoardFilter] = useState("All");
  const [paperYearFilter, setPaperYearFilter] = useState("All");
  const [paperSubjectFilter, setPaperSubjectFilter] = useState("All");

  useEffect(() => {
    let cancelled = false;

    getTopics()
      .then((topicList) => {
        if (cancelled) return;
        setTopics(topicList);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load topics");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    getHeatmap()
      .then((heat) => {
        if (cancelled) return;
        setHeatmap(heat);
      })
      .catch((err) => {
        if (cancelled) return;
        setHeatmap([]);
        setInsightsError(err instanceof Error ? err.message : "Progress insights are temporarily unavailable");
      });

    questionPaperService.getQuestionPapers()
      .then((items) => {
        if (cancelled) return;
        setPapers(items);
      })
      .catch((err) => {
        if (cancelled) return;
        setPapers([]);
        setInsightsError(err instanceof Error ? err.message : "Question papers are temporarily unavailable");
      });

    getExamCriteria()
      .then((items) => {
        if (cancelled) return;
        setCriteria(items);
      })
      .catch(() => {
        if (cancelled) return;
        setCriteria([]);
      });

    getExamModules()
      .then((items) => {
        if (cancelled) return;
        setExamModules(items);
      })
      .catch(() => {
        if (cancelled) return;
        setExamModules([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const criteriaDifficultyByTopic = useMemo(() => {
    const next = new Map<number, Set<string>>();
    for (const item of criteria) {
      const entry = next.get(item.topic_id) ?? new Set<string>();
      entry.add(item.difficulty.toLowerCase());
      next.set(item.topic_id, entry);
    }
    return next;
  }, [criteria]);

  function masteryFor(topicName: string): number | null {
    const item = heatmap.find(
      (h) => h.topic.toLowerCase() === topicName.toLowerCase()
    );
    return item ? item.avg_score : null;
  }

  function attemptsFor(topicName: string): number {
    const item = heatmap.find(
      (h) => h.topic.toLowerCase() === topicName.toLowerCase()
    );
    return item ? item.attempts : 0;
  }

  const subjects = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const t of topics) {
      if (t.subject) set.add(t.subject);
    }
    return Array.from(set);
  }, [topics]);

  const paperBoards = useMemo(() => ["All", ...Array.from(new Set(papers.map((paper) => paper.board))).sort()], [papers]);
  const paperCategories = useMemo(() => ["All", ...Array.from(new Set(papers.map((paper) => paper.exam_category))).sort()], [papers]);
  const paperYears = useMemo(() => ["All", ...Array.from(new Set(papers.map((paper) => String(paper.year)))).sort((a, b) => Number(b) - Number(a))], [papers]);
  const paperSubjects = useMemo(() => ["All", ...Array.from(new Set(papers.map((paper) => paper.subject))).sort()], [papers]);

  const visibleTopics = useMemo(() => {
    const deduped = topics.filter(
      (t, i, arr) => i === arr.findIndex((x) => x.name === t.name)
    );
    return deduped.filter((t) => {
      const matchesSearch =
        !search ||
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        (t.description ?? "").toLowerCase().includes(search.toLowerCase());
      const matchesSubject =
        subjectFilter === "All" || t.subject === subjectFilter;
      const matchesDifficulty = difficultyFilter === "All"
        || criteriaDifficultyByTopic.get(t.id)?.has(difficultyFilter.toLowerCase())
        || false;
      const matchesBoard = boardFilter === "All" || 
        (t.subject?.toLowerCase().includes(boardFilter.toLowerCase()) || false);
      const matchesClass = classFilter === "All" || 
        (t.description?.toLowerCase().includes(classFilter.toLowerCase()) || false);
      return matchesSearch && matchesSubject && matchesDifficulty && matchesBoard && matchesClass;
    });
  }, [criteriaDifficultyByTopic, topics, search, subjectFilter, difficultyFilter, boardFilter, classFilter]);

  const visiblePapers = useMemo(() => {
    const filtered = papers.filter((paper) => {
      const matchesSearch =
        !paperSearch ||
        paper.exam_name.toLowerCase().includes(paperSearch.toLowerCase()) ||
        paper.subject.toLowerCase().includes(paperSearch.toLowerCase()) ||
        (paper.topic_name ?? "").toLowerCase().includes(paperSearch.toLowerCase());
      const matchesCategory = paperCategoryFilter === "All" || paper.exam_category === paperCategoryFilter;
      const matchesBoard = paperBoardFilter === "All" || paper.board === paperBoardFilter;
      const matchesYear = paperYearFilter === "All" || String(paper.year) === paperYearFilter;
      const matchesSubject = paperSubjectFilter === "All" || paper.subject === paperSubjectFilter;
      return matchesSearch && matchesCategory && matchesBoard && matchesYear && matchesSubject;
    });
    return filtered.sort((a, b) => {
      const aReady = a.total_questions > 40 ? 1 : 0;
      const bReady = b.total_questions > 40 ? 1 : 0;
      if (aReady !== bReady) return bReady - aReady;
      return b.year - a.year;
    });
  }, [paperBoardFilter, paperCategoryFilter, paperSearch, paperYearFilter, paperSubjectFilter, papers]);

  const examTrackTopics = useMemo(() => {
    return visibleTopics.filter((topic) => {
      const haystack = `${topic.name} ${topic.subject ?? ""} ${topic.description ?? ""}`.toLowerCase();
      return EXAM_TRACK_KEYWORDS.some((keyword) => haystack.includes(keyword));
    });
  }, [visibleTopics]);

  const courseTopics = useMemo(() => {
    const examTopicIds = new Set(examTrackTopics.map((topic) => topic.id));
    return visibleTopics.filter((topic) => !examTopicIds.has(topic.id));
  }, [examTrackTopics, visibleTopics]);

  const renderTopicGrid = (topicList: Topic[]) => (
    <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {topicList.map((topic, index) => {
        const mastery = masteryFor(topic.name);
        const attempts = attemptsFor(topic.name);
        const subtopicCount = topic.subtopics.length;
        const questionCount = topic.question_count ?? topic.total_questions ?? 0;
        const topicDifficulties = Array.from(criteriaDifficultyByTopic.get(topic.id) ?? []).sort();

        return (
          <Card
            key={topic.id}
            className="group flex flex-col overflow-hidden transition hover:shadow-lg hover:shadow-slate-200"
          >
            <div className={`h-1.5 bg-gradient-to-r ${ACCENTS[index % ACCENTS.length]}`} />
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-900">{topic.name}</h2>
                <div className="flex flex-wrap gap-1.5">
                  {topic.subject && <Badge variant="brand">{topic.subject}</Badge>}
                  {mastery !== null && mastery >= 80 && <Badge variant="success">Mastered</Badge>}
                  {topicDifficulties.slice(0, 2).map((level) => (
                    <Badge key={level} variant="default">{level}</Badge>
                  ))}
                </div>
              </div>

              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                {topic.description ?? "Click to start this assessment topic."}
              </p>

              {subtopicCount > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {topic.subtopics.slice(0, 4).map((sub) => (
                    <span
                      key={sub.id}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                    >
                      {sub.name}
                    </span>
                  ))}
                  {subtopicCount > 4 && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                      +{subtopicCount - 4} more
                    </span>
                  )}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                <span>{questionCount} questions</span>
                <span>{subtopicCount} subtopic{subtopicCount !== 1 ? "s" : ""}</span>
                {topic.duration && <span>{topic.duration} min</span>}
                {topic.passing_score && <span>Pass at {topic.passing_score}%</span>}
                {attempts > 0 && (
                  <span className="text-indigo-600">
                    {attempts} attempt{attempts !== 1 ? "s" : ""}
                  </span>
                )}
              </div>

              {mastery !== null && (
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Mastery</span>
                    <span
                      className={
                        mastery >= 80
                          ? "font-semibold text-emerald-700"
                          : mastery >= 60
                            ? "font-semibold text-indigo-700"
                            : "font-semibold text-amber-700"
                      }
                    >
                      {mastery}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        mastery >= 80
                          ? "bg-emerald-500"
                          : mastery >= 60
                            ? "bg-indigo-500"
                            : "bg-amber-400"
                      }`}
                      style={{ width: `${mastery}%` }}
                    />
                  </div>
                </div>
              )}

              <Link
                href={`/dashboard/assessment/take?topic_id=${topic.id}&topic_name=${encodeURIComponent(topic.name)}`}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition group-hover:bg-indigo-500"
              >
                {mastery !== null ? "Retry Assessment" : "Start Assessment"}
                <IconArrowRight />
              </Link>
            </div>
          </Card>
        );
      })}
    </section>
  );

  return (
    <div className="mx-auto max-w-7xl animate-fade-in-up">
      <PageHeader
        title="Assessment Library"
        description="Browse all topics, filter by board/class/subject, and start an assessment. Retry unlimited times."
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/assessment/criteria"
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              Question Papers
            </Link>
            <Link
              href="/dashboard/assessment/generate"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-600/25 transition hover:bg-violet-500"
            >
              <IconSparkles className="h-4 w-4" />
              AI Generate
            </Link>
          </div>
        }
      />

      {/* Enhanced Filters */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              type="search"
              placeholder="Search topics by name, subject, or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search topics"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Select
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
              className="sm:w-40"
              aria-label="Filter by board"
            >
              {BOARD_OPTIONS.map((board) => (
                <option key={board} value={board}>
                  {board}
                </option>
              ))}
            </Select>
            <Select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="sm:w-36"
              aria-label="Filter by class"
            >
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </Select>
            <Select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="sm:w-40"
              aria-label="Filter by subject"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="sm:w-36"
              aria-label="Filter by difficulty"
            >
              {DIFFICULTY_LABELS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div className="mb-4 rounded-2xl border border-indigo-200/60 bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <p className="text-sm text-indigo-900">
          <span className="font-semibold">Philosophy:</span> Learn → Assess → Improve → Retry → Mastery
        </p>
        <Badge variant="brand">Unlimited retries</Badge>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {insightsError && !error && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {insightsError}
        </p>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => <SkeletonCard key={i} lines={4} />)}
        </div>
      ) : visibleTopics.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center">
          <span className="text-5xl">🔍</span>
          <h3 className="mt-4 text-lg font-semibold text-slate-900">No topics found</h3>
          <p className="mt-2 text-sm text-slate-500">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {examTrackTopics.length > 0 ? (
            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Board & Competitive Exam Assessments</h2>
                <p className="text-sm text-slate-500">CBSE, ICSE, State Boards, IIT-JEE, NEET, UPSC, and other exam-focused practice topics.</p>
              </div>
              {renderTopicGrid(examTrackTopics)}
            </section>
          ) : null}

          {courseTopics.length > 0 ? (
            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Course Assessments</h2>
                <p className="text-sm text-slate-500">Programming and regular curriculum topics.</p>
              </div>
              {renderTopicGrid(courseTopics)}
            </section>
          ) : null}
        </div>
      )}

      <p className="mt-6 text-center text-xs text-slate-400">
        {visibleTopics.length} topic{visibleTopics.length !== 1 ? "s" : ""} shown
      </p>

      {/* Exam Modules Section */}
      <section className="mt-10 space-y-4">
        {examModules.length > 0 ? (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Exam Modules</h2>
              <p className="text-sm text-slate-500">Open dedicated modules for CBSE, ICSE, State Board, IIT-JEE, NEET, UPSC, and University Exams.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {examModules.map((module) => (
                <Card key={module.slug} className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{module.display_name}</p>
                  <p className="mt-2 text-sm text-slate-600">{module.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <Badge variant="brand">{module.published_papers} published</Badge>
                    <Badge variant="brand">{module.rules.default_duration_minutes} min</Badge>
                    <Badge variant="brand">{module.rules.minimum_question_count}+ questions</Badge>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/dashboard/assessment/exams/${module.slug}`}
                      className="inline-flex flex-1 items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Open Module
                    </Link>
                    <Link
                      href={`/dashboard/assessment/criteria?category=${module.slug}`}
                      className="inline-flex flex-1 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Question Papers
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Previous Year Question Papers Section */}
      <section className="mt-10 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Previous Year Question Papers</h2>
            <p className="text-sm text-slate-500">Browse published papers, preview questions, or jump into a full-paper attempt.</p>
          </div>
          <Link
            href="/dashboard/assessment/criteria"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Open Repository
          </Link>
        </div>

        <div className="grid gap-3 lg:grid-cols-5">
          <Input type="search" value={paperSearch} onChange={(e) => setPaperSearch(e.target.value)} placeholder="Search papers" />
          <Select value={paperCategoryFilter} onChange={(e) => setPaperCategoryFilter(e.target.value)}>
            {paperCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
          <Select value={paperBoardFilter} onChange={(e) => setPaperBoardFilter(e.target.value)}>
            {paperBoards.map((boardName) => (
              <option key={boardName} value={boardName}>
                {boardName}
              </option>
            ))}
          </Select>
          <Select value={paperSubjectFilter} onChange={(e) => setPaperSubjectFilter(e.target.value)}>
            {paperSubjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </Select>
          <Select value={paperYearFilter} onChange={(e) => setPaperYearFilter(e.target.value)}>
            {paperYears.map((paperYear) => (
              <option key={paperYear} value={paperYear}>
                {paperYear}
              </option>
            ))}
          </Select>
        </div>

        {visiblePapers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
            No question papers match the current filters.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePapers.slice(0, 6).map((paper) => (
              <Card key={paper.id} className="overflow-hidden">
                <div className={`h-1.5 bg-gradient-to-r ${ACCENTS[paper.id % ACCENTS.length]}`} />
                <div className="p-5">
                  {paper.total_questions < 60 ? (
                      <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                        This paper has fewer than 60 questions. Preview metadata only.
                      </p>
                    ) : null}

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{paper.exam_category}</p>
                      <h3 className="mt-1 text-lg font-semibold text-slate-900">{paper.exam_name}</h3>
                      <p className="mt-1 text-sm text-slate-600">{paper.board} · {paper.subject} · {paper.year}</p>
                    </div>
                    <Badge variant={paper.is_published ? "success" : "warning"}>{paper.is_published ? "Published" : "Draft"}</Badge>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    {paper.class_name ? <Badge variant="brand">{paper.class_name}</Badge> : null}
                    {paper.topic_name ? <Badge variant="brand">{paper.topic_name}</Badge> : null}
                    {paper.difficulty ? <Badge variant="brand">{paper.difficulty}</Badge> : null}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/dashboard/assessment/criteria?paper_id=${paper.id}`}
                      className="inline-flex flex-1 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500"
                    >
                      Preview
                    </Link>
                    {paper.total_questions >= 60 ? (
                      <Link
                        href={`/dashboard/assessment/take?paper_id=${paper.id}&topic_name=${encodeURIComponent(paper.exam_name)}`}
                        className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        Attempt
                      </Link>
                    ) : (
                      <span className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-400">
                        Attempt Unavailable
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
