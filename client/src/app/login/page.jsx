"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

function isValidJwt(token) {
  return typeof token === "string" && token.trim().split(".").length === 3;
}

function saveAuthSession(data) {
  if (typeof window === "undefined") return;

  const token = data?.token;
  const user = data?.user;

  if (!isValidJwt(token)) {
    throw new Error("Login succeeded, but server did not return a valid token.");
  }

  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user || {}));

  // Backward-compatible keys for your existing Healix code.
  localStorage.setItem("healix_token", token);
  localStorage.setItem("healix_user", JSON.stringify(user || {}));

  // Also set cookie because your auth.js can read cookie token.
  document.cookie = `token=${encodeURIComponent(
    token
  )}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

export default function LoginPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!email || !password) {
      setError("Email and password are required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data?.error || "Login failed.");
      }

      saveAuthSession(data);

      router.push("/chatbot");
      router.refresh();
    } catch (err) {
      setError(err?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#090513] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(132,76,255,0.22),transparent_34%),radial-gradient(circle_at_85%_16%,rgba(236,72,153,0.13),transparent_28%),radial-gradient(circle_at_55%_92%,rgba(190,242,100,0.10),transparent_32%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(15,8,32,0.98),rgba(10,5,22,0.96)_45%,rgba(18,8,35,0.98))]" />
        <div className="absolute left-[8%] top-[16%] h-72 w-72 rounded-full bg-violet-500/18 blur-[90px]" />
        <div className="absolute right-[10%] top-[22%] h-80 w-80 rounded-full bg-fuchsia-500/12 blur-[100px]" />
        <div className="absolute bottom-[6%] left-[38%] h-96 w-96 rounded-full bg-lime-300/8 blur-[115px]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/[0.045] to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.28)_74%)]" />
      </div>

      <section className="relative z-10 mx-auto grid min-h-screen max-w-7xl grid-cols-1 items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:px-8">
        <div className="hidden lg:block">
          <Link href="/" className="mb-10 inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20">
              <HeartPulse size={25} />
            </div>

            <div>
              <p className="text-xl font-black tracking-tight">Healix</p>
              <p className="text-xs font-medium italic text-violet-100/60">
                AI student wellness assistant
              </p>
            </div>
          </Link>

          <div className="max-w-xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-lime-300/20 bg-lime-300/10 px-4 py-2 text-xs font-black text-lime-200">
              <Sparkles size={15} />
              Welcome back
            </div>

            <h1 className="text-5xl font-black leading-tight tracking-tight">
              Continue your{" "}
              <span className="bg-gradient-to-r from-lime-200 via-orange-200 to-fuchsia-200 bg-clip-text text-transparent">
                health journey
              </span>{" "}
              with Healix.
            </h1>

            <p className="mt-5 text-base leading-8 text-violet-100/70">
              Sign in to access your personal wellness assistant, health
              assessment flow, saved progress, and AI-powered health condition
              insights in one clean dashboard.
            </p>

            <div className="mt-8 grid max-w-lg grid-cols-2 gap-4">
              <div className="rounded-3xl border border-violet-400/15 bg-white/[0.04] p-5 shadow-xl shadow-black/20 backdrop-blur-xl">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-400/10 text-lime-200">
                  <ShieldCheck size={22} />
                </div>

                <p className="text-sm font-black text-white">Secure Access</p>

                <p className="mt-2 text-xs leading-5 text-violet-100/60">
                  Login safely and continue your personal wellness experience.
                </p>
              </div>

              <div className="rounded-3xl border border-violet-400/15 bg-white/[0.04] p-5 shadow-xl shadow-black/20 backdrop-blur-xl">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200">
                  <Brain size={22} />
                </div>

                <p className="text-sm font-black text-white">
                  Smart Prediction
                </p>

                <p className="mt-2 text-xs leading-5 text-violet-100/60">
                  Get lifestyle-based health insights with simple explanations.
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-[2rem] border border-violet-400/15 bg-[#130b24]/70 p-5 shadow-2xl shadow-black/20 backdrop-blur-xl">
              <p className="mb-4 text-sm font-black text-white">
                Why sign in?
              </p>

              <div className="space-y-3">
                {[
                  "Continue your health check from where you left off.",
                  "Access your personalized wellness assistant.",
                  "View supportive explanations after every prediction.",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-200" />
                    <p className="text-sm leading-6 text-violet-100/65">
                      {item}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md lg:max-w-lg">
          <div className="mb-7 flex items-center justify-center lg:hidden">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20">
                <HeartPulse size={25} />
              </div>

              <div>
                <p className="text-xl font-black tracking-tight">Healix</p>
                <p className="text-xs font-medium italic text-violet-100/60">
                  AI student wellness assistant
                </p>
              </div>
            </Link>
          </div>

          <div className="overflow-hidden rounded-[2.2rem] border border-violet-400/15 bg-[#130b24]/90 shadow-2xl shadow-black/50 backdrop-blur-xl">
            <div className="border-b border-violet-400/15 bg-[#190d31]/92 px-6 py-6 sm:px-8">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-3xl bg-violet-400/10 text-lime-200 ring-1 ring-lime-300/20">
                <HeartPulse size={28} />
              </div>

              <h2 className="text-3xl font-black tracking-tight text-white">
                Login to Healix
              </h2>

              <p className="mt-2 text-sm leading-6 text-violet-100/65">
                Enter your email and password to open your personal health
                assistant dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
              {error && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-300/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-bold text-violet-50">
                  Email Address
                </label>

                <div className="flex items-center gap-3 rounded-2xl border border-violet-400/15 bg-black/20 px-4 py-3 transition focus-within:border-lime-300/60">
                  <Mail size={19} className="shrink-0 text-lime-200" />

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    required
                    disabled={loading}
                    className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-violet-100/35 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-violet-50">
                  Password
                </label>

                <div className="flex items-center gap-3 rounded-2xl border border-violet-400/15 bg-black/20 px-4 py-3 transition focus-within:border-lime-300/60">
                  <Lock size={19} className="shrink-0 text-lime-200" />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    disabled={loading}
                    className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-violet-100/35 disabled:cursor-not-allowed disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    disabled={loading}
                    className="shrink-0 text-violet-100/50 transition hover:text-lime-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 text-sm">
                <label className="flex items-center gap-2 text-violet-100/65">
                  <input
                    type="checkbox"
                    disabled={loading}
                    className="h-4 w-4 rounded border-violet-400/30 bg-black/30 accent-lime-300 disabled:cursor-not-allowed"
                  />
                  Remember me
                </label>

                <Link
                  href="#"
                  className="font-bold text-lime-200 transition hover:text-orange-200"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-lime-300 to-orange-300 px-5 py-3.5 text-sm font-black text-[#120824] shadow-xl shadow-lime-300/10 transition hover:-translate-y-0.5 hover:from-lime-200 hover:to-orange-200 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
              >
                {loading ? (
                  <>
                    Logging in
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </>
                ) : (
                  <>
                    Login
                    <ArrowRight
                      size={18}
                      className="transition group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>

              <p className="text-center text-sm text-violet-100/65">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-black text-lime-200 transition hover:text-orange-200"
                >
                  Create account
                </Link>
              </p>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}