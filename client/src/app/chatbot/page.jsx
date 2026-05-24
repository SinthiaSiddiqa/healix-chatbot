"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Bot,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Edit3,
  HeartPulse,
  Loader2,
  LogIn,
  Menu,
  MessageCircle,
  MoreVertical,
  Plus,
  RefreshCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const BOT_TYPING_ID = "bot-typing-message";
const START_COMMAND = "/start-health-test";

const HEALTH_CONDITION_LABELS = {
  0: "Very Poor",
  1: "Poor",
  2: "Average",
  3: "Good",
  4: "Very Good",
  "0": "Very Poor",
  "1": "Poor",
  "2": "Average",
  "3": "Good",
  "4": "Very Good",
  "very poor": "Very Poor",
  poor: "Poor",
  average: "Average",
  good: "Good",
  "very good": "Very Good",
};

const TARGET_LABEL_ORDER = ["Very Poor", "Poor", "Average", "Good", "Very Good"];

function isNumericPredictionValue(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    !Number.isNaN(Number(value))
  );
}

function toTitleHealthLabel(value) {
  if (value === null || value === undefined || value === "") return "Unknown";

  const clean = String(value).trim();
  const lower = clean.toLowerCase();

  return HEALTH_CONDITION_LABELS[clean] || HEALTH_CONDITION_LABELS[lower] || clean;
}

function resolveHealthConditionLabel(resultOrValue) {
  if (resultOrValue && typeof resultOrValue === "object") {
    const predictionClass = resultOrValue.prediction_class;
    const predictionLabel = resultOrValue.prediction_label;
    const prediction = resultOrValue.prediction;

    if (HEALTH_CONDITION_LABELS[String(predictionLabel)]) {
      return HEALTH_CONDITION_LABELS[String(predictionLabel)];
    }

    if (
      predictionLabel &&
      !isNumericPredictionValue(predictionLabel) &&
      String(predictionLabel).trim().toLowerCase() !== "unknown"
    ) {
      return toTitleHealthLabel(predictionLabel);
    }

    if (HEALTH_CONDITION_LABELS[String(predictionClass)]) {
      return HEALTH_CONDITION_LABELS[String(predictionClass)];
    }

    if (HEALTH_CONDITION_LABELS[String(prediction)]) {
      return HEALTH_CONDITION_LABELS[String(prediction)];
    }

    return "Unknown";
  }

  if (HEALTH_CONDITION_LABELS[String(resultOrValue)]) {
    return HEALTH_CONDITION_LABELS[String(resultOrValue)];
  }

  if (!isNumericPredictionValue(resultOrValue)) {
    return resultOrValue ? toTitleHealthLabel(resultOrValue) : "Unknown";
  }

  return HEALTH_CONDITION_LABELS[String(resultOrValue)] || "Unknown";
}

function sanitizeExplanationText(explanation = "", predictionLabel = "Unknown") {
  if (!explanation) return "";

  let clean = String(explanation).trim();

  clean = clean.replace(
    /I predicted your health condition as\s+["']?(\d+)["']?\./i,
    `I predicted your health condition as ${predictionLabel}.`
  );

  clean = clean.replace(
    /I predicted your health condition as\s+["']?(Very Poor|Poor|Average|Good|Very Good)["']?\./i,
    `I predicted your health condition as ${predictionLabel}.`
  );

  clean = clean.replace(
    /predicted your health condition as\s+["']?0["']?/gi,
    "predicted your health condition as Very Poor"
  );

  clean = clean.replace(
    /predicted your health condition as\s+["']?1["']?/gi,
    "predicted your health condition as Poor"
  );

  clean = clean.replace(
    /predicted your health condition as\s+["']?2["']?/gi,
    "predicted your health condition as Average"
  );

  clean = clean.replace(
    /predicted your health condition as\s+["']?3["']?/gi,
    "predicted your health condition as Good"
  );

  clean = clean.replace(
    /predicted your health condition as\s+["']?4["']?/gi,
    "predicted your health condition as Very Good"
  );

  return clean;
}

function normalizePredictionResult(prediction = {}) {
  const predictionLabel = resolveHealthConditionLabel(prediction);

  const normalizedProbabilities = {};

  if (prediction?.probabilities && typeof prediction.probabilities === "object") {
    Object.entries(prediction.probabilities).forEach(([key, value]) => {
      const readableKey = resolveHealthConditionLabel(key);
      normalizedProbabilities[readableKey] = Number(value) || 0;
    });
  }

  return {
    ...prediction,
    prediction_label: predictionLabel,
    explanation:
      typeof prediction?.explanation === "string"
        ? sanitizeExplanationText(prediction.explanation, predictionLabel)
        : prediction?.explanation,
    probabilities:
      Object.keys(normalizedProbabilities).length > 0
        ? normalizedProbabilities
        : prediction?.probabilities,
    explainability: prediction?.explainability || null,
  };
}

const QUESTION_OPTION_BANK = [
  {
    match: ["age group"],
    options: [
      { label: "18–20", value: "18-20" },
      { label: "21–23", value: "21-23" },
      { label: "24–26", value: "24-26" },
      { label: "Above 26", value: "Above 26" },
    ],
  },
  {
    match: ["gender"],
    options: [
      { label: "Male", value: "Male" },
      { label: "Female", value: "Female" },
      { label: "Other", value: "Other" },
    ],
  },
  {
    match: ["current level of study", "level of study"],
    options: [
      { label: "1st Year", value: "1st Year" },
      { label: "2nd Year", value: "2nd Year" },
      { label: "3rd Year", value: "3rd Year" },
      { label: "4th Year", value: "4th Year" },
      { label: "Postgraduate", value: "Postgraduate" },
    ],
  },
  {
    match: ["main meals"],
    options: [
      { label: "1 meal", value: "1 meal" },
      { label: "2 meals", value: "2 meals" },
      { label: "3 meals", value: "3 meals" },
      { label: "More than 3 meals", value: "More than 3 meals" },
    ],
  },
  {
    match: ["skip breakfast"],
    options: [
      { label: "Never", value: "Never" },
      { label: "Rarely (1–2 times a week)", value: "Rarely (1-2 times a week)" },
      {
        label: "Sometimes (3–4 times a week)",
        value: "Sometimes (3-4 times a week)",
      },
      { label: "Often (5–6 times a week)", value: "Often (5-6 times a week)" },
      { label: "Always", value: "Always" },
    ],
  },
  {
    match: ["fast food"],
    options: [
      { label: "Daily", value: "Daily" },
      { label: "3–4 times a week", value: "3-4 times a week" },
      { label: "1–2 times a week", value: "1-2 times a week" },
      { label: "Rarely/Never", value: "Rarely/Never" },
    ],
  },
  {
    match: ["sugary drinks"],
    options: [
      { label: "Daily", value: "Daily" },
      { label: "3–4 times a week", value: "3-4 times a week" },
      { label: "1–2 times a week", value: "1-2 times a week" },
      { label: "Rarely/Never", value: "Rarely/Never" },
    ],
  },
  {
    match: ["balanced diet"],
    options: [
      { label: "Yes, regularly", value: "Yes, regularly" },
      { label: "Sometimes", value: "Sometimes" },
      { label: "Rarely", value: "Rarely" },
      { label: "Never", value: "Never" },
    ],
  },
  {
    match: ["skip meals due to academic pressure", "academic pressure"],
    options: [
      { label: "Yes, frequently", value: "Yes, frequently" },
      { label: "Sometimes", value: "Sometimes" },
      { label: "Rarely", value: "Rarely" },
      { label: "Never", value: "Never" },
    ],
  },
  {
    match: ["eat late at night", "late at night"],
    options: [
      { label: "Never", value: "Never" },
      { label: "Rarely", value: "Rarely" },
      { label: "Sometimes", value: "Sometimes" },
      { label: "Often", value: "Often" },
      { label: "Always", value: "Always" },
    ],
  },
  {
    match: ["glasses of water", "water per day", "drink per day"],
    options: [
      { label: "Less than 3 glasses", value: "Less than 3 glasses" },
      { label: "3–5 glasses", value: "3-5 glasses" },
      { label: "6–8 glasses", value: "6-8 glasses" },
      { label: "More than 8 glasses", value: "More than 8 glasses" },
    ],
  },
  {
    match: ["physical activity", "exercise"],
    options: [
      { label: "Daily", value: "Daily" },
      { label: "A few times a week", value: "A few times a week" },
      { label: "Once a week", value: "Once a week" },
      { label: "Rarely", value: "Rarely" },
      { label: "Never", value: "Never" },
    ],
  },
  {
    match: ["hours of sleep", "sleep do you get", "sleep"],
    options: [
      { label: "Less than 5 hours", value: "Less than 5 hours" },
      { label: "5–6 hours", value: "5-6 hours" },
      { label: "7–8 hours", value: "7-8 hours" },
      { label: "More than 8 hours", value: "More than 8 hours" },
    ],
  },
  {
    match: ["stressed", "anxious", "stress"],
    options: [
      { label: "Never", value: "Never" },
      { label: "Rarely", value: "Rarely" },
      { label: "Sometimes", value: "Sometimes" },
      { label: "Often", value: "Often" },
      { label: "Always", value: "Always" },
    ],
  },
];

function normalizeDash(value = "") {
  return String(value).replace(/[–—−]/g, "-");
}

function normalizeQuestionText(value = "") {
  return normalizeDash(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatOptionText(option) {
  return String(option)
    .trim()
    .replace(/[–—−]/g, "-")
    .replace(/\s*-\s*/g, "–")
    .replace(/\s+/g, " ");
}

function normalizeOptionKey(option) {
  return normalizeDash(option)
    .trim()
    .toLowerCase()
    .replace(/\s*-\s*/g, "-")
    .replace(/\s+/g, " ")
    .replace(/\bglasses\b/g, "")
    .replace(/\bhours\b/g, "")
    .replace(/\s*\(every day\)\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeOptionObject(option) {
  if (typeof option === "object" && option !== null) {
    return {
      label: formatOptionText(option.label),
      value: option.value,
    };
  }

  const label = formatOptionText(option);
  return { label, value: label };
}

function removeDuplicateOptionObjects(options = []) {
  const seen = new Set();

  return options
    .map(normalizeOptionObject)
    .filter((option) => option.label)
    .filter((option) => {
      const key = normalizeOptionKey(option.label);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function getHardcodedQuestionOptions(question = "") {
  const normalizedQuestion = normalizeQuestionText(question);

  const found = QUESTION_OPTION_BANK.find((item) =>
    item.match.some((keyword) =>
      normalizedQuestion.includes(normalizeQuestionText(keyword))
    )
  );

  return found ? removeDuplicateOptionObjects(found.options) : [];
}

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getAuthToken() {
  if (typeof window === "undefined") return "";

  return (
    window.localStorage.getItem("token") ||
    window.localStorage.getItem("authToken") ||
    ""
  );
}

function getStoredUser() {
  if (typeof window === "undefined") return null;

  try {
    const raw =
      window.localStorage.getItem("user") ||
      window.localStorage.getItem("authUser");

    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function appApiFetch(path, options = {}) {
  const token = getAuthToken();

  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.error || data?.message || "Request failed.");
  }

  return data;
}

function normalizeChat(chat) {
  if (!chat) return null;

  return {
    ...chat,
    id: chat.id || chat._id,
    title: chat.title || "New Healix chat",
    customTitle: chat.customTitle || "",
    status: chat.status || "intro",
    messages: Array.isArray(chat.messages) ? chat.messages : [],
    answers: chat.answers || {},
    currentIndex: Number(chat.currentIndex) || 0,
    result: chat.result ? normalizePredictionResult(chat.result) : null,
    resultAnchorIndex:
      typeof chat.resultAnchorIndex === "number" ? chat.resultAnchorIndex : null,
    chatMode: chat.chatMode || (chat.result ? "complete" : "intro"),
    showExplainability: Boolean(chat.showExplainability),
    createdAt: chat.createdAt || new Date().toISOString(),
    updatedAt: chat.updatedAt || new Date().toISOString(),
  };
}

function getHealthTone(label = "") {
  const normalized = label.toLowerCase();

  if (normalized === "very good") {
    return {
      badge: "Excellent",
      title: "Your predicted health condition looks very good.",
      color: "text-lime-100",
      bg: "bg-lime-300/10",
      border: "border-lime-300/35",
      glow: "shadow-lime-300/20",
      gradient: "from-lime-300/20 via-emerald-300/10 to-violet-400/10",
    };
  }

  if (normalized === "good") {
    return {
      badge: "Positive",
      title: "Your predicted health condition looks good.",
      color: "text-emerald-100",
      bg: "bg-emerald-300/10",
      border: "border-emerald-300/35",
      glow: "shadow-emerald-300/20",
      gradient: "from-emerald-300/20 via-lime-300/10 to-violet-400/10",
    };
  }

  if (normalized === "average") {
    return {
      badge: "Moderate",
      title: "Your predicted health condition is average.",
      color: "text-orange-100",
      bg: "bg-orange-300/10",
      border: "border-orange-300/35",
      glow: "shadow-orange-300/20",
      gradient: "from-orange-300/20 via-yellow-300/10 to-violet-400/10",
    };
  }

  if (normalized === "poor") {
    return {
      badge: "Needs Attention",
      title: "Your predicted health condition may need attention.",
      color: "text-rose-100",
      bg: "bg-rose-300/10",
      border: "border-rose-300/35",
      glow: "shadow-rose-300/20",
      gradient: "from-rose-300/20 via-pink-300/10 to-violet-400/10",
    };
  }

  return {
    badge: "High Attention",
    title: "Your predicted health condition needs stronger attention.",
    color: "text-red-100",
    bg: "bg-red-300/10",
    border: "border-red-300/35",
    glow: "shadow-red-300/20",
    gradient: "from-red-300/20 via-rose-300/10 to-violet-400/10",
  };
}

function buildFallbackExplanation(predictionLabel, answers = {}) {
  const totalAnswers = Object.keys(answers).length;

  return (
    `I predicted your health condition as ${predictionLabel}. ` +
    `I made this prediction after reviewing your ${totalAnswers} submitted answers. ` +
    "Your answers helped me understand your lifestyle and health pattern, including sleep, stress, diet, hydration, and physical activity. " +
    "This result is an AI-based prediction, so it should be used as guidance only, not as a medical diagnosis."
  );
}

function getExplanationText(result, answers) {
  const predictionLabel = resolveHealthConditionLabel(result);

  if (typeof result?.explanation === "string") {
    return sanitizeExplanationText(result.explanation, predictionLabel);
  }

  if (result?.explanation?.summary) {
    return sanitizeExplanationText(result.explanation.summary, predictionLabel);
  }

  return buildFallbackExplanation(predictionLabel, answers);
}

function wantsExplainability(text = "") {
  const clean = text.toLowerCase();
  return (
    clean.includes("lime") ||
    clean.includes("shap") ||
    clean.includes("explainability") ||
    clean.includes("feature impact") ||
    clean.includes("why this result") ||
    clean.includes("why result") ||
    clean.includes("model reason")
  );
}

function wantsHideExplainability(text = "") {
  const clean = text.toLowerCase();
  return (
    clean.includes("hide lime") ||
    clean.includes("hide shap") ||
    clean.includes("close lime") ||
    clean.includes("close shap") ||
    clean.includes("hide explanation panel")
  );
}

function wantsHealthPlan(text = "") {
  const clean = text.toLowerCase();
  return (
    clean.includes("improve") ||
    clean.includes("maintain") ||
    clean.includes("health plan") ||
    clean.includes("what should i do") ||
    clean.includes("suggestion") ||
    clean.includes("advice")
  );
}

function wantsProbability(text = "") {
  const clean = text.toLowerCase();
  return (
    clean.includes("probability") ||
    clean.includes("confidence") ||
    clean.includes("chance") ||
    clean.includes("percentage")
  );
}

function buildHealthPlanReply(result) {
  const plan = result?.explainability?.health_plan;

  if (!plan) {
    return "I do not have a separate health plan from the backend yet, but you can improve your condition by focusing on sleep, stress, water intake, diet, and physical activity.";
  }

  const items = Array.isArray(plan.items) ? plan.items.slice(0, 4) : [];

  if (!items.length) {
    return plan.summary || "Your health plan is available, but it does not include detailed items yet.";
  }

  const itemText = items
    .map((item, index) => {
      return `${index + 1}. ${item.factor || "Health factor"}: ${
        item.action || item.why || "Keep this habit stable."
      }`;
    })
    .join("\n");

  return `${plan.summary || plan.title || "Here is your health plan:"}\n\n${itemText}`;
}

function buildProbabilityReply(result) {
  const probabilities = result?.probabilities;
  const predictedLabel = resolveHealthConditionLabel(result);

  if (!probabilities || typeof probabilities !== "object") {
    return `Your predicted condition is ${predictedLabel}. The backend did not return probability values for this prediction.`;
  }

  const lines = TARGET_LABEL_ORDER.map((label) => {
    const percent = Math.round(Number(probabilities[label] || 0) * 100);
    return `${label}: ${percent}%`;
  }).join("\n");

  return `Your predicted condition is ${predictedLabel}. Here is the probability breakdown:\n\n${lines}`;
}

function buildAfterResultReply(userText, result) {
  const predictedLabel = resolveHealthConditionLabel(result);
  const clean = userText.toLowerCase();

  if (wantsHideExplainability(clean)) {
    return "Sure, I closed the SHAP/LIME explanation panel.";
  }

  if (wantsExplainability(clean)) {
    return "Sure, I opened the SHAP/LIME explanation panel below your result so you can see which features influenced the prediction.";
  }

  if (wantsProbability(clean)) {
    return buildProbabilityReply(result);
  }

  if (wantsHealthPlan(clean)) {
    return buildHealthPlanReply(result);
  }

  if (clean.includes("result") || clean.includes("condition") || clean.includes("health")) {
    return `Your predicted health condition is ${predictedLabel}. You can ask me for an improvement plan, probability, or SHAP/LIME explanation in this same chat.`;
  }

  return `I can continue helping with this result. Your predicted condition is ${predictedLabel}. Ask me things like “what should I improve?”, “show probability”, or “show SHAP and LIME result.”`;
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5">
      <span className="h-2 w-2 animate-bounce rounded-full bg-lime-300 [animation-delay:-0.3s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-lime-300 [animation-delay:-0.15s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-lime-300" />
    </div>
  );
}

function TypewriterText({ text = "", speed = 10 }) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    setDisplayedText("");

    if (!text) return;

    let index = 0;

    const interval = setInterval(() => {
      index += 1;
      setDisplayedText(text.slice(0, index));

      if (index >= text.length) {
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <span>
      {displayedText}
      {displayedText.length < text.length && (
        <span className="ml-1 inline-block h-4 w-1 animate-pulse rounded-full bg-lime-300 align-middle" />
      )}
    </span>
  );
}

function ChatBubble({ type = "bot", text = "", isTyping = false }) {
  const isBot = type === "bot";

  return (
    <div className={`flex w-full gap-3 ${isBot ? "justify-start" : "justify-end"}`}>
      {isBot && (
        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-950 text-lime-200 shadow-lg shadow-black/30">
          <Bot size={17} />
        </div>
      )}

      <div
        className={`max-w-[86%] whitespace-pre-line break-words rounded-3xl px-5 py-3.5 text-sm leading-relaxed shadow-xl sm:max-w-[74%] ${
          isBot
            ? "rounded-tl-md border border-violet-400/20 bg-[#22133f] text-violet-50"
            : "rounded-tr-md border border-lime-300/20 bg-gradient-to-r from-violet-600 to-fuchsia-600 font-medium text-white"
        }`}
      >
        {isTyping ? <TypingDots /> : isBot ? <TypewriterText text={text} /> : text}
      </div>

      {!isBot && (
        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-lime-300/20 bg-lime-300/10 text-lime-200 shadow-lg shadow-black/30">
          <UserRound size={17} />
        </div>
      )}
    </div>
  );
}

function ProgressBar({ progress }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-violet-100/70">
          Assessment progress
        </span>
        <span className="font-black text-lime-200">{progress}%</span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-lime-300 to-orange-300 transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function ProbabilityBars({ probabilities = {}, activeLabel = "" }) {
  if (!probabilities || typeof probabilities !== "object") return null;

  const entries = TARGET_LABEL_ORDER.map((label) => [
    label,
    Number(probabilities?.[label] || 0),
  ]);

  return (
    <div className="mt-6 rounded-[2rem] border border-violet-400/15 bg-black/20 p-5 md:p-6">
      <div className="mb-5">
        <h4 className="flex items-center gap-2 text-lg font-black text-white">
          <BarChart3 size={20} className="text-lime-200" />
          Class Probability
        </h4>
        <p className="mt-1 text-xs leading-5 text-violet-100/50">
          Confidence distribution for each readable health condition class.
        </p>
      </div>

      <div className="space-y-4">
        {entries.map(([label, value]) => {
          const percent = Math.round(value * 100);
          const isActive = label === activeLabel;

          return (
            <div key={label}>
              <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                <span
                  className={`font-black ${
                    isActive ? "text-lime-200" : "text-violet-100/70"
                  }`}
                >
                  {label}
                </span>
                <span
                  className={`font-black ${
                    isActive ? "text-lime-200" : "text-violet-100/50"
                  }`}
                >
                  {percent}%
                </span>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    isActive
                      ? "bg-gradient-to-r from-lime-300 to-orange-300"
                      : "bg-violet-300/30"
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HealthPlanPanel({ healthPlan }) {
  if (!healthPlan) return null;

  const isMaintain = healthPlan.type === "maintain";

  return (
    <div className="mt-6 rounded-[2rem] border border-violet-400/15 bg-black/20 p-5 md:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h4 className="flex items-center gap-2 text-lg font-black text-white">
            <HeartPulse size={20} className="text-lime-200" />
            {healthPlan.title ||
              (isMaintain ? "What you should maintain" : "What you should improve")}
          </h4>

          <p className="mt-2 text-sm leading-6 text-violet-100/65">
            {healthPlan.summary ||
              "These suggestions are based on your prediction and model explanation factors."}
          </p>
        </div>

        <span
          className={`w-fit rounded-full px-3 py-1 text-xs font-black ${
            isMaintain
              ? "bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20"
              : "bg-orange-300/10 text-orange-200 ring-1 ring-orange-300/20"
          }`}
        >
          {isMaintain ? "Maintain Plan" : "Improvement Plan"}
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {(healthPlan.items || []).map((item, index) => (
          <div
            key={`${item.factor}-${index}`}
            className="rounded-[1.5rem] border border-violet-400/15 bg-white/[0.035] p-4"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-black text-white">
                  {item.factor || "Health factor"}
                </p>

                <p className="mt-1 text-xs leading-5 text-violet-100/50">
                  Your answer:{" "}
                  <span className="font-bold text-violet-100/80">
                    {item.user_answer || "Not available"}
                  </span>
                </p>
              </div>

              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black ${
                  item.priority === "High"
                    ? "bg-rose-300/10 text-rose-200 ring-1 ring-rose-300/20"
                    : "bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20"
                }`}
              >
                {item.priority || "Medium"}
              </span>
            </div>

            <div className="rounded-2xl border border-lime-300/10 bg-lime-300/[0.06] p-3">
              <p className="text-xs font-black text-lime-100">
                {item.status || (isMaintain ? "Maintain" : "Improve")}
              </p>
              <p className="mt-1 text-xs leading-5 text-lime-100/75">
                {item.action}
              </p>
            </div>

            <p className="mt-3 text-xs leading-5 text-violet-100/55">
              {item.why}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-5 rounded-2xl border border-orange-300/15 bg-orange-300/[0.06] p-4 text-xs leading-5 text-orange-100/70">
        {healthPlan.medical_note ||
          "This is general wellness guidance from AI, not a medical diagnosis."}
      </p>
    </div>
  );
}

function ExplainabilityPanel({ explainability, onClose }) {
  const [activeTab, setActiveTab] = useState("shap");

  if (!explainability) return null;

  const shapFactors = explainability?.shap?.factors || [];
  const limeFactors = explainability?.lime?.factors || [];
  const activeFactors = activeTab === "shap" ? shapFactors : limeFactors;

  function renderFactor(item, index) {
    const isSupport = item.direction === "supports_result";
    const impact = Math.max(0, Math.min(100, Number(item.impact_percent || 0)));

    return (
      <div
        key={`${activeTab}-${item.feature || item.factor}-${index}`}
        className="group relative overflow-hidden rounded-[1.6rem] border border-violet-400/15 bg-white/[0.035] p-4 transition hover:border-lime-300/25 hover:bg-white/[0.055]"
      >
        <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-lime-300/5 blur-2xl transition group-hover:bg-lime-300/10" />

        <div className="relative mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-black text-white">
              {item.factor || item.feature || "Health factor"}
            </p>

            <p className="mt-1 text-xs leading-5 text-violet-100/50">
              Your answer:{" "}
              <span className="font-bold text-violet-100/80">
                {String(item.answer || "Not available")}
              </span>
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black ${
              isSupport
                ? "bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20"
                : "bg-orange-300/10 text-orange-200 ring-1 ring-orange-300/20"
            }`}
          >
            {isSupport ? "Supports" : "Reduces"}
          </span>
        </div>

        <div className="relative mb-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-violet-100/50">
            <span>Impact strength</span>
            <span>{impact}%</span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isSupport
                  ? "bg-gradient-to-r from-lime-300 to-emerald-300"
                  : "bg-gradient-to-r from-orange-300 to-rose-300"
              }`}
              style={{ width: `${impact}%` }}
            />
          </div>
        </div>

        <p className="relative text-xs leading-5 text-violet-100/60">
          {item.effect_text ||
            "This factor was used by the model when creating your result."}
        </p>

        <div className="relative mt-3 rounded-2xl border border-lime-300/10 bg-lime-300/[0.06] p-3">
          <p className="text-xs font-black text-lime-100">Suggestion</p>
          <p className="mt-1 text-xs leading-5 text-lime-100/70">
            {item.advice ||
              "Try improving this habit gradually to support better wellness."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-[2rem] border border-violet-400/15 bg-black/20 p-5 md:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h4 className="flex items-center gap-2 text-lg font-black text-white">
            <Brain size={20} className="text-lime-200" />
            SHAP / LIME Result
          </h4>

          <p className="mt-2 text-sm leading-6 text-violet-100/65">
            {explainability.summary ||
              "The model reviewed your submitted answers and identified the strongest lifestyle factors behind this prediction."}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-violet-400/15 bg-white/[0.04] text-violet-100/60 transition hover:bg-white/[0.07] hover:text-white"
          title="Hide SHAP/LIME result"
        >
          <X size={18} />
        </button>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setActiveTab("shap")}
          className={`rounded-2xl border p-4 text-left transition ${
            activeTab === "shap"
              ? "border-lime-300/35 bg-lime-300/10 text-lime-100"
              : "border-violet-400/15 bg-white/[0.035] text-violet-100/70 hover:bg-white/[0.055]"
          }`}
        >
          <p className="text-sm font-black">SHAP-style impact</p>
          <p className="mt-1 text-xs leading-5 opacity-70">
            Shows which factors changed model confidence most.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("lime")}
          className={`rounded-2xl border p-4 text-left transition ${
            activeTab === "lime"
              ? "border-fuchsia-300/35 bg-fuchsia-300/10 text-fuchsia-100"
              : "border-violet-400/15 bg-white/[0.035] text-violet-100/70 hover:bg-white/[0.055]"
          }`}
        >
          <p className="text-sm font-black">LIME-style reasoning</p>
          <p className="mt-1 text-xs leading-5 opacity-70">
            Shows which answers influenced this exact prediction.
          </p>
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {activeFactors.length > 0 ? (
          activeFactors.map((item, index) => renderFactor(item, index))
        ) : (
          <p className="rounded-2xl border border-violet-400/15 bg-white/[0.035] p-4 text-sm text-violet-100/60 lg:col-span-2">
            Explainability data is not available. Make sure your backend returns{" "}
            <span className="font-black text-lime-200">
              result.explainability.{activeTab}.factors
            </span>
            .
          </p>
        )}
      </div>

      <p className="mt-5 rounded-2xl border border-orange-300/15 bg-orange-300/[0.06] p-4 text-xs leading-5 text-orange-100/70">
        {explainability.important_note ||
          "This explanation helps you understand the AI model. It is not a medical diagnosis."}
      </p>
    </div>
  );
}

function formatHistoryTime(value) {
  if (!value) return "";

  try {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function getSessionTitle(messages = [], result) {
  if (result) {
    return `Result: ${resolveHealthConditionLabel(result)}`;
  }

  const firstUserMessage = messages.find(
    (message) => message.type === "user" && message.text?.trim()
  );

  if (firstUserMessage?.text) {
    return firstUserMessage.text.slice(0, 42);
  }

  return "New Healix chat";
}

function buildWelcomeMessages() {
  return [
    {
      id: createId(),
      type: "bot",
      text:
        "Hi, I am Healix. I can chat with you and guide you through a student health condition test whenever you are ready.",
      createdAt: new Date().toISOString(),
    },
  ];
}

export default function HealthChatbotPage() {
  const [authUser, setAuthUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [schema, setSchema] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [inputSchema, setInputSchema] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [messages, setMessages] = useState([]);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [loadingSchema, setLoadingSchema] = useState(true);
  const [loadingChats, setLoadingChats] = useState(false);
  const [creatingChat, setCreatingChat] = useState(false);
  const [savingChat, setSavingChat] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [resultAnchorIndex, setResultAnchorIndex] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [chatMode, setChatMode] = useState("intro");
  const [savedChats, setSavedChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [showExplainability, setShowExplainability] = useState(false);

  const [openMenuChatId, setOpenMenuChatId] = useState("");
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameChatId, setRenameChatId] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteChatId, setDeleteChatId] = useState("");

  const chatEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const didBootRef = useRef(false);
  const timeoutsRef = useRef([]);
  const actionLockRef = useRef(false);
  const hydratedRef = useRef(false);
  const saveTimerRef = useRef(null);
  const skipNextSaveRef = useRef(false);
  const promoteActiveChatRef = useRef(false);
  const resultRef = useRef(null);
  const chatModeRef = useRef("intro");
  const predictingRef = useRef(false);
  const resultAnchorIndexRef = useRef(null);

  const currentQuestion = questions[currentIndex];
  const completedAnswers = Object.keys(answers).length;

  const progress =
    questions.length > 0
      ? Math.round((completedAnswers / questions.length) * 100)
      : 0;

  const currentOptions = useMemo(() => {
    if (!currentQuestion) return [];

    const field = inputSchema[currentQuestion];

    if (field?.type === "category") {
      return removeDuplicateOptionObjects(field.allowed_values || []);
    }

    return getHardcodedQuestionOptions(currentQuestion);
  }, [currentQuestion, inputSchema]);

  const filteredSavedChats = useMemo(() => {
    const query = historySearch.trim().toLowerCase();

    if (!query) return savedChats;

    return savedChats.filter((chat) =>
      `${chat.title || ""} ${chat.status || ""}`.toLowerCase().includes(query)
    );
  }, [savedChats, historySearch]);

  const chatToDelete = useMemo(
    () => savedChats.find((chat) => chat.id === deleteChatId),
    [savedChats, deleteChatId]
  );

  useEffect(() => {
    if (didBootRef.current) return;

    didBootRef.current = true;

    const token = getAuthToken();
    const storedUser = getStoredUser();

    setIsAuthenticated(Boolean(token));
    setAuthUser(storedUser);

    bootChatbot(Boolean(token));

    return () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      timeoutsRef.current.forEach((timeoutId) => clearTimeout(timeoutId));
      timeoutsRef.current = [];
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, result, predicting, showExplainability]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    chatModeRef.current = chatMode;
  }, [chatMode]);

  useEffect(() => {
    predictingRef.current = predicting;
  }, [predicting]);

  function switchToResultMode(prediction) {
    const normalizedPrediction = normalizePredictionResult(prediction);

    const anchorIndex =
      typeof resultAnchorIndexRef.current === "number"
        ? resultAnchorIndexRef.current
        : messages.length;

    resultRef.current = normalizedPrediction;
    chatModeRef.current = "complete";
    predictingRef.current = false;
    resultAnchorIndexRef.current = anchorIndex;

    promoteActiveChatRef.current = true;
    setResult(normalizedPrediction);
    setResultAnchorIndex(anchorIndex);
    setChatMode("complete");
    setCurrentIndex(questions.length);
    setSelectedAnswer("");
    setShowExplainability(false);
    setPredicting(false);

    return normalizedPrediction;
  }

  useEffect(() => {
    if (!hydratedRef.current || !activeChatId || !schema || !isAuthenticated) {
      return;
    }

    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    const cleanMessages = messages.filter(
      (message) => message.id !== BOT_TYPING_ID
    );

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      try {
        setSavingChat(true);

        const shouldPromote = promoteActiveChatRef.current;
        const previousChat = savedChats.find((chat) => chat.id === activeChatId);

        const snapshot = {
          title:
            previousChat?.customTitle ||
            previousChat?.title ||
            getSessionTitle(cleanMessages, result),
          customTitle: previousChat?.customTitle || "",
          status: result ? "completed" : chatMode,
          messages: cleanMessages,
          answers,
          currentIndex,
          result: result ? normalizePredictionResult(result) : null,
          resultAnchorIndex,
          chatMode,
          showExplainability,
        };

        const data = await appApiFetch(`/api/chats/${activeChatId}`, {
          method: "PATCH",
          body: JSON.stringify(snapshot),
        });

        const updatedChat = normalizeChat(data.chat);

        if (!updatedChat) return;

        setSavedChats((previous) => {
          const exists = previous.some((chat) => chat.id === updatedChat.id);

          if (!exists) {
            return [updatedChat, ...previous].slice(0, 30);
          }

          if (shouldPromote) {
            const withoutCurrent = previous.filter(
              (chat) => chat.id !== updatedChat.id
            );

            return [updatedChat, ...withoutCurrent].slice(0, 30);
          }

          return previous.map((chat) =>
            chat.id === updatedChat.id ? updatedChat : chat
          );
        });

        promoteActiveChatRef.current = false;
      } catch (err) {
        setError(err.message || "Could not save chat.");
      } finally {
        setSavingChat(false);
      }
    }, 550);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [
    messages,
    answers,
    currentIndex,
    result,
    resultAnchorIndex,
    chatMode,
    activeChatId,
    schema,
    isAuthenticated,
    showExplainability,
  ]);

  function scheduleMessage(callback, delay) {
    const timeoutId = setTimeout(() => {
      callback();

      timeoutsRef.current = timeoutsRef.current.filter(
        (id) => id !== timeoutId
      );
    }, delay);

    timeoutsRef.current.push(timeoutId);
    return timeoutId;
  }

  function clearScheduledMessages() {
    timeoutsRef.current.forEach((timeoutId) => clearTimeout(timeoutId));
    timeoutsRef.current = [];

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    setMessages((previous) =>
      previous.filter((message) => message.id !== BOT_TYPING_ID)
    );
  }

  function addBotMessageWithTyping(text, delay = 550) {
    if (!text) return;

    promoteActiveChatRef.current = true;

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    setMessages((previous) => [
      ...previous.filter((message) => message.id !== BOT_TYPING_ID),
      {
        id: BOT_TYPING_ID,
        type: "bot",
        isTyping: true,
        createdAt: new Date().toISOString(),
      },
    ]);

    typingTimerRef.current = setTimeout(() => {
      promoteActiveChatRef.current = true;

      setMessages((previous) => [
        ...previous.filter((message) => message.id !== BOT_TYPING_ID),
        {
          id: createId(),
          type: "bot",
          text,
          createdAt: new Date().toISOString(),
        },
      ]);

      typingTimerRef.current = null;
    }, delay);
  }

  async function bootChatbot(hasToken) {
    try {
      setLoadingSchema(true);
      setError("");

      const response = await fetch(`${API_BASE_URL}/schema`);

      if (!response.ok) {
        throw new Error(
          "Could not load schema from backend. Make sure Flask server is running."
        );
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(
          data.error || "Backend returned an invalid schema response."
        );
      }

      setSchema(data);
      setQuestions(data.required_fields || []);
      setInputSchema(data.input_schema || {});

      if (!hasToken) {
        hydratedRef.current = true;
        setMessages(buildWelcomeMessages());
        setChatMode("intro");
        setError("Please login first to save and use your personal chat history.");
        return;
      }

      await loadUserChats();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSchema(false);
    }
  }

  async function loadUserChats() {
    try {
      setLoadingChats(true);

      const data = await appApiFetch("/api/chats?limit=30", {
        method: "GET",
      });

      const chats = Array.isArray(data.chats)
        ? data.chats.map(normalizeChat).filter(Boolean)
        : [];

      setSavedChats(chats);
      hydratedRef.current = true;

      if (chats.length > 0) {
        restoreChatSession(chats[0]);
      } else {
        await createFreshChat({ shouldScheduleIntro: true });
      }
    } catch (err) {
      hydratedRef.current = true;
      setError(err.message || "Could not load your saved chats.");
    } finally {
      setLoadingChats(false);
    }
  }

  async function createFreshChat({ shouldScheduleIntro = true } = {}) {
    if (!getAuthToken()) {
      setError("Please login first to create and save chats.");
      return;
    }

    clearScheduledMessages();

    try {
      setCreatingChat(true);
      setError("");

      const welcomeMessages = buildWelcomeMessages();

      const payload = {
        title: "New Healix chat",
        customTitle: "",
        status: "intro",
        messages: welcomeMessages,
        answers: {},
        currentIndex: 0,
        result: null,
        resultAnchorIndex: null,
        chatMode: "intro",
        showExplainability: false,
      };

      const data = await appApiFetch("/api/chats", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const newChat = normalizeChat(data.chat);

      if (!newChat) {
        throw new Error("Chat was created but server returned invalid data.");
      }

      skipNextSaveRef.current = true;
      promoteActiveChatRef.current = true;

      setSavedChats((previous) => [newChat, ...previous].slice(0, 30));
      setActiveChatId(newChat.id);
      setCurrentIndex(0);
      setAnswers({});
      resultRef.current = null;
      chatModeRef.current = "intro";
      predictingRef.current = false;
      resultAnchorIndexRef.current = null;

      setResult(null);
      setResultAnchorIndex(null);
      setSelectedAnswer("");
      setChatInput("");
      setChatMode("intro");
      setMessages(welcomeMessages);
      setShowExplainability(false);
      setOpenMenuChatId("");
      setSidebarOpen(false);

      if (shouldScheduleIntro) {
        scheduleMessage(() => {
          addBotMessageWithTyping(
            `To begin the health test, type ${START_COMMAND}. I will ask a few lifestyle questions, predict your health condition, and explain the result.`
          );
        }, 650);
      }
    } catch (err) {
      setError(err.message || "Could not create new chat.");
    } finally {
      setCreatingChat(false);
    }
  }

  function restoreChatSession(chat) {
    if (!chat) return;

    clearScheduledMessages();

    skipNextSaveRef.current = true;
    promoteActiveChatRef.current = false;

    setActiveChatId(chat.id);
    setMessages(chat.messages || buildWelcomeMessages());
    setAnswers(chat.answers || {});
    setCurrentIndex(chat.currentIndex || 0);
    const restoredResult = chat.result ? normalizePredictionResult(chat.result) : null;
    const restoredMode = chat.chatMode || (restoredResult ? "complete" : "intro");

    resultRef.current = restoredResult;
    chatModeRef.current = restoredMode;
    predictingRef.current = false;
    resultAnchorIndexRef.current =
      typeof chat.resultAnchorIndex === "number" ? chat.resultAnchorIndex : null;

    setResult(restoredResult);
    setResultAnchorIndex(
      typeof chat.resultAnchorIndex === "number" ? chat.resultAnchorIndex : null
    );
    setSelectedAnswer("");
    setChatInput("");
    setChatMode(restoredMode);
    setShowExplainability(Boolean(chat.showExplainability));
    setError("");
    setOpenMenuChatId("");
    setSidebarOpen(false);
  }

  function addUserMessage(text) {
    promoteActiveChatRef.current = true;

    setMessages((previous) => [
      ...previous.filter((message) => message.id !== BOT_TYPING_ID),
      {
        id: createId(),
        type: "user",
        text,
        createdAt: new Date().toISOString(),
      },
    ]);
  }

  function startAssessment() {
    if (!questions.length) {
      addBotMessageWithTyping(
        "I could not find any health questions from the backend schema. Please check your backend response."
      );
      return;
    }

    promoteActiveChatRef.current = true;
    clearScheduledMessages();

    resultRef.current = null;
    chatModeRef.current = "assessment";
    predictingRef.current = false;
    resultAnchorIndexRef.current = null;

    setChatMode("assessment");
    setCurrentIndex(0);
    setAnswers({});
    setResult(null);
    setResultAnchorIndex(null);
    setSelectedAnswer("");
    setShowExplainability(false);
    setError("");

    scheduleMessage(() => {
      addBotMessageWithTyping(
        "Great. I will now start the health condition test. Please answer each question honestly so I can make a better prediction."
      );
    }, 250);

    scheduleMessage(() => {
      addBotMessageWithTyping(questions[0]);
    }, 1150);
  }

  function buildHealixReply(userText) {
    const normalized = userText.trim().toLowerCase();

    if (!normalized) return "";

    if (normalized === START_COMMAND) {
      return "";
    }

    if (
      normalized.includes("start") ||
      normalized.includes("begin") ||
      normalized.includes("test") ||
      normalized.includes("health")
    ) {
      return `Sure. To start the health condition test, type ${START_COMMAND}.`;
    }

    if (
      normalized.includes("what") ||
      normalized.includes("help") ||
      normalized.includes("why") ||
      normalized.includes("who")
    ) {
      return `I am Healix, a personal AI health assistant for student wellness. I can chat with you first, then guide you through a health test. After your answers, I will predict your condition and explain the result. Type ${START_COMMAND} when you want to begin.`;
    }

    return `I am here with you. When you want to test your health condition, type ${START_COMMAND}.`;
  }

  function handleCommandSubmit(event) {
    event?.preventDefault();

    if (!isAuthenticated) {
      setError("Please login first to use and save your personal chat history.");
      return;
    }

    const value = chatInput.trim();
    if (!value) return;

    const activeResult = resultRef.current || result;
    const activeChatMode = chatModeRef.current || chatMode;

    clearScheduledMessages();
    addUserMessage(value);
    setChatInput("");

    if (predictingRef.current || predicting) {
      scheduleMessage(() => {
        addBotMessageWithTyping(
          "I am still preparing your prediction. As soon as the result appears, you can continue chatting in this same conversation."
        );
      }, 250);
      return;
    }

    if (activeResult || activeChatMode === "complete") {
      const resultForReply = activeResult || result;

      if (!resultForReply) {
        scheduleMessage(() => {
          addBotMessageWithTyping(
            "Your result mode is open, but I could not find the prediction data. Please start a new test so I can create a fresh result."
          );
        }, 300);
        return;
      }

      chatModeRef.current = "complete";
      setChatMode("complete");

      if (wantsExplainability(value)) {
        setShowExplainability(true);
      }

      if (wantsHideExplainability(value)) {
        setShowExplainability(false);
      }

      scheduleMessage(() => {
        addBotMessageWithTyping(buildAfterResultReply(value, resultForReply));
      }, 350);

      return;
    }

    if (value.toLowerCase() === START_COMMAND) {
      startAssessment();
      return;
    }

    scheduleMessage(() => {
      addBotMessageWithTyping(buildHealixReply(value));
    }, 350);
  }

  function handleSelectAnswer(option) {
    setSelectedAnswer(formatOptionText(option?.label || option));
  }

  async function handleNext() {
    if (!selectedAnswer || !currentQuestion || predicting || actionLockRef.current) {
      return;
    }

    if (!isAuthenticated) {
      setError("Please login first to continue your personal health chat.");
      return;
    }

    actionLockRef.current = true;
    promoteActiveChatRef.current = true;
    clearScheduledMessages();

    const cleanSelectedAnswer = formatOptionText(selectedAnswer);
    const selectedOption = currentOptions.find(
      (option) =>
        normalizeOptionKey(option.label) === normalizeOptionKey(cleanSelectedAnswer)
    );

    const answerValueForBackend = selectedOption
      ? selectedOption.value
      : cleanSelectedAnswer;

    const updatedAnswers = {
      ...answers,
      [currentQuestion]: answerValueForBackend,
    };

    setAnswers(updatedAnswers);

    const nextIndex = currentIndex + 1;

    setMessages((previous) => {
      const nextMessages = [
        ...previous.filter((message) => message.id !== BOT_TYPING_ID),
        {
          id: createId(),
          type: "user",
          text: cleanSelectedAnswer,
          createdAt: new Date().toISOString(),
        },
      ];

      if (nextIndex >= questions.length) {
        resultAnchorIndexRef.current = nextMessages.length;
        setResultAnchorIndex(nextMessages.length);
      }

      return nextMessages;
    });

    setSelectedAnswer("");

    if (nextIndex < questions.length) {
      setCurrentIndex(nextIndex);

      scheduleMessage(() => {
        addBotMessageWithTyping(questions[nextIndex]);
        actionLockRef.current = false;
      }, 350);
    } else {
      scheduleMessage(() => {
        addBotMessageWithTyping(
          "Thanks. I collected all required answers. I am checking your health condition now."
        );
      }, 350);

      await submitPrediction(updatedAnswers);
      actionLockRef.current = false;
    }
  }

  async function submitPrediction(finalAnswers) {
    try {
      predictingRef.current = true;
      setPredicting(true);
      setError("");

      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(finalAnswers),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Prediction failed.");
      }

      const prediction = switchToResultMode(data.result);

      scheduleMessage(() => {
        addBotMessageWithTyping(
          `I predicted your health condition as "${resolveHealthConditionLabel(
            prediction
          )}". You can keep chatting here. Ask me what to improve, how to maintain your health, show probability, or say “show SHAP and LIME result” when you want the model explanation.`,
          700
        );
      }, 450);
    } catch (err) {
      predictingRef.current = false;
      setPredicting(false);
      setError(err.message);

      addBotMessageWithTyping(
        "Sorry, I could not complete the prediction. Please check the backend server and try again."
      );
    }
  }

  async function restartCurrentChat() {
    await createFreshChat({ shouldScheduleIntro: true });
  }

  async function clearAllHistory() {
    if (!isAuthenticated) {
      setError("Please login first to clear chat history.");
      return;
    }

    clearScheduledMessages();

    try {
      setError("");

      await appApiFetch("/api/chats", {
        method: "DELETE",
      });

      setSavedChats([]);
      await createFreshChat({ shouldScheduleIntro: true });
    } catch (err) {
      setError(err.message || "Could not clear chat history.");
    }
  }

  function openRenameModal(event, chat) {
    event.stopPropagation();

    setOpenMenuChatId("");
    setRenameChatId(chat.id);
    setRenameValue(chat.title || "New Healix chat");
    setRenameModalOpen(true);
  }

  function closeRenameModal() {
    setRenameModalOpen(false);
    setRenameChatId("");
    setRenameValue("");
  }

  async function saveRenamedChat(event) {
    event?.preventDefault();

    const cleanName = renameValue.trim();

    if (!cleanName || !renameChatId) return;

    try {
      setError("");

      const data = await appApiFetch(`/api/chats/${renameChatId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: cleanName,
          customTitle: cleanName,
        }),
      });

      const updatedChat = normalizeChat(data.chat);

      setSavedChats((previous) =>
        previous.map((chat) =>
          chat.id === renameChatId ? { ...chat, ...updatedChat } : chat
        )
      );

      closeRenameModal();
    } catch (err) {
      setError(err.message || "Could not rename chat.");
    }
  }

  function openDeleteModal(event, chatId) {
    event.stopPropagation();

    setOpenMenuChatId("");
    setDeleteChatId(chatId);
    setDeleteModalOpen(true);
  }

  function closeDeleteModal() {
    setDeleteModalOpen(false);
    setDeleteChatId("");
  }

  async function confirmDeleteChat() {
    if (!deleteChatId) return;

    try {
      setError("");

      await appApiFetch(`/api/chats/${deleteChatId}`, {
        method: "DELETE",
      });

      const nextChats = savedChats.filter((chat) => chat.id !== deleteChatId);

      setSavedChats(nextChats);

      if (deleteChatId === activeChatId) {
        if (nextChats.length > 0) {
          restoreChatSession(nextChats[0]);
        } else {
          await createFreshChat({ shouldScheduleIntro: true });
        }
      }

      closeDeleteModal();
    } catch (err) {
      setError(err.message || "Could not delete chat.");
    }
  }

  if (loadingSchema) {
    return (
      <main className="min-h-screen bg-[#090513] text-white">
        <div className="fixed inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(132,76,255,0.22),transparent_34%),radial-gradient(circle_at_85%_16%,rgba(236,72,153,0.13),transparent_28%),radial-gradient(circle_at_55%_92%,rgba(190,242,100,0.10),transparent_32%)]" />

        <div className="relative flex min-h-screen items-center justify-center px-5">
          <div className="w-full max-w-md rounded-[2rem] border border-violet-400/20 bg-[#130b24]/90 p-8 text-center shadow-2xl shadow-black/50 backdrop-blur-xl">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>

            <h1 className="text-2xl font-black tracking-tight">
              Loading Healix
            </h1>

            <p className="mt-3 text-sm leading-6 text-violet-100/70">
              Connecting to your backend and preparing your personal chatbot.
            </p>
          </div>
        </div>
      </main>
    );
  }

  const predictedHealthCondition = resolveHealthConditionLabel(result);
  const tone = getHealthTone(predictedHealthCondition);
  const explanationText = result ? getExplanationText(result, answers) : "";
  const safeResultAnchorIndex =
    result && typeof resultAnchorIndex === "number"
      ? Math.max(0, Math.min(resultAnchorIndex, messages.length))
      : messages.length;
  const messagesBeforeResult = result
    ? messages.slice(0, safeResultAnchorIndex)
    : messages;
  const messagesAfterResult = result
    ? messages.slice(safeResultAnchorIndex)
    : [];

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

      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          aria-label="Close sidebar overlay"
        />
      )}

      {(renameModalOpen || deleteModalOpen) && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          {renameModalOpen && (
            <form
              onSubmit={saveRenamedChat}
              className="w-full max-w-md overflow-hidden rounded-[2rem] border border-violet-400/20 bg-[#130b24]/95 shadow-2xl shadow-black/60"
            >
              <div className="flex items-center justify-between border-b border-violet-400/15 bg-[#190d31]/90 px-5 py-4">
                <div>
                  <h3 className="text-lg font-black text-white">
                    Rename Chat
                  </h3>
                  <p className="mt-1 text-xs text-violet-100/55">
                    Give this Healix conversation a custom name.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeRenameModal}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.05] text-violet-100/60 transition hover:bg-white/[0.08] hover:text-white"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="p-5">
                <label className="mb-2 block text-sm font-bold text-violet-50">
                  Chat name
                </label>

                <input
                  type="text"
                  value={renameValue}
                  onChange={(event) => setRenameValue(event.target.value)}
                  autoFocus
                  placeholder="Enter chat name"
                  className="w-full rounded-2xl border border-violet-400/15 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/35 focus:border-lime-300/60"
                />

                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeRenameModal}
                    className="rounded-2xl border border-violet-400/15 bg-white/[0.035] px-5 py-3 text-sm font-bold text-violet-100/75 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={!renameValue.trim()}
                    className="rounded-2xl bg-gradient-to-r from-lime-300 to-orange-300 px-5 py-3 text-sm font-black text-[#120824] shadow-lg shadow-lime-300/10 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    Save Name
                  </button>
                </div>
              </div>
            </form>
          )}

          {deleteModalOpen && (
            <div className="w-full max-w-md overflow-hidden rounded-[2rem] border border-rose-300/20 bg-[#130b24]/95 shadow-2xl shadow-black/60">
              <div className="flex items-center justify-between border-b border-violet-400/15 bg-[#190d31]/90 px-5 py-4">
                <div>
                  <h3 className="text-lg font-black text-white">
                    Delete Chat?
                  </h3>
                  <p className="mt-1 text-xs text-violet-100/55">
                    This action cannot be undone.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeDeleteModal}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.05] text-violet-100/60 transition hover:bg-white/[0.08] hover:text-white"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="p-5">
                <div className="rounded-2xl border border-rose-300/20 bg-rose-400/10 p-4">
                  <div className="flex items-start gap-3">
                    <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-rose-200" />
                    <div>
                      <p className="text-sm font-black text-rose-100">
                        Are you sure you want to delete this chat?
                      </p>
                      <p className="mt-1 text-xs leading-5 text-rose-100/70">
                        {chatToDelete?.title || "This Healix chat"} will be
                        removed from your saved history.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeDeleteModal}
                    className="rounded-2xl border border-violet-400/15 bg-white/[0.035] px-5 py-3 text-sm font-bold text-violet-100/75 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={confirmDeleteChat}
                    className="rounded-2xl bg-rose-400 px-5 py-3 text-sm font-black text-white shadow-lg shadow-rose-400/10 transition hover:-translate-y-0.5 hover:bg-rose-300"
                  >
                    Delete Chat
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <section className="relative mx-auto grid h-screen max-w-7xl grid-cols-1 gap-4 px-3 py-3 sm:px-5 sm:py-5 lg:grid-cols-[310px_1fr]">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-[86%] max-w-[330px] border-r border-violet-400/15 bg-[#130b24]/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl transition-transform duration-300 lg:static lg:z-auto lg:block lg:h-[calc(100vh-2.5rem)] lg:w-auto lg:max-w-none lg:translate-x-0 lg:rounded-[2rem] lg:border lg:p-4 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-full flex-col">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-300/10 text-lime-200 ring-1 ring-lime-300/20 shadow-lg shadow-black/20">
                  <HeartPulse size={22} />
                </div>

                <div>
                  <h1 className="text-lg font-black tracking-tight">Healix</h1>
                  <p className="text-xs font-medium italic text-violet-100/60">
                    Personal chatbot
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-xl p-2 text-violet-100/50 transition hover:bg-white/10 hover:text-white lg:hidden"
                aria-label="Close sidebar"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-3 rounded-2xl border border-violet-400/15 bg-white/[0.035] p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-400/10 text-lime-200 ring-1 ring-lime-300/20">
                  {isAuthenticated ? <UserRound size={18} /> : <LogIn size={18} />}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-white">
                    {isAuthenticated
                      ? authUser?.name || "Logged in user"
                      : "Not logged in"}
                  </p>
                  <p className="truncate text-xs text-violet-100/45">
                    {isAuthenticated
                      ? authUser?.email || "Your chats are saved"
                      : "Login to save chats"}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => createFreshChat({ shouldScheduleIntro: true })}
              disabled={!isAuthenticated || creatingChat}
              className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-lime-300 to-orange-300 px-4 py-2.5 text-sm font-black text-[#120824] shadow-lg shadow-lime-300/10 transition hover:-translate-y-0.5 hover:from-lime-200 hover:to-orange-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              {creatingChat ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Plus size={17} />
              )}
              New Chat
            </button>

            <div className="mb-3 rounded-2xl border border-violet-400/15 bg-white/[0.035] p-3">
              <ProgressBar progress={progress} />
            </div>

            <div className="mb-3">
              <p className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-violet-100/45">
                <MessageCircle size={14} />
                Chat History
              </p>

              <div className="flex items-center gap-2 rounded-2xl border border-violet-400/15 bg-black/20 px-3 py-2">
                <Search size={16} className="text-violet-100/45" />
                <input
                  value={historySearch}
                  onChange={(event) => setHistorySearch(event.target.value)}
                  placeholder="Search chats"
                  className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-violet-100/35"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-lime-300/30 [&::-webkit-scrollbar-track]:bg-transparent">
              {loadingChats ? (
                <div className="rounded-2xl border border-violet-400/15 bg-white/[0.035] p-5 text-center">
                  <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-lime-200" />
                  <p className="text-sm font-bold text-violet-100/80">
                    Loading your chats
                  </p>
                </div>
              ) : filteredSavedChats.length > 0 ? (
                filteredSavedChats.map((chat) => {
                  const isActive = chat.id === activeChatId;
                  const isMenuOpen = openMenuChatId === chat.id;

                  return (
                    <div
                      key={chat.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => restoreChatSession(chat)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") restoreChatSession(chat);
                      }}
                      className={`group relative w-full rounded-2xl border px-3 py-2.5 text-left transition ${
                        isActive
                          ? "border-lime-300/45 bg-lime-300/10 shadow-[0_0_0_1px_rgba(190,242,100,0.05)]"
                          : "border-violet-400/15 bg-white/[0.035] hover:border-lime-300/25 hover:bg-white/[0.06]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate pr-2 text-sm font-bold leading-5 text-white">
                            {chat.title || "Healix chat"}
                          </p>

                          <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium leading-none text-violet-100/45">
                            <Clock3 size={12} />
                            {formatHistoryTime(chat.updatedAt)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-1 text-[10px] font-black capitalize leading-none ${
                              chat.status === "completed"
                                ? "bg-lime-300/15 text-lime-200"
                                : chat.status === "assessment"
                                ? "bg-fuchsia-300/15 text-fuchsia-200"
                                : "bg-white/10 text-violet-100/75"
                            }`}
                          >
                            {chat.status || "intro"}
                          </span>

                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenMenuChatId((previous) =>
                                previous === chat.id ? "" : chat.id
                              );
                            }}
                            className={`flex h-7 w-7 items-center justify-center rounded-xl text-violet-100/45 transition hover:bg-white/[0.08] hover:text-white ${
                              isMenuOpen
                                ? "bg-white/[0.08] opacity-100"
                                : "opacity-0 group-hover:opacity-100"
                            }`}
                            title="Chat options"
                          >
                            <MoreVertical size={15} />
                          </button>
                        </div>
                      </div>

                      {isMenuOpen && (
                        <div
                          onClick={(event) => event.stopPropagation()}
                          className="absolute right-3 top-11 z-20 w-36 overflow-hidden rounded-2xl border border-violet-400/20 bg-[#190d31]/95 p-1.5 shadow-2xl shadow-black/40 backdrop-blur-xl"
                        >
                          <button
                            type="button"
                            onClick={(event) => openRenameModal(event, chat)}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-violet-50 transition hover:bg-lime-300/10 hover:text-lime-200"
                          >
                            <Edit3 size={14} />
                            Rename
                          </button>

                          <button
                            type="button"
                            onClick={(event) => openDeleteModal(event, chat.id)}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-200 transition hover:bg-rose-400/10"
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-violet-400/15 p-5 text-center">
                  <MessageCircle className="mx-auto mb-3 text-violet-100/35" />
                  <p className="text-sm font-bold text-violet-100/80">
                    No saved chats found
                  </p>
                  <p className="mt-1 text-xs leading-5 text-violet-100/45">
                    Your conversations will appear here after login.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 border-t border-violet-400/15 pt-3">
              <button
                type="button"
                onClick={clearAllHistory}
                disabled={!isAuthenticated || savedChats.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-violet-400/15 bg-white/[0.035] px-4 py-2.5 text-sm font-bold text-violet-100/70 transition hover:border-rose-300/30 hover:bg-rose-400/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Trash2 size={16} />
                Clear History
              </button>
            </div>
          </div>
        </aside>

        <section className="flex h-[calc(100vh-1.5rem)] flex-col overflow-hidden rounded-[2rem] border border-violet-400/15 bg-[#130b24]/88 shadow-2xl shadow-black/50 backdrop-blur-xl sm:h-[calc(100vh-2.5rem)]">
          <header className="shrink-0 border-b border-violet-400/15 bg-[#190d31]/92 px-4 py-4 sm:px-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-400/20 bg-white/[0.045] text-violet-50 lg:hidden"
                  aria-label="Open sidebar"
                >
                  <Menu size={21} />
                </button>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-400/10 text-lime-200 ring-1 ring-lime-300/20">
                  <Bot size={23} />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-lime-300 shadow-[0_0_18px_rgba(190,242,100,0.65)]" />
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-lime-200">
                      {savingChat ? "Saving..." : "Online"}
                    </p>
                  </div>

                  <h2 className="mt-1 truncate text-lg font-black tracking-tight text-white sm:text-2xl">
                    Healix Health Assistant
                  </h2>
                </div>
              </div>

              <button
                onClick={restartCurrentChat}
                disabled={!isAuthenticated || creatingChat}
                className="hidden shrink-0 items-center gap-2 rounded-2xl border border-violet-300/20 bg-white/[0.045] px-4 py-2.5 text-xs font-black text-violet-50 transition hover:border-lime-300/35 hover:bg-white/[0.075] disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
              >
                <RefreshCcw size={15} />
                Restart
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto bg-[#0b0616]/70 px-4 py-5 md:px-8 md:py-7 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-lime-300/30 [&::-webkit-scrollbar-track]:bg-transparent">
            <div className="mx-auto max-w-4xl space-y-5">
              {!isAuthenticated && (
                <div className="rounded-[2rem] border border-orange-300/20 bg-orange-300/10 p-5 text-orange-100">
                  <div className="flex gap-3">
                    <LogIn className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                      <p className="font-black">Login required</p>
                      <p className="mt-1 text-sm leading-6 text-orange-100/75">
                        Please login first. After login, every chat will be saved
                        separately under your own account.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {messagesBeforeResult.map((message) => (
                <ChatBubble
                  key={message.id}
                  type={message.type}
                  text={message.text}
                  isTyping={message.isTyping}
                />
              ))}

              {error && schema && (
                <div className="rounded-3xl border border-rose-300/25 bg-rose-400/10 p-5 text-sm text-rose-100">
                  <div className="flex gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                    <p>{error}</p>
                  </div>
                </div>
              )}

              {result && (
                <div className="animate-in fade-in slide-in-from-bottom-4 overflow-hidden rounded-[2rem] border border-violet-400/15 bg-[#130b24]/90 shadow-2xl shadow-black/40 duration-700">
                  <div
                    className={`relative overflow-hidden border-b border-violet-400/15 bg-gradient-to-br ${tone.gradient} p-6 md:p-8`}
                  >
                    <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-white/10 blur-3xl" />
                    <div className="pointer-events-none absolute -bottom-24 left-12 h-60 w-60 rounded-full bg-lime-300/10 blur-3xl" />

                    <div className="relative">
                      <div
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-black ${tone.bg} ${tone.border} ${tone.color}`}
                      >
                        <Sparkles size={14} />
                        {tone.badge}
                      </div>

                      <h3 className="mt-4 text-2xl font-black tracking-tight text-white md:text-4xl">
                        Predicted Health Condition
                      </h3>

                      <p className="mt-2 max-w-2xl text-sm leading-6 text-violet-100/65">
                        You can keep chatting in this same conversation. SHAP/LIME
                        will only appear when you ask for it.
                      </p>
                    </div>
                  </div>

                  <div className="p-5 md:p-7">
                    <div
                      className={`relative overflow-hidden rounded-[2rem] border ${tone.border} ${tone.bg} p-6 text-center shadow-xl ${tone.glow}`}
                    >
                      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.16),transparent_45%)]" />

                      <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[1.7rem] border border-white/10 bg-black/20 text-white shadow-lg shadow-black/20">
                        <HeartPulse className={`h-8 w-8 ${tone.color}`} />
                      </div>

                      <p
                        className={`relative text-4xl font-black tracking-tight md:text-6xl ${tone.color}`}
                      >
                        {predictedHealthCondition}
                      </p>

                      <p className="relative mt-4 text-sm font-semibold text-violet-100/75">
                        {tone.title}
                      </p>
                    </div>

                    <div className="mt-6 rounded-[2rem] border border-violet-400/15 bg-black/20 p-5 md:p-6">
                      <h4 className="mb-3 flex items-center gap-2 text-lg font-black text-white">
                        <Brain size={20} className="text-lime-200" />
                        Explanation
                      </h4>

                      <p className="text-sm leading-7 text-violet-100/72 md:text-base">
                        <TypewriterText text={explanationText} speed={8} />
                      </p>
                    </div>

                    <HealthPlanPanel healthPlan={result?.explainability?.health_plan} />

                    {showExplainability && (
                      <ExplainabilityPanel
                        explainability={result?.explainability}
                        onClose={() => {
                          setShowExplainability(false);
                          addBotMessageWithTyping(
                            "I closed the SHAP/LIME explanation panel. You can ask me to show it again anytime."
                          );
                        }}
                      />
                    )}

                    <ProbabilityBars
                      probabilities={result?.probabilities}
                      activeLabel={predictedHealthCondition}
                    />
                  </div>
                </div>
              )}

              {messagesAfterResult.map((message) => (
                <ChatBubble
                  key={message.id}
                  type={message.type}
                  text={message.text}
                  isTyping={message.isTyping}
                />
              ))}

              <div ref={chatEndRef} />
            </div>
          </div>

          {!result && chatMode === "assessment" && currentQuestion && (
            <footer className="shrink-0 border-t border-violet-400/15 bg-[#190d31]/92 p-4 md:p-5">
              <div className="mx-auto max-w-4xl rounded-[1.7rem] border border-violet-400/15 bg-black/20 p-4 shadow-xl shadow-black/20">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-white">
                      Choose your answer
                    </p>
                    <p className="mt-1 text-xs text-violet-100/50">
                      Select one option to continue.
                    </p>
                  </div>

                  <div className="rounded-full bg-lime-300/10 px-3 py-1 text-xs font-black text-lime-200 ring-1 ring-lime-300/20">
                    {progress}%
                  </div>
                </div>

                {currentOptions.length > 0 ? (
                  <div className="grid max-h-48 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-lime-300/30 [&::-webkit-scrollbar-track]:bg-transparent">
                    {currentOptions.map((option) => {
                      const cleanOption = formatOptionText(option.label);
                      const isSelected =
                        normalizeOptionKey(selectedAnswer) ===
                        normalizeOptionKey(cleanOption);

                      return (
                        <button
                          key={`${currentQuestion}-${normalizeOptionKey(
                            cleanOption
                          )}`}
                          type="button"
                          onClick={() => handleSelectAnswer(option)}
                          className={`group rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${
                            isSelected
                              ? "border-lime-300 bg-lime-300 text-[#120824] shadow-lg shadow-lime-300/10"
                              : "border-violet-400/15 bg-[#130b24] text-violet-100/80 hover:border-lime-300/35 hover:bg-violet-900/40 hover:text-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span>{cleanOption}</span>

                            {isSelected && (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#120824]" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-rose-300/25 bg-rose-400/10 p-4 text-sm leading-6 text-rose-100">
                    No options were found for this question. Please check that the
                    question text from the backend matches the survey questions.
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!selectedAnswer || predicting || !isAuthenticated}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-lime-300 to-orange-300 px-5 py-3.5 font-black text-[#120824] shadow-lg shadow-lime-300/10 transition hover:-translate-y-0.5 hover:from-lime-200 hover:to-orange-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {predicting ? (
                    <>
                      Checking
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </>
                  ) : currentIndex + 1 === questions.length ? (
                    <>
                      Predict Health Condition
                      <Send size={18} />
                    </>
                  ) : (
                    <>
                      Continue
                      <ChevronRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </footer>
          )}

          {(chatMode === "intro" || chatMode === "complete") && (
            <footer className="shrink-0 border-t border-violet-400/15 bg-[#190d31]/92 p-4 md:p-5">
              <form
                onSubmit={handleCommandSubmit}
                className="mx-auto max-w-4xl rounded-[1.7rem] border border-violet-400/15 bg-black/20 p-3 shadow-xl shadow-black/20"
              >
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={chatInput}
                    disabled={!isAuthenticated}
                    onChange={(event) => setChatInput(event.target.value)}
                    placeholder={
                      !isAuthenticated
                        ? "Please login to start chatting"
                        : result
                        ? "Ask about your result, improvement plan, probability, or SHAP/LIME..."
                        : `Message Healix or type ${START_COMMAND}`
                    }
                    className="min-w-0 flex-1 rounded-2xl border border-violet-400/15 bg-[#130b24] px-4 py-3 text-sm text-white outline-none placeholder:text-violet-100/35 focus:border-lime-300/60 disabled:cursor-not-allowed disabled:opacity-55"
                  />

                  {!result && (
                    <button
                      type="button"
                      disabled={!isAuthenticated}
                      onClick={() => setChatInput(START_COMMAND)}
                      className="hidden rounded-2xl border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-xs font-black text-lime-200 transition hover:bg-lime-300/20 disabled:cursor-not-allowed disabled:opacity-50 sm:block"
                    >
                      Start Test
                    </button>
                  )}

                  {result && (
                    <button
                      type="button"
                      disabled={!isAuthenticated || creatingChat}
                      onClick={restartCurrentChat}
                      className="hidden rounded-2xl border border-violet-300/20 bg-white/[0.045] px-4 py-3 text-xs font-black text-violet-50 transition hover:border-lime-300/35 hover:bg-white/[0.075] disabled:cursor-not-allowed disabled:opacity-50 sm:block"
                    >
                      New Test
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={!chatInput.trim() || !isAuthenticated}
                    className="flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-lime-300 to-orange-300 px-5 py-3 font-black text-[#120824] shadow-lg shadow-lime-300/10 transition hover:-translate-y-0.5 hover:from-lime-200 hover:to-orange-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </form>
            </footer>
          )}
        </section>
      </section>
    </main>
  );
}