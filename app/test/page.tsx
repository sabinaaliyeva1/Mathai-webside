"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Crown,
  Loader2,
  PartyPopper,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
  XCircle
} from "lucide-react";
import Link from "next/link";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { CatalogTopic, GeneratedTest, PublicQuestion, TestMode } from "@/types/app";

type AnswersState = Record<string, string>;

type QuestionResult = {
  questionId: string;
  selectedAnswer: string;
  isCorrect: boolean;
  correctAnswer: string | null;
  explanation: string | null;
};

type SubmitResult = {
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  finishedAt: string;
};

type TestResultPayload = {
  result: SubmitResult;
  questionResults: QuestionResult[];
};

type RecommendationPayload = {
  recommendation: string;
  summary?: {
    completedTests: number;
    averagePercentage: number;
    weakAreas: Array<{
      topicTitle: string;
      subtopicTitle: string;
      accuracy: number;
      mistakes: number;
      totalAnswers: number;
    }>;
  };
};

function formatTimer(seconds: number): string {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const rest = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${rest}`;
}

function getOptions(question: PublicQuestion): string[] {
  return Array.isArray(question.options) ? question.options.map(String) : [];
}

function getResultColor(percentage: number): string {
  if (percentage >= 85) return "from-emerald-400 to-teal-500";
  if (percentage >= 60) return "from-blue-400 to-indigo-500";
  if (percentage >= 35) return "from-amber-300 to-orange-400";
  return "from-rose-400 to-pink-500";
}

export default function TestPage() {
  const [topics, setTopics] = useState<CatalogTopic[]>([]);
  const [mode, setMode] = useState<TestMode>("subtopic");
  const [topicId, setTopicId] = useState("");
  const [subtopicId, setSubtopicId] = useState("");
  const [test, setTest] = useState<GeneratedTest | null>(null);
  const [answers, setAnswers] = useState<AnswersState>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [resultPayload, setResultPayload] = useState<TestResultPayload | null>(null);
  const [recommendation, setRecommendation] = useState<RecommendationPayload | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const selectedTopic = useMemo(
    () => topics.find((topic) => topic.id === topicId) ?? null,
    [topics, topicId]
  );

  const answeredCount = useMemo(() => {
    if (!test) return 0;
    return test.questions.filter((question) => (answers[question.id] ?? "").trim().length > 0).length;
  }, [answers, test]);

  const resultByQuestionId = useMemo(() => {
    const map = new Map<string, QuestionResult>();
    for (const item of resultPayload?.questionResults ?? []) {
      map.set(item.questionId, item);
    }
    return map;
  }, [resultPayload]);

  useEffect(() => {
    async function loadCatalog() {
      setIsCatalogLoading(true);
      setMessage(null);

      try {
        const supabase = createSupabaseBrowserClient();
        const { data: sessionData } = await supabase.auth.getSession();
        setIsAuthenticated(Boolean(sessionData.session));

        const response = await fetch("/api/catalog");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error ?? "Не удалось загрузить темы");
        }

        const loadedTopics = (data.topics ?? []) as CatalogTopic[];
        setTopics(loadedTopics);

        const params = new URLSearchParams(window.location.search);
        const requestedTopicId = params.get("topicId");
        const initialTopic = loadedTopics.find((topic) => topic.id === requestedTopicId) ?? loadedTopics[0] ?? null;

        if (initialTopic) {
          setTopicId(initialTopic.id);
          setSubtopicId(initialTopic.subtopics[0]?.id ?? "");
        }
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Не удалось загрузить экран теста");
      } finally {
        setIsCatalogLoading(false);
      }
    }

    loadCatalog();
  }, []);

  useEffect(() => {
    if (!test || resultPayload) {
      return;
    }

    const timer = window.setInterval(() => {
      setElapsedSeconds((value) => value + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [test, resultPayload]);

  async function getAccessToken(): Promise<string> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session?.access_token) {
      throw new Error("Войдите в аккаунт, чтобы создавать и сохранять тесты");
    }

    setIsAuthenticated(true);
    return data.session.access_token;
  }

  async function generateTest() {
    setIsGenerating(true);
    setMessage(null);
    setResultPayload(null);
    setRecommendation(null);
    setAiMessage(null);

    try {
      const token = await getAccessToken();
      const response = await fetch("/api/tests/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          mode,
          topicId,
          subtopicId: mode === "subtopic" ? subtopicId : undefined
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Не удалось создать тест");
      }

      setTest(data as GeneratedTest);
      setAnswers({});
      setElapsedSeconds(0);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось создать тест");
    } finally {
      setIsGenerating(false);
    }
  }

  async function fetchRecommendation(token: string) {
    setIsAiLoading(true);
    setAiMessage(null);
    setRecommendation(null);

    try {
      const response = await fetch("/api/ai/recommendations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (!response.ok) {
        setAiMessage(data.error ?? "AI-рекомендации доступны в Premium-режиме");
        return;
      }

      setRecommendation(data as RecommendationPayload);
    } catch (error) {
      setAiMessage(error instanceof Error ? error.message : "Не удалось получить AI-рекомендации");
    } finally {
      setIsAiLoading(false);
    }
  }

  async function submitTest() {
    if (!test) return;

    setIsSubmitting(true);
    setMessage(null);

    try {
      const token = await getAccessToken();
      const response = await fetch("/api/tests/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          sessionId: test.sessionId,
          answers: test.questions.map((question) => ({
            questionId: question.id,
            selectedAnswer: answers[question.id] ?? ""
          }))
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Не удалось сохранить результат");
      }

      setResultPayload(data as TestResultPayload);
      await fetchRecommendation(token);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось завершить тест");
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetTest() {
    setTest(null);
    setAnswers({});
    setElapsedSeconds(0);
    setResultPayload(null);
    setRecommendation(null);
    setAiMessage(null);
    setMessage(null);
  }

  if (isCatalogLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-[520px] animate-pulse rounded-[2rem] bg-white shadow-xl shadow-slate-900/5" />
      </section>
    );
  }

  if (resultPayload && test) {
    const color = getResultColor(resultPayload.result.percentage);

    return (
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className={`mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-br ${color} p-6 text-white shadow-2xl sm:p-8`}>
          <div className="grid gap-6 lg:grid-cols-[1fr_300px] lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-black backdrop-blur">
                <PartyPopper className="h-4 w-4" /> Тест завершен
              </div>
              <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
                {resultPayload.result.percentage}%
              </h1>
              <p className="mt-4 text-lg font-bold text-white/90">
                Правильно: {resultPayload.result.correctCount} из {resultPayload.result.totalQuestions} · Время: {formatTimer(elapsedSeconds)}
              </p>
            </div>
            <div className="rounded-[1.5rem] bg-white/15 p-5 backdrop-blur">
              <Target className="mb-3 h-8 w-8" />
              <p className="font-bold text-white/80">Следующий шаг</p>
              <p className="mt-2 text-sm leading-6 text-white/80">Посмотрите ошибки ниже, затем создайте новый тест по слабой подтеме.</p>
              <button
                type="button"
                onClick={resetTest}
                className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2 text-sm font-black text-slate-950"
              >
                <RotateCcw className="h-4 w-4" /> Новый тест
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-slate-900/5">
              <h2 className="text-2xl font-black text-slate-950">Разбор ответов</h2>
              <p className="mt-2 text-slate-600">Зеленым отмечены правильные ответы, красным — ошибки.</p>
            </div>

            {test.questions.map((question, index) => {
              const review = resultByQuestionId.get(question.id);
              const isCorrect = Boolean(review?.isCorrect);

              return (
                <motion.article
                  key={question.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={cn(
                    "rounded-[2rem] border bg-white p-5 shadow-xl shadow-slate-900/5",
                    isCorrect ? "border-emerald-100" : "border-rose-100"
                  )}
                >
                  <div className="flex items-start gap-4">
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white", isCorrect ? "bg-emerald-500" : "bg-rose-500")}>
                      {isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-black leading-7 text-slate-950">{index + 1}. {question.prompt}</h3>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl bg-slate-50 p-4">
                          <p className="text-xs font-black uppercase tracking-wide text-slate-400">Ответ ученика</p>
                          <p className="mt-1 font-bold text-slate-700">{review?.selectedAnswer || "Нет ответа"}</p>
                        </div>
                        <div className="rounded-2xl bg-emerald-50 p-4">
                          <p className="text-xs font-black uppercase tracking-wide text-emerald-500">Правильный ответ</p>
                          <p className="mt-1 font-bold text-emerald-800">{review?.correctAnswer ?? "—"}</p>
                        </div>
                      </div>
                      {review?.explanation ? (
                        <p className="mt-4 rounded-2xl bg-blue-50 p-4 text-sm font-medium leading-6 text-blue-800">
                          {review.explanation}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>

          <aside className="h-fit space-y-5 lg:sticky lg:top-24">
            <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-slate-900/5">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-50 text-fuchsia-600">
                  <BrainCircuit className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-black text-slate-950">AI-рекомендации</h2>
                  <p className="text-sm font-bold text-slate-400">Premium-функция</p>
                </div>
              </div>

              {isAiLoading ? (
                <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm font-bold text-slate-600">
                  <Loader2 className="h-5 w-5 animate-spin" /> AI анализирует результат...
                </div>
              ) : recommendation ? (
                <div className="space-y-4">
                  <p className="whitespace-pre-line rounded-2xl bg-fuchsia-50 p-4 text-sm font-semibold leading-7 text-fuchsia-900">
                    {recommendation.recommendation}
                  </p>
                  {recommendation.summary?.weakAreas?.length ? (
                    <div>
                      <p className="mb-2 text-sm font-black text-slate-700">Слабые подтемы</p>
                      <div className="space-y-2">
                        {recommendation.summary.weakAreas.slice(0, 3).map((area) => (
                          <div key={area.subtopicTitle} className="rounded-2xl bg-slate-50 p-3 text-sm">
                            <p className="font-black text-slate-800">{area.subtopicTitle}</p>
                            <p className="font-bold text-slate-500">Точность {area.accuracy}% · ошибок {area.mistakes}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50 p-4 text-sm font-bold leading-6 text-amber-800">
                  {aiMessage ?? "AI-рекомендации появятся здесь после проверки Premium-доступа."}
                </div>
              )}
            </div>

            <Link href="/dashboard" className="flex items-center justify-center gap-2 rounded-3xl bg-slate-950 px-5 py-4 font-black text-white shadow-xl shadow-slate-900/15">
              <ArrowLeft className="h-5 w-5" /> В дашборд
            </Link>
          </aside>
        </div>
      </section>
    );
  }

  if (test) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="rounded-[2rem] bg-white p-5 shadow-xl shadow-slate-900/5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-black uppercase tracking-wide text-blue-600">{test.mode === "mixed" ? "Смешанный тест" : "Тест по подтеме"}</p>
                <h1 className="mt-1 text-3xl font-black text-slate-950">Решаем задачи</h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-black text-blue-700">
                  <Clock3 className="h-4 w-4" /> {formatTimer(elapsedSeconds)}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> {answeredCount}/{test.totalQuestions}
                </span>
              </div>
            </div>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-fuchsia-500" style={{ width: `${Math.round((answeredCount / test.totalQuestions) * 100)}%` }} />
            </div>
          </div>

          <div className="rounded-[2rem] bg-slate-950 p-5 text-white shadow-xl shadow-slate-900/15">
            <p className="font-black">Подсказка</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">Не спешите: можно пропустить вопрос и вернуться к нему перед завершением.</p>
          </div>
        </div>

        {message ? <p className="mb-6 rounded-3xl bg-amber-50 p-4 font-bold text-amber-800">{message}</p> : null}

        <div className="space-y-5">
          {test.questions.map((question, index) => {
            const options = getOptions(question);
            const currentAnswer = answers[question.id] ?? "";

            return (
              <motion.article
                key={question.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.025, 0.35) }}
                className="rounded-[2rem] bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-6"
              >
                <div className="mb-5 flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-fuchsia-500 text-lg font-black text-white">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-lg font-black leading-8 text-slate-950">{question.prompt}</p>
                    <p className="mt-1 text-sm font-bold text-slate-400">Сложность: {question.difficulty}/5</p>
                  </div>
                </div>

                {question.question_type === "single_choice" && options.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {options.map((option) => {
                      const isSelected = currentAnswer === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setAnswers((current) => ({ ...current, [question.id]: option }))}
                          className={cn(
                            "min-h-14 rounded-3xl border-2 px-4 py-3 text-left font-bold transition hover:-translate-y-0.5",
                            isSelected
                              ? "border-blue-500 bg-blue-50 text-blue-800 shadow-lg shadow-blue-500/10"
                              : "border-slate-100 bg-slate-50 text-slate-700 hover:border-blue-200 hover:bg-white"
                          )}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    value={currentAnswer}
                    onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                    className="w-full rounded-3xl border-2 border-slate-100 bg-slate-50 px-5 py-4 font-bold outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    placeholder="Введите ответ"
                  />
                )}
              </motion.article>
            );
          })}
        </div>

        <div className="sticky bottom-4 z-30 mt-8 rounded-[2rem] border border-white bg-white/90 p-4 shadow-2xl shadow-slate-900/10 backdrop-blur">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm font-bold text-slate-600">
              Отвечено {answeredCount} из {test.totalQuestions}. Пустые ответы будут засчитаны как ошибки.
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={resetTest}
                className="rounded-3xl border border-slate-200 bg-white px-5 py-3 font-black text-slate-700"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={submitTest}
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-950 px-6 py-3 font-black text-white shadow-xl shadow-slate-900/15 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                Завершить
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 p-6 text-white shadow-2xl shadow-blue-500/20 sm:p-8">
        <div className="max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-black backdrop-blur">
            <Sparkles className="h-4 w-4" /> Генератор тестов
          </div>
          <h1 className="text-4xl font-black tracking-tight sm:text-6xl">Выберите тему и начнем игру с числами</h1>
          <p className="mt-4 text-lg text-white/85">Можно тренировать одну подтему или собрать смешанный тест из 25 вопросов по всей теме.</p>
        </div>
      </div>

      {!isAuthenticated ? (
        <div className="mb-6 flex items-start gap-3 rounded-[2rem] bg-amber-50 p-5 text-amber-900">
          <AlertCircle className="mt-1 h-5 w-5 shrink-0" />
          <div>
            <p className="font-black">Нужен вход в аккаунт</p>
            <p className="mt-1 text-sm font-bold leading-6">Генерация тестов и сохранение прогресса работают после авторизации.</p>
            <Link href="/login" className="mt-3 inline-flex rounded-2xl bg-amber-200 px-4 py-2 text-sm font-black text-amber-950">Войти</Link>
          </div>
        </div>
      ) : null}

      {message ? <p className="mb-6 rounded-3xl bg-amber-50 p-4 font-bold text-amber-800">{message}</p> : null}

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <aside className="h-fit rounded-[2rem] bg-white p-6 shadow-xl shadow-slate-900/5 lg:sticky lg:top-24">
          <h2 className="text-2xl font-black text-slate-950">Настройки теста</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">Выберите режим, тему и подтему.</p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode("subtopic")}
              className={cn(
                "rounded-3xl border-2 p-4 text-left transition",
                mode === "subtopic" ? "border-blue-500 bg-blue-50" : "border-slate-100 bg-slate-50"
              )}
            >
              <Target className="mb-3 h-6 w-6 text-blue-600" />
              <p className="font-black text-slate-950">Одна подтема</p>
              <p className="mt-1 text-xs font-bold text-slate-500">Точно по выбранной подтеме</p>
            </button>
            <button
              type="button"
              onClick={() => setMode("mixed")}
              className={cn(
                "rounded-3xl border-2 p-4 text-left transition",
                mode === "mixed" ? "border-fuchsia-500 bg-fuchsia-50" : "border-slate-100 bg-slate-50"
              )}
            >
              <Shuffle className="mb-3 h-6 w-6 text-fuchsia-600" />
              <p className="font-black text-slate-950">Микс</p>
              <p className="mt-1 text-xs font-bold text-slate-500">25 вопросов по теме</p>
            </button>
          </div>

          <label className="mt-5 block text-sm font-black text-slate-700">
            Тема
            <select
              value={topicId}
              onChange={(event) => {
                const nextTopicId = event.target.value;
                const nextTopic = topics.find((topic) => topic.id === nextTopicId);
                setTopicId(nextTopicId);
                setSubtopicId(nextTopic?.subtopics[0]?.id ?? "");
              }}
              className="mt-2 w-full rounded-3xl border-2 border-slate-100 bg-slate-50 px-4 py-4 font-bold outline-none focus:border-blue-400 focus:bg-white"
            >
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>{topic.title}</option>
              ))}
            </select>
          </label>

          {mode === "subtopic" ? (
            <label className="mt-5 block text-sm font-black text-slate-700">
              Подтема
              <select
                value={subtopicId}
                onChange={(event) => setSubtopicId(event.target.value)}
                className="mt-2 w-full rounded-3xl border-2 border-slate-100 bg-slate-50 px-4 py-4 font-bold outline-none focus:border-blue-400 focus:bg-white"
              >
                {selectedTopic?.subtopics.map((subtopic) => (
                  <option key={subtopic.id} value={subtopic.id}>{subtopic.title}</option>
                ))}
              </select>
            </label>
          ) : (
            <div className="mt-5 rounded-3xl bg-fuchsia-50 p-4 text-sm font-bold leading-6 text-fuchsia-800">
              <Shuffle className="mb-2 h-5 w-5" /> Backend соберет ровно 25 случайных вопросов из всех подтем выбранной темы.
            </div>
          )}

          <button
            type="button"
            onClick={generateTest}
            disabled={isGenerating || !topicId || (mode === "subtopic" && !subtopicId)}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-3xl bg-slate-950 px-6 py-4 font-black text-white shadow-xl shadow-slate-900/15 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGenerating ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
            Создать тест
          </button>
        </aside>

        <div className="grid gap-5 md:grid-cols-2">
          {topics.map((topic, index) => (
            <motion.button
              key={topic.id}
              type="button"
              onClick={() => {
                setTopicId(topic.id);
                setSubtopicId(topic.subtopics[0]?.id ?? "");
              }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className={cn(
                "rounded-[2rem] border-2 bg-white p-6 text-left shadow-xl shadow-slate-900/5 transition hover:-translate-y-1",
                topic.id === topicId ? "border-blue-400 ring-4 ring-blue-100" : "border-white"
              )}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-fuchsia-500 text-xl text-white">
                  {index + 1}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">{topic.subtopics.length} подтем</span>
              </div>
              <h3 className="text-xl font-black text-slate-950">{topic.title}</h3>
              <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">{topic.description ?? "Выберите тему для математической тренировки."}</p>
            </motion.button>
          ))}

          <div className="rounded-[2rem] bg-gradient-to-br from-amber-300 to-orange-400 p-6 text-slate-950 shadow-xl shadow-orange-400/15">
            <Crown className="mb-4 h-8 w-8" />
            <h3 className="text-xl font-black">Premium без лимитов</h3>
            <p className="mt-2 text-sm font-bold leading-6 text-slate-800/80">Бесплатная версия ограничивает количество тестов в день. Premium открывает безлимит и AI-рекомендации.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
