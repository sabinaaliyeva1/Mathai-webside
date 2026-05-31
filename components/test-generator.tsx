"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Shuffle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CatalogTopic, GeneratedTest, PublicQuestion, TestMode } from "@/types/app";

type AnswersState = Record<string, string>;

type TestResult = {
  correctCount: number;
  totalQuestions: number;
  percentage: number;
};

function getOptions(question: PublicQuestion): string[] {
  return Array.isArray(question.options) ? question.options.map(String) : [];
}

export function TestGenerator() {
  const [topics, setTopics] = useState<CatalogTopic[]>([]);
  const [mode, setMode] = useState<TestMode>("subtopic");
  const [topicId, setTopicId] = useState("");
  const [subtopicId, setSubtopicId] = useState("");
  const [test, setTest] = useState<GeneratedTest | null>(null);
  const [answers, setAnswers] = useState<AnswersState>({});
  const [result, setResult] = useState<TestResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const selectedTopic = useMemo(
    () => topics.find((topic) => topic.id === topicId) ?? null,
    [topics, topicId]
  );

  useEffect(() => {
    async function loadCatalog() {
      const response = await fetch("/api/catalog");
      const data = await response.json();
      setTopics(data.topics ?? []);

      if (data.topics?.[0]) {
        setTopicId(data.topics[0].id);
        setSubtopicId(data.topics[0].subtopics?.[0]?.id ?? "");
      }
    }

    loadCatalog().catch(() => setMessage("Не удалось загрузить каталог тем"));
  }, []);

  async function getAccessToken(): Promise<string> {
    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session?.access_token) {
      throw new Error("Войдите в аккаунт, чтобы создавать тесты");
    }

    return data.session.access_token;
  }

  async function generateTest() {
    setIsLoading(true);
    setMessage(null);
    setResult(null);

    try {
      const token = await getAccessToken();
      const response = await fetch("/api/tests/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ mode, topicId, subtopicId })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Не удалось создать тест");
      }

      setTest(data);
      setAnswers({});
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось создать тест");
    } finally {
      setIsLoading(false);
    }
  }

  async function submitTest() {
    if (!test) {
      return;
    }

    setIsLoading(true);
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

      setResult(data.result);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось сохранить результат");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
      <aside className="h-fit rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
        <h1 className="text-2xl font-black text-slate-950">Генератор тестов</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Выберите одну подтему или смешанный режим по всей теме.
        </p>

        <div className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            Режим
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as TestMode)}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            >
              <option value="subtopic">Одна подтема</option>
              <option value="mixed">Смешанные задания по теме</option>
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Тема
            <select
              value={topicId}
              onChange={(event) => {
                const nextTopicId = event.target.value;
                const nextTopic = topics.find((topic) => topic.id === nextTopicId);
                setTopicId(nextTopicId);
                setSubtopicId(nextTopic?.subtopics?.[0]?.id ?? "");
              }}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            >
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>{topic.title}</option>
              ))}
            </select>
          </label>

          {mode === "subtopic" ? (
            <label className="block text-sm font-semibold text-slate-700">
              Подтема
              <select
                value={subtopicId}
                onChange={(event) => setSubtopicId(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              >
                {selectedTopic?.subtopics.map((subtopic) => (
                  <option key={subtopic.id} value={subtopic.id}>{subtopic.title}</option>
                ))}
              </select>
            </label>
          ) : (
            <div className="rounded-2xl bg-primary-50 p-4 text-sm leading-6 text-primary-700">
              <Shuffle className="mb-2 h-5 w-5" />
              Система соберет ровно 25 вопросов из всех подтем выбранной темы.
            </div>
          )}

          <Button onClick={generateTest} disabled={isLoading || !topicId || (mode === "subtopic" && !subtopicId)} className="w-full">
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Создать тест
          </Button>

          {message ? <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">{message}</p> : null}
        </div>
      </aside>

      <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
        {!test ? (
          <div className="flex min-h-[380px] items-center justify-center text-center text-slate-500">
            Выберите параметры и нажмите «Создать тест».
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">{test.mode === "mixed" ? "Смешанный тест" : "Тест по подтеме"}</p>
                <h2 className="text-2xl font-black text-slate-950">{test.totalQuestions} вопросов</h2>
              </div>
              {result ? (
                <div className="rounded-2xl bg-emerald-50 px-4 py-3 font-bold text-emerald-700">
                  {result.correctCount}/{result.totalQuestions} · {result.percentage}%
                </div>
              ) : null}
            </div>

            {test.questions.map((question, index) => {
              const options = getOptions(question);
              return (
                <article key={question.id} className="rounded-3xl border border-slate-200 p-5">
                  <p className="mb-4 font-bold text-slate-950">{index + 1}. {question.prompt}</p>

                  {question.question_type === "single_choice" && options.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {options.map((option) => (
                        <label key={option} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 p-3 hover:bg-slate-50">
                          <input
                            type="radio"
                            name={question.id}
                            value={option}
                            checked={answers[question.id] === option}
                            onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                          />
                          <span>{option}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <input
                      value={answers[question.id] ?? ""}
                      onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                      className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-primary-500 transition focus:ring-2"
                      placeholder="Введите ответ"
                    />
                  )}
                </article>
              );
            })}

            <Button onClick={submitTest} disabled={isLoading || Boolean(result)} className="w-full sm:w-auto">
              {result ? <CheckCircle2 className="mr-2 h-4 w-4" /> : null}
              {result ? "Результат сохранен" : "Завершить тест"}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
