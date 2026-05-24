"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  Brain,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Zap,
} from "lucide-react";

const rotatingWords = [
  "wellness",
  "health habits",
  "student lifestyle",
  "daily routine",
  "health condition",
];

const marqueeItems = [
  "Conversational Healix support",
  "Student wellness support",
  "Lifestyle-based insight",
  "AI health companion",
  "Sleep and stress check",
  "Hydration awareness",
  "Friendly guidance",
  "Smart wellness conversation",
];

const features = [
  {
    icon: MessageCircle,
    title: "Natural Healix flow",
    description:
      "Healix speaks like a helpful assistant, so users feel guided through a conversation instead of filling out a form.",
  },
  {
    icon: Brain,
    title: "Context-aware prediction",
    description:
      "The assistant uses wellness, lifestyle, sleep, stress, activity, and habit responses to create a meaningful health prediction.",
  },
  {
    icon: ShieldCheck,
    title: "Supportive explanation",
    description:
      "Healix explains the result in simple language so users understand what their answers may suggest.",
  },
];

const stats = [
  {
    value: "Talk",
    label: "before testing",
  },
  {
    value: "Guide",
    label: "step by step",
  },
  {
    value: "Explain",
    label: "results clearly",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [activeWordIndex, setActiveWordIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveWordIndex((previous) => (previous + 1) % rotatingWords.length);
    }, 1800);

    return () => clearInterval(interval);
  }, []);

  function handleHealixNavigation() {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("healix_token")
        : null;

    if (token) {
      router.push("/chatbot");
    } else {
      router.push("/login");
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

      <section className="relative z-10 mx-auto grid min-h-screen max-w-[82rem] grid-cols-1 items-center gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-7">
        <div>
          <div className="mb-5 inline-flex items-center gap-3 rounded-full border border-violet-300/15 bg-[#130b24]/80 px-4 py-2 text-xs font-black text-violet-50 shadow-lg shadow-black/20 backdrop-blur-xl">
            <span className="h-2 w-2 rounded-full bg-lime-300 shadow-[0_0_18px_rgba(190,242,100,0.65)]" />
            AI student wellness assistant
          </div>

          <h1 className="max-w-5xl text-4xl font-black leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
            A smarter way to understand your{" "}
            <span className="relative inline-flex min-w-[230px] items-center overflow-hidden align-bottom sm:min-w-[320px]">
              <span
                key={activeWordIndex}
                className="animate-[wordSlide_1.8s_ease-in-out] bg-gradient-to-r from-lime-200 via-orange-200 to-fuchsia-200 bg-clip-text text-transparent"
              >
                {rotatingWords[activeWordIndex]}
              </span>
            </span>
            .
          </h1>

          <p className="mt-5 max-w-2xl text-[15px] leading-7 text-violet-100/72 sm:text-base">
            <span className="font-semibold italic text-violet-50">
              Healix talks with users like a real wellness companion.
            </span>{" "}
            It welcomes them, answers simple questions, understands when they
            are ready, and then gently guides the health check through a
            conversational flow with clear AI-powered feedback.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleHealixNavigation}
              className="group inline-flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-lime-300 to-orange-300 px-6 py-3.5 text-sm font-black text-[#120824] shadow-2xl shadow-lime-300/10 transition hover:-translate-y-1 hover:from-lime-200 hover:to-orange-200"
            >
              Start Healix
              <ArrowRight
                size={18}
                className="transition group-hover:translate-x-1"
              />
            </button>

            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center gap-3 rounded-2xl border border-violet-300/20 bg-white/[0.045] px-6 py-3.5 text-sm font-bold text-violet-50 shadow-xl shadow-black/20 backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/[0.075]"
            >
              See How It Works
            </a>
          </div>

          <div className="mt-9 grid max-w-xl grid-cols-3 gap-3">
            {stats.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-violet-400/15 bg-white/[0.045] p-3.5 shadow-xl shadow-black/20 backdrop-blur-xl"
              >
                <p className="text-lg font-black text-lime-200">
                  {item.value}
                </p>

                <p className="mt-1 text-[11px] font-medium italic leading-5 text-violet-100/60">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-5 rounded-[3rem] bg-gradient-to-br from-violet-500/18 via-fuchsia-500/8 to-lime-300/8 blur-2xl" />

          <div className="relative overflow-hidden rounded-[2.2rem] border border-violet-300/18 bg-[#130b24]/88 shadow-2xl shadow-black/50 backdrop-blur-xl">
            <div className="border-b border-violet-400/15 bg-[#190d31]/92 px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-400/10 text-lime-200 ring-1 ring-lime-300/20">
                    <Bot size={22} />
                  </div>

                  <div>
                    <p className="text-sm font-black text-white">
                      Healix Assistant
                    </p>
                    <p className="text-[11px] italic text-violet-100/60">
                      Online · ready to talk
                    </p>
                  </div>
                </div>

                <div className="rounded-full bg-lime-300/10 px-3 py-1 text-[11px] font-black text-lime-200 ring-1 ring-lime-300/20">
                  Live
                </div>
              </div>
            </div>

            <div className="space-y-4 bg-[#0b0616]/70 p-5 sm:p-6">
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-violet-950 text-lime-200">
                  <Bot size={17} />
                </div>

                <div className="max-w-[82%] rounded-[1.35rem] rounded-tl-md border border-violet-400/20 bg-[#22133f] px-4 py-3 text-[13px] leading-6 text-violet-50 shadow-xl">
                  Hey, I am Healix. Tell me how you are feeling today, or ask
                  me what I can help with.
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <div className="max-w-[82%] rounded-[1.35rem] rounded-tr-md border border-lime-300/20 bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-[13px] leading-6 text-white shadow-xl">
                  I feel tired lately and want to check my health.
                </div>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20">
                  <UserRound size={17} />
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-violet-950 text-lime-200">
                  <Bot size={17} />
                </div>

                <div className="max-w-[82%] rounded-[1.35rem] rounded-tl-md border border-violet-400/20 bg-[#22133f] px-4 py-3 text-[13px] leading-6 text-violet-50 shadow-xl">
                  I can help with that. I will ask a few simple wellness
                  questions and then explain what your answers may suggest.
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-violet-400/15 bg-black/20 p-4">
                <div className="mb-3 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-violet-100/70">
                    Healix progress
                  </span>
                  <span className="font-black text-lime-200">68%</span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-lime-300 to-orange-300" />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-violet-400/15 bg-[#130b24] p-3">
                    <p className="text-[11px] text-violet-100/50">
                      Healix context
                    </p>
                    <p className="mt-1 text-[13px] font-black text-white">
                      Tired lately
                    </p>
                  </div>

                  <div className="rounded-2xl border border-lime-300/20 bg-lime-300/10 p-3">
                    <p className="text-[11px] text-lime-100/70">
                      Healix mode
                    </p>
                    <p className="mt-1 text-[13px] font-black text-lime-200">
                      Guiding
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-7 -left-3 hidden rounded-3xl border border-violet-300/15 bg-[#130b24]/90 p-3.5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:block">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-400/10 text-orange-200">
                <Activity size={20} />
              </div>

              <div>
                <p className="text-[13px] font-black text-white">
                  Health insight
                </p>
                <p className="text-[11px] italic text-violet-100/60">
                  Based on Healix
                </p>
              </div>
            </div>
          </div>

          <div className="absolute -right-3 -top-7 hidden rounded-3xl border border-violet-300/15 bg-[#130b24]/90 p-3.5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:block">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200">
                <Zap size={20} />
              </div>

              <div>
                <p className="text-[13px] font-black text-white">
                  Natural flow
                </p>
                <p className="text-[11px] italic text-violet-100/60">
                  Healix first, check next
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 border-y border-violet-400/15 bg-white/[0.025] py-5 backdrop-blur-xl">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#090513] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#090513] to-transparent" />

        <div className="flex overflow-hidden">
          <div className="flex min-w-full shrink-0 animate-[marquee_24s_linear_infinite] items-center gap-4 pr-4">
            {[...marqueeItems, ...marqueeItems].map((item, index) => (
              <div
                key={`${item}-first-${index}`}
                className="inline-flex items-center gap-3 rounded-full border border-violet-300/15 bg-[#130b24]/80 px-5 py-3 text-sm font-bold text-violet-50 shadow-lg shadow-black/20"
              >
                <span className="h-2 w-2 rounded-full bg-lime-300 shadow-[0_0_18px_rgba(190,242,100,0.65)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="flex min-w-full shrink-0 animate-[marquee_24s_linear_infinite] items-center gap-4 pr-4">
            {[...marqueeItems, ...marqueeItems].map((item, index) => (
              <div
                key={`${item}-second-${index}`}
                className="inline-flex items-center gap-3 rounded-full border border-violet-300/15 bg-[#130b24]/80 px-5 py-3 text-sm font-bold text-violet-50 shadow-lg shadow-black/20"
              >
                <span className="h-2 w-2 rounded-full bg-lime-300 shadow-[0_0_18px_rgba(190,242,100,0.65)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="relative z-10 mx-auto max-w-[82rem] px-4 pb-8 pt-12 sm:px-6 lg:px-7"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              number: "01",
              title: "Start with Healix",
              description:
                "Healix welcomes users, explains what it can do, and lets them talk before the health check begins.",
            },
            {
              number: "02",
              title: "Guide the wellness check",
              description:
                "Instead of feeling like a static form, Healix moves users through the health questions in a smooth flow.",
            },
            {
              number: "03",
              title: "Explain the result",
              description:
                "After the prediction, Healix gives a friendly explanation so users understand the result more clearly.",
            },
          ].map((step) => (
            <div
              key={step.number}
              className="rounded-[2rem] border border-violet-400/15 bg-white/[0.035] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/[0.05]"
            >
              <p className="text-xs font-black italic text-lime-200">
                {step.number}
              </p>

              <h3 className="mt-4 text-lg font-black text-white">
                {step.title}
              </h3>

              <p className="mt-3 text-[13px] leading-6 text-violet-100/65">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="features"
        className="relative z-10 mx-auto max-w-[82rem] px-4 pb-20 pt-8 sm:px-6 lg:px-7"
      >
        <div className="rounded-[2.2rem] border border-violet-400/15 bg-white/[0.035] p-5 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-7">
          <div className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-400/10 text-lime-200">
                <Stethoscope size={23} />
              </div>

              <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
                Designed like a real assistant
              </h2>

              <p className="mt-3 max-w-2xl text-[13px] leading-6 text-violet-100/68 sm:text-sm">
                <span className="italic text-violet-50">
                  Healix makes the health check feel more human.
                </span>{" "}
                It talks, guides, listens, and explains instead of only showing
                questions on a page.
              </p>
            </div>

            <button
              type="button"
              onClick={handleHealixNavigation}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-lime-300 px-5 py-3 text-[13px] font-black text-[#120824] transition hover:-translate-y-0.5 hover:bg-orange-300"
            >
              Go to Healix
              <ArrowRight size={17} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-3xl border border-violet-400/15 bg-[#130b24]/70 p-5 shadow-xl shadow-black/20 transition hover:-translate-y-1 hover:border-lime-300/25"
              >
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20 transition group-hover:scale-105">
                  <Icon size={21} />
                </div>

                <h3 className="text-base font-black text-white">{title}</h3>

                <p className="mt-3 text-[13px] leading-6 text-violet-100/65">
                  {description}
                </p>

                <div className="mt-5 flex items-center gap-2 text-[11px] font-bold italic text-lime-200">
                  <CheckCircle2 size={14} />
                  Included in Healix
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <style jsx>{`
        @keyframes wordSlide {
          0% {
            opacity: 0;
            transform: translateY(18px);
            filter: blur(8px);
          }
          22% {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
          78% {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
          100% {
            opacity: 0;
            transform: translateY(-18px);
            filter: blur(8px);
          }
        }

        @keyframes marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-100%);
          }
        }
      `}</style>
    </main>
  );
}