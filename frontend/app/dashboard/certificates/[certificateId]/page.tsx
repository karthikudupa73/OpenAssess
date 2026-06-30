"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { getCertificate } from "@/lib/api";
import { downloadCertificatePdf } from "@/lib/certificate-pdf";
import type { Certificate } from "@/lib/types";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-GB");
}

export default function CertificatePage() {
  const params = useParams<{ certificateId: string }>();
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCertificate(params.certificateId)
      .then(setCertificate)
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load certificate");
      })
      .finally(() => setLoading(false));
  }, [params.certificateId]);

  return (
    <div className="mx-auto max-w-5xl animate-fade-in-up">
      <PageHeader
        title="Certificate"
        description="View and download your OpenAssess participation certificate."
      />

      {loading ? <p className="text-slate-500">Loading certificate...</p> : null}
      {error ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {certificate ? (
        <>
          <Card className="relative overflow-hidden border-indigo-200 bg-gradient-to-br from-white via-indigo-50/40 to-slate-50 p-8 text-center sm:p-12">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
              {certificate.certificate_type === "achievement" ? "🏆" : "OA"}
            </div>
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-indigo-600">
              OpenAssess
            </p>
            <h1 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
              {certificate.certificate_type === "achievement"
                ? "Certificate of Achievement"
                : "Certificate of Participation"}
            </h1>
            <p className="mt-8 text-sm text-slate-600">This certifies that</p>
            <p className="mt-2 text-3xl font-bold text-slate-950">
              {certificate.student_name}
            </p>
            <p className="mt-6 text-sm text-slate-600">
              {certificate.certificate_type === "achievement"
                ? "has successfully achieved"
                : "participated in and completed"}
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {certificate.topic_name} Assessment
            </p>
            {certificate.certificate_type === "achievement" && (
              <p className="mt-4 text-sm text-slate-600">
                and demonstrated proficiency in the subject
              </p>
            )}
            <div className="mx-auto mt-8 grid max-w-xl gap-4 text-left sm:grid-cols-2">
              <div className="rounded-xl bg-white/80 p-4 ring-1 ring-slate-200">
                <p className="text-xs font-semibold uppercase text-slate-500">Score</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {certificate.score}/{certificate.total}
                </p>
              </div>
              <div className="rounded-xl bg-white/80 p-4 ring-1 ring-slate-200">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Percentage
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {certificate.percentage}%
                </p>
              </div>
              <div className="rounded-xl bg-white/80 p-4 ring-1 ring-slate-200">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Certificate ID
                </p>
                <p className="mt-1 font-bold text-slate-900">
                  {certificate.certificate_id}
                </p>
              </div>
              <div className="rounded-xl bg-white/80 p-4 ring-1 ring-slate-200">
                <p className="text-xs font-semibold uppercase text-slate-500">Date</p>
                <p className="mt-1 font-bold text-slate-900">
                  {formatDate(certificate.issued_at)}
                </p>
              </div>
            </div>
            <div className="mx-auto mt-8 flex min-h-24 min-w-24 items-center justify-center rounded-lg border border-slate-300 bg-white p-2">
              {certificate.qr_code_data_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={certificate.qr_code_data_url}
                  alt="Certificate verification QR code"
                  className="h-24 w-24"
                />
              ) : (
                <span className="text-xs font-semibold text-slate-500">QR unavailable</span>
              )}
            </div>
          </Card>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => downloadCertificatePdf(certificate)}
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              Download PDF
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to Dashboard
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
