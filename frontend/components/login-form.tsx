"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { IconSparkles, LogoMark } from "@/components/icons";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";

const ROLES = [
  { value: "student", label: "Student", icon: "🎓", desc: "Take assessments & earn certificates" },
  { value: "tutor", label: "Tutor", icon: "📚", desc: "Teach and schedule remedial classes" },
  { value: "employer", label: "Employer", icon: "🏢", desc: "Search and hire certified candidates" },
  { value: "university", label: "University", icon: "🏛️", desc: "Manage academic assessments" },
];

export function LoginForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(fullName, email, password, role);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Invalid email or password.");
      } else {
        setError(err instanceof ApiError ? err.message : "Something went wrong");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-card-enter w-full max-w-md">
      <div className="mb-8 flex flex-col items-center text-center">
        <Link href="/" className="flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <div className="text-left">
            <span className="block text-xl font-bold tracking-tight text-white">
              OpenAssess
            </span>
            <span className="block text-xs font-medium text-white/60">
              Continuous Assessment Platform
            </span>
          </div>
        </Link>
      </div>

      <div className="rounded-2xl border border-white/20 bg-white/10 p-8 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-10">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {mode === "login" ? "Welcome back" : "Create account"}
          </h1>
          <p className="mt-2 text-sm text-white/70">
            {mode === "login"
              ? "Sign in to continue your learning journey"
              : "Register to start assessing your skills"}
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {mode === "register" ? (
            <>
              <div>
                <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium text-white">
                  Full name
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jordan Smith"
                  className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white outline-none transition placeholder:text-white/40 focus:border-[#38BDF8]/60 focus:bg-white/15 focus:ring-2 focus:ring-[#38BDF8]/30"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">I am a…</label>
                <div className="grid grid-cols-2 gap-2">
                  {ROLES.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setRole(r.value)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                        role === r.value
                          ? "border-[#38BDF8]/60 bg-[#38BDF8]/15 text-white"
                          : "border-white/15 bg-white/5 text-white/70 hover:border-white/30 hover:bg-white/10"
                      }`}
                    >
                      <span className="text-lg">{r.icon}</span>
                      <span className="mt-0.5 text-xs font-semibold">{r.label}</span>
                      <span className="mt-0.5 text-[10px] leading-tight opacity-60">{r.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-white">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white outline-none transition placeholder:text-white/40 focus:border-[#38BDF8]/60 focus:bg-white/15 focus:ring-2 focus:ring-[#38BDF8]/30"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-white">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={8}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white outline-none transition placeholder:text-white/40 focus:border-[#38BDF8]/60 focus:bg-white/15 focus:ring-2 focus:ring-[#38BDF8]/30"
            />
          </div>

          {error ? (
            <p className="rounded-lg bg-red-500/20 px-3 py-2 text-sm text-red-200">{error}</p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0D9488]/30 transition hover:bg-[#0f766e] hover:shadow-[0_0_28px_rgba(13,148,136,0.55)] focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:ring-offset-2 focus:ring-offset-[#1A2642] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? "Please wait…"
              : mode === "login"
                ? "Sign in to Dashboard"
                : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-white/50">
          {mode === "login" ? "No account yet?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError(null);
            }}
            className="font-medium text-[#38BDF8] transition hover:text-[#7dd3fc] hover:underline"
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </p>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/80 backdrop-blur-md">
        <IconSparkles className="h-5 w-5 shrink-0 text-[#38BDF8]" />
        <span>AI-powered explanations after every assessment</span>
      </div>
    </div>
  );
}
