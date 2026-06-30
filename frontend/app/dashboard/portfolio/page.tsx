"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TopicPerformance } from "@/components/topic-performance";
import { Badge, Card, PageHeader } from "@/components/ui";
import { downloadCertificatePdf } from "@/lib/certificate-pdf";
import { useAuth } from "@/contexts/auth-context";
import { getAnalytics, getCertificates, getHeatmap } from "@/lib/api";
import { getInitials } from "@/lib/auth";
import { normalizeHeatmapItems } from "@/lib/heatmap";
import type {
  AnalyticsSummary,
  Certificate,
  HeatmapItem,
} from "@/lib/types";

export default function PortfolioPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [heatmap, setHeatmap] = useState<HeatmapItem[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getAnalytics(), getHeatmap(), getCertificates()])
      .then(([summary, heat, certs]) => {
        setAnalytics(summary);
        setHeatmap(heat);
        setCertificates(certs);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load portfolio");
      })
      .finally(() => setLoading(false));
  }, []);

  const initials = user ? getInitials(user.full_name) : "?";
  const memberSince = user
    ? new Date(user.created_at).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "";
  const uniqueHeatmap = normalizeHeatmapItems(heatmap);

  // Certificate statistics
  const participationCertCount = certificates.filter(
    (c) => c.certificate_type === "participation"
  ).length;
  const achievementCertCount = certificates.filter(
    (c) => c.certificate_type === "achievement"
  ).length;
  const totalCertificates = certificates.length;
  const avgCertificateScore =
    certificates.length > 0
      ? Math.round(
          certificates.reduce((sum, c) => sum + c.percentage, 0) /
            certificates.length
        )
      : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-fade-in-up">
      <PageHeader
        title="Knowledge Portfolio"
        description="Your verified achievements, mastery levels, and performance — powered by live API data."
      />

      {error ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 px-6 py-8 sm:px-8">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-3xl font-bold text-white ring-2 ring-white/30 backdrop-blur">
              {initials}
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-2xl font-bold text-white">
                {user?.full_name ?? "Student"}
              </h2>
              <p className="mt-1 text-indigo-100">{user?.email}</p>
              {memberSince ? (
                <p className="mt-1 text-sm text-indigo-200/90">
                  Member since {memberSince}
                </p>
              ) : null}
              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur">
                Verified Learner
              </span>
            </div>
          </div>
        </div>
        <div className="grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            {
              label: "Certificates",
              value: loading ? "—" : String(totalCertificates),
              subtext: loading
                ? ""
                : `${participationCertCount} Participation, ${achievementCertCount} Achievement`,
            },
            {
              label: "Avg. Certificate Score",
              value: loading ? "—" : `${avgCertificateScore}%`,
              subtext: loading
                ? ""
                : analytics
                  ? `Overall: ${analytics.average_score}%`
                  : "",
            },
            {
              label: "Assessments",
              value: loading ? "—" : String(analytics?.total_attempts ?? 0),
              subtext: loading
                ? ""
                : `${analytics?.pass_rate ?? 0}% pass rate`,
            },
          ].map((stat, index) => (
            <div
              key={`${stat.label}-${index}`}
              className="px-6 py-5 text-center sm:text-left"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {stat.value}
              </p>
              {stat.subtext && (
                <p className="mt-1 text-xs text-slate-600">{stat.subtext}</p>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Achievement Certificates Section */}
      {achievementCertCount > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              🏆 Achievement Certificates
            </h2>
            <Badge variant="success">{achievementCertCount}</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {certificates
              .filter((c) => c.certificate_type === "achievement")
              .map((cert) => (
                <Card
                  key={cert.id}
                  className="flex flex-col border-emerald-200 bg-emerald-50/50 p-5 transition hover:shadow-md"
                >
                  <div className="mb-4 flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-200 text-xl text-emerald-700">
                      🏆
                    </div>
                    <Badge variant="success">{cert.percentage}%</Badge>
                  </div>
                  <h3 className="font-semibold text-slate-900">
                    {cert.topic_name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-emerald-700">
                    {cert.certificate_id}
                  </p>
                  <p className="mt-3 text-sm text-slate-600">
                    Score: {cert.score}/{cert.total}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Issued{" "}
                    {new Date(cert.issued_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/dashboard/certificates/${cert.certificate_id}`}
                      className="flex-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-center text-xs font-semibold text-white transition hover:bg-emerald-500"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => downloadCertificatePdf(cert)}
                      className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                    >
                      Download
                    </button>
                  </div>
                </Card>
              ))}
          </div>
        </section>
      )}

      {/* Participation Certificates Section */}
      {participationCertCount > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              ✓ Participation Certificates
            </h2>
            <Badge variant="brand">{participationCertCount}</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {certificates
              .filter((c) => c.certificate_type === "participation")
              .map((cert) => (
                <Card
                  key={cert.id}
                  className="flex flex-col border-indigo-200 bg-indigo-50/50 p-5 transition hover:shadow-md"
                >
                  <div className="mb-4 flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-200 text-indigo-700">
                      ✓
                    </div>
                    <Badge variant="brand">{cert.percentage}%</Badge>
                  </div>
                  <h3 className="font-semibold text-slate-900">
                    {cert.topic_name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-indigo-700">
                    {cert.certificate_id}
                  </p>
                  <p className="mt-3 text-sm text-slate-600">
                    Score: {cert.score}/{cert.total}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Issued{" "}
                    {new Date(cert.issued_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/dashboard/certificates/${cert.certificate_id}`}
                      className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-center text-xs font-semibold text-white transition hover:bg-indigo-500"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => downloadCertificatePdf(cert)}
                      className="flex-1 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"
                    >
                      Download
                    </button>
                  </div>
                </Card>
              ))}
          </div>
        </section>
      )}

      {/* No Certificates State */}
      {!loading && totalCertificates === 0 && (
        <section>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            My Certificates
          </h2>
          <Card className="p-8 text-center text-sm text-slate-500">
            No certificates yet. Complete assessments to earn participation and
            achievement certificates.
          </Card>
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 sm:p-8">
          <h2 className="mb-6 text-lg font-semibold text-slate-900">
            Topic Mastery
          </h2>
          {loading ? (
            <p className="text-slate-500">Loading…</p>
          ) : (
            <TopicPerformance items={uniqueHeatmap} />
          )}
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="mb-2 text-lg font-semibold text-slate-900">
            Topic Activity
          </h2>
          <p className="mb-6 text-sm text-slate-600">
            Attempt counts and average scores from your assessment history.
          </p>
          {loading ? (
            <p className="text-slate-500">Loading…</p>
          ) : uniqueHeatmap.length === 0 ? (
            <p className="text-sm text-slate-500">No activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {uniqueHeatmap.map((item, index) => (
                <li
                  key={`${item.topic}-${index}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-4 py-3 text-sm"
                >
                  <span className="font-medium text-slate-800">{item.topic}</span>
                  <span className="text-slate-600">
                    {item.attempts}× · {item.avg_score}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
