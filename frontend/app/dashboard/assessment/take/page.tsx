"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { CameraMonitor } from "@/components/proctoring/CameraMonitor";
import { FaceMonitor } from "@/components/proctoring/FaceMonitor";
import { FullscreenMonitor } from "@/components/proctoring/FullscreenMonitor";
import { TabMonitor } from "@/components/proctoring/TabMonitor";
import { Card } from "@/components/ui";
import { ProctoringProvider, useProctoring } from "@/contexts/proctoring-context";
import { ApiError, getProctoringReport, startQuiz, submitQuiz } from "@/lib/api";
import { saveQuizSession } from "@/lib/quiz-session";
import type { QuizQuestion } from "@/lib/types";

const INITIAL_TIME_SECONDS = 900;
const ASSESSMENT_QUESTION_COUNT = 10;
const OPTION_LABELS = ["A", "B", "C", "D"] as const;

function formatTimeRemaining(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function TakeAssessmentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topicId = Number(searchParams.get("topic_id"));
  const topicName = searchParams.get("topic_name") ?? "Assessment";
  const {
    setAttemptId: setProctorAttemptId,
    warningCount,
    warningMessage,
    autoSubmitRequested,
    clearAutoSubmitRequest,
    startCamera,
    requestMicrophonePermission,
    enableFullscreen,
    verifyFaceBeforeStart,
    startFaceDetection,
    startFullscreenMonitoring,
    startTabMonitoring,
    startViolationTracking,
    startCameraMonitoring,
    stopCamera,
    stopFaceDetection,
    stopAllMonitoring,
  } = useProctoring();

  const [hasStarted, setHasStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [monitoringActive, setMonitoringActive] = useState(false);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, "A" | "B" | "C" | "D" | null>
  >({});
  const [secondsRemaining, setSecondsRemaining] = useState(
    INITIAL_TIME_SECONDS
  );

  const autoSubmitRef = useRef(false);
  const stateRef = useRef({ attemptId, questions, selectedAnswers });

  useEffect(() => {
    stateRef.current = { attemptId, questions, selectedAnswers };
  }, [attemptId, questions, selectedAnswers]);

  const REQUIRED_PROCTORING_MESSAGE =
    "Camera access and fullscreen mode are required to start this assessment.";

  const handleStartAssessment = async () => {
    if (!topicId || Number.isNaN(topicId)) {
      setError("Invalid topic. Please select a topic first.");
      return;
    }

    setStarting(true);
    setLoading(true);
    setError(null);

    try {
      const cameraReady = await startCamera();
      if (!cameraReady) {
        setError("Camera permission is required. Please click 'Allow' when your browser asks for camera access, then try again.");
        return;
      }

      await requestMicrophonePermission();

      const fullscreenReady = await enableFullscreen();
      if (!fullscreenReady) {
        setError("Fullscreen mode is required. Please click 'Allow' or press F11, then try again.");
        return;
      }

      // Face check is best-effort; it won't block the start if unsupported or inconclusive
      await verifyFaceBeforeStart();

      const data = await startQuiz(topicId, ASSESSMENT_QUESTION_COUNT);
      setAttemptId(data.attempt_id);
      setProctorAttemptId(data.attempt_id);
      setQuestions(data.questions);
      const initial: Record<number, "A" | "B" | "C" | "D" | null> = {};
      for (const q of data.questions) {
        initial[q.id] = null;
      }
      setSelectedAnswers(initial);

      // Required startup hooks when assessment begins.
      await startCamera();
      startFaceDetection();
      startFullscreenMonitoring();
      startTabMonitoring();
      startViolationTracking();
      startCameraMonitoring();

      setMonitoringActive(true);
      setHasStarted(true);
      setSecondsRemaining(INITIAL_TIME_SECONDS);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to start quiz");
    } finally {
      setLoading(false);
      setStarting(false);
    }
  };

  useEffect(() => {
    if (!autoSubmitRequested) {
      return;
    }

    clearAutoSubmitRequest();
    void doSubmit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSubmitRequested, clearAutoSubmitRequest]);

  async function doSubmit(forceSubmit = false) {
    const { attemptId: aid, questions: qs, selectedAnswers: answers } =
      stateRef.current;
    if (!aid || qs.length === 0 || autoSubmitRef.current) return;

    const unanswered = qs.some((q) => answers[q.id] === null);
    if (
      unanswered &&
      !forceSubmit &&
      !window.confirm("You have unanswered questions. Are you sure you want to submit?")
    ) {
      return;
    }

    autoSubmitRef.current = true;
    setSubmitting(true);

    try {
      const payload = qs.map((q) => ({
        question_id: q.id,
        selected_option: answers[q.id],
      }));
      const result = await submitQuiz(aid, payload);

      stopCamera();
      stopFaceDetection();
      stopAllMonitoring();

      let proctoringReport;
      try {
        proctoringReport = await getProctoringReport(aid);
      } catch {
        proctoringReport = undefined;
      }

      saveQuizSession({ topicName, questions: qs, result, proctoringReport });
      router.push("/dashboard/assessment/results");
    } catch (err) {
      autoSubmitRef.current = false;
      setSubmitting(false);
      setError(err instanceof ApiError ? err.message : "Submit failed");
    }
  }

  useEffect(() => {
    if (!hasStarted || loading || questions.length === 0) return;

    const intervalId = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [hasStarted, loading, questions.length]);

  useEffect(() => {
    if (!hasStarted || secondsRemaining > 0 || loading || questions.length === 0) return;
    const timeoutId = window.setTimeout(() => void doSubmit(), 0);
    return () => window.clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasStarted, secondsRemaining, loading, questions.length]);

  useEffect(() => {
    return () => {
      setProctorAttemptId(null);
      stopAllMonitoring();
    };
  }, [setProctorAttemptId, stopAllMonitoring]);

  if (loading && !hasStarted) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 animate-fade-in-up">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        <p className="text-center text-slate-500">
          {starting ? "Setting up camera & proctoring…" : "Preparing assessment…"}
        </p>
      </div>
    );
  }

  if (!hasStarted) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col animate-fade-in-up">
        <Card className="p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">{topicName}</h1>
          <p className="mt-1 text-sm text-slate-500">AI Proctored Assessment</p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 text-center">
            {[
              { icon: "📷", label: "Camera", status: "Required" },
              { icon: "🎤", label: "Microphone", status: "Optional" },
              { icon: "⛶", label: "Fullscreen", status: "Required" },
              { icon: "👁️", label: "Face Monitor", status: "Auto" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div className="text-2xl">{item.icon}</div>
                <p className="mt-1 text-xs font-semibold text-slate-700">{item.label}</p>
                <p className="text-xs text-slate-400">{item.status}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <p className="font-semibold">Before you begin:</p>
            <ul className="mt-2 space-y-1 list-disc pl-4">
              <li>Sit in a well-lit room with your face clearly visible</li>
              <li>Do not switch tabs or minimize the window</li>
              <li>3 proctoring violations will auto-submit the assessment</li>
              <li>Ensure your internet connection is stable</li>
            </ul>
          </div>

          {error ? (
            <div className="mt-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3">
              <p className="text-sm font-semibold text-red-700">⚠ Could not start assessment</p>
              <p className="mt-1 text-sm text-red-600">{error}</p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleStartAssessment()}
              disabled={starting}
              className="flex-1 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {starting ? "Starting…" : "Start Assessment"}
            </button>
            <Link
              href="/dashboard/assessment"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to Topics
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <p className="text-center text-slate-500">Loading assessment…</p>
    );
  }

  if (error && questions.length === 0) {
    return (
      <div className="mx-auto max-w-lg text-center">
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
        <Link
          href="/dashboard/assessment"
          className="mt-4 inline-block text-sm font-semibold text-indigo-600"
        >
          ← Back to topics
        </Link>
      </div>
    );
  }

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex];
  const selectedOption = selectedAnswers[currentQuestion.id];
  const answeredCount = Object.values(selectedAnswers).filter(
    (v) => v !== null
  ).length;
  const isLastQuestion = currentQuestionIndex === totalQuestions - 1;
  const isLowTime = secondsRemaining > 0 && secondsRemaining <= 120;

  const selectOption = (letter: "A" | "B" | "C" | "D") => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: letter,
    }));
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col animate-fade-in-up">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard/assessment"
            className="text-sm font-medium text-slate-500 hover:text-indigo-600"
          >
            ← Back to topics
          </Link>
          <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {topicName} Assessment
          </h1>
        </div>
        <div
          className={`inline-flex items-center gap-2 self-start rounded-xl px-4 py-2 text-sm font-semibold tabular-nums ${
            isLowTime
              ? "bg-red-50 text-red-700 ring-1 ring-red-200"
              : "bg-slate-100 text-slate-800"
          }`}
        >
          <span className="font-normal text-slate-500">Time</span>
          {formatTimeRemaining(secondsRemaining)}
        </div>
      </div>

      {error ? (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {warningMessage ? (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800">
          {warningMessage}
        </p>
      ) : null}

      {warningCount > 0 ? (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800">
          Proctoring Warning {Math.min(warningCount, 3)} of 3
        </p>
      ) : null}

      <CameraMonitor active={monitoringActive} />
      <FaceMonitor active={monitoringActive} />
      <TabMonitor active={monitoringActive} />
      <FullscreenMonitor active={monitoringActive} />

      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_auto]">
        <div>
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium text-slate-700">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </span>
            <span className="text-slate-500">
              {answeredCount}/{totalQuestions} answered
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
              style={{
                width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%`,
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 lg:justify-end">
          {questions.map((q, index) => {
            const answered = selectedAnswers[q.id] !== null;
            const isCurrent = index === currentQuestionIndex;
            return (
              <button
                key={q.id}
              type="button"
              onClick={() => setCurrentQuestionIndex(index)}
              disabled={submitting}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold transition ${
                  isCurrent
                    ? "bg-indigo-600 text-white shadow-md"
                    : answered
                      ? "bg-indigo-100 text-indigo-700"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                {index + 1}
              </button>
            );
          })}
        </div>
      </div>

      <Card className="p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          {topicName} · {currentQuestion.difficulty}
        </p>
        <h2 className="mt-3 text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl">
          {currentQuestion.text}
        </h2>

        <ul className="mt-8 space-y-3">
          {currentQuestion.options.map((label, index) => {
            const letter = OPTION_LABELS[index];
            const isSelected = selectedOption === letter;
            return (
              <li key={letter}>
                <button
                  type="button"
                  onClick={() => selectOption(letter)}
                  disabled={submitting}
                  className={`flex w-full items-center gap-4 rounded-xl border-2 px-4 py-4 text-left transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60 ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50/80 shadow-sm"
                      : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                      isSelected
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="text-base font-medium text-slate-900">
                    {label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <footer className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={() => setCurrentQuestionIndex((i) => i - 1)}
            disabled={currentQuestionIndex === 0 || submitting}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          {isLastQuestion ? (
            <button
              type="button"
              onClick={() => void doSubmit()}
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit Assessment"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentQuestionIndex((i) => i + 1)}
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next Question
            </button>
          )}
        </footer>
      </Card>
    </div>
  );
}

export default function TakeAssessmentPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
      <ProctoringProvider>
        <TakeAssessmentContent />
      </ProctoringProvider>
    </Suspense>
  );
}
