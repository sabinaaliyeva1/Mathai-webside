"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, BookOpenCheck, BrainCircuit, Crown, LockKeyhole, Play, Sparkles, Star, Trophy } from "lucide-react";
import Link from "next/link";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CatalogTopic } from "@/types/app";

type Profile = {
  full_name: string | null;
  premium_until: string | null;
  role: "student" | "parent" | "admin";
};

type TestSession = {
  id: string;
  topic_id: string | null;
  correct_count: number;
  total_questions: number;
  percentage: number;
  status: "started" | "completed" | "abandoned";
  finished_at: string | null;
};

type TopicStat = {
  attempts: number;
  correct: number;
  total: number;
  percent: number;
};

function getLevel(percent: number) {
  if (percent >= 90) return { label: "Суперзвезда", color: "from-amber-300 to-orange-400", emoji: "🏆" };
  if (percent >= 70) return { label: "Уверенно", color: "from-emerald-300 to-teal-500", emoji: "⭐" };
  if (percent >= 40) return { label: "Тренируем", color: "from-blue-300 to-indigo-500", emoji: "💪" };
  return { label: "Нужно начать", color: "from-slate-200 to-slate-300", emoji: "🚀" };
}

export default function DashboardPage() {
  const [topics, setTopics] = useState<CatalogTopic[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessions, setSessions] = useState<TestSession[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      setIsLoading(true);
      setMessage(null);

      try {
        const supabase = createSupabaseBrowserClient();
        const { data: authData } = await supabase.auth.getSession();

        if (!authData.session) {
          setIsAuthenticated(false);
          return;
        }

        setIsAuthenticated(true);
        const token = authData.session.access_token;

        const [catalogResponse, profileResult, sessionsResult] = await Promise.all([
          fetch("/api/catalog", {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }),
          supabase
            .from("profiles")
            .select("full_name, premium_until, role")
            .eq("id", authData.session.user.id)
            .maybeSingle(),
          supabase
            .from("test_sessions")
            .select("id, topic_id, correct_count, total_questions, percentage, status, finished_at")
            .eq("status", "completed")
            .order("finished_at", { ascending: false })
            .limit(50)
        ]);

        const catalog = await catalogResponse.json();

        if (!catalogResponse.ok) {
          throw new Error(catalog.error ?? "Не удалось загрузить темы");
        }

        if (profileResult.error) {
          throw profileResult.error;
        }

        if (sessionsResult.error) {
          throw sessionsResult.error;
        }

        setTopics(catalog.topics ?? []);
        setProfile((profileResult.data as Profile | null) ?? null);
        setSessions((sessionsResult.data as TestSession[] | null) ?? []);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Не удалось загрузить дашборд");
      } finally {
        setIsLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const statsByTopic = useMemo(() => {
    const map = new Map<string, TopicStat>();

    for (const session of sessions) {
      if (!session.topic_id) continue;
      const current = map.get(session.topic_id) ?? { attempts: 0, correct: 0, total: 0, percent: 0 };
      current.attempts += 1;
      current.correct += Number(session.correct_count ?? 0);
      current.total += Number(session.total_questions ?? 0);
      current.percent = current.total > 0 ? Math.round((current.correct / current.total) * 100) : 0;
      map.set(session.topic_id, current);
    }

    return map;
  }, [sessions]);

  const totalQuestions = sessions.reduce((sum, session) => sum + Number(session.total_questions ?? 0), 0);
  const totalCorrect = sessions.reduce((sum, session) => sum + Number(session.correct_count ?? 0), 0);
  const averagePercent = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const isPremium = profile?.role === "admin" || Boolean(profile?.premium_until && profile.premium_until > new Date().toISOString());

  if (isLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-40 animate-pulse rounded-[2rem] bg-white shadow-sm" />
          ))}
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-[2rem] border border-white bg-white p-8 shadow-2xl shadow-blue-500/10">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[1.5rem] bg-blue-50 text-blue-600">
            <LockKeyhole className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-black text-slate-950">Войдите в аккаунт</h1>
          <p className="mt-3 leading-7 text-slate-600">Дашборд показывает личный прогресс ученика, поэтому сначала нужно авторизоваться.</p>
          <Link href="/login" className="mt-6 inline-flex rounded-3xl bg-slate-950 px-6 py-3 font-black text-white shadow-xl shadow-slate-900/15">
            Войти
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-600 via-indigo-600 to-fuchsia-600 p-6 text-white shadow-2xl shadow-blue-500/20 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-center">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-black backdrop-blur"
            >
              <Sparkles className="h-4 w-4" /> Кабинет ученика
            </motion.div>
            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
              Привет{profile?.full_name ? `, ${profile.full_name}` : ""}! Готовы к новым победам?
            </h1>
            <p className="mt-4 max-w-2xl text-white/80">
              Выбирайте тему, проходите тесты и наблюдайте, как растет уверенность в математике.
            </p>
          </div>

          <div className="rounded-[1.5rem] bg-white/15 p-5 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white/80">Средний результат</span>
              <Trophy className="h-6 w-6 text-amber-200" />
            </div>
            <div className="mt-3 text-5xl font-black">{averagePercent}%</div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-amber-300" style={{ width: `${averagePercent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {message ? <p className="mb-6 rounded-3xl bg-amber-50 p-4 font-bold text-amber-800">{message}</p> : null}

      <div className="mb-8 grid gap-5 md:grid-cols-3">
        <motion.article whileHover={{ y: -4 }} className="rounded-[2rem] bg-white p-6 shadow-xl shadow-slate-900/5">
          <BarChart3 className="mb-4 h-8 w-8 text-blue-600" />
          <p className="text-sm font-black uppercase tracking-wide text-slate-400">Тестов пройдено</p>
          <p className="mt-2 text-4xl font-black text-slate-950">{sessions.length}</p>
        </motion.article>
        <motion.article whileHover={{ y: -4 }} className="rounded-[2rem] bg-white p-6 shadow-xl shadow-slate-900/5">
          <BookOpenCheck className="mb-4 h-8 w-8 text-emerald-600" />
          <p className="text-sm font-black uppercase tracking-wide text-slate-400">Вопросов решено</p>
          <p className="mt-2 text-4xl font-black text-slate-950">{totalQuestions}</p>
        </motion.article>
        <motion.article whileHover={{ y: -4 }} className="rounded-[2rem] bg-gradient-to-br from-amber-300 to-orange-400 p-6 text-slate-950 shadow-xl shadow-orange-400/15">
          <Crown className="mb-4 h-8 w-8" />
          <p className="text-sm font-black uppercase tracking-wide text-slate-700/70">Статус</p>
          <p className="mt-2 text-3xl font-black">{isPremium ? "Premium" : "Free"}</p>
          {!isPremium ? <button className="mt-4 rounded-2xl bg-white px-4 py-2 text-sm font-black shadow-sm">Перейти на Premium</button> : null}
        </motion.article>
      </div>

      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-blue-600">Темы</p>
          <h2 className="text-3xl font-black text-slate-950">Выберите, что тренировать</h2>
        </div>
        <Link href="/test" className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-950 px-5 py-3 font-black text-white shadow-xl shadow-slate-900/15">
          <Play className="h-5 w-5" /> Начать тест
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {topics.map((topic, index) => {
          const stat = statsByTopic.get(topic.id) ?? { attempts: 0, correct: 0, total: 0, percent: 0 };
          const level = getLevel(stat.percent);

          return (
            <motion.article
              key={topic.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className="overflow-hidden rounded-[2rem] bg-white shadow-xl shadow-slate-900/5"
            >
              <div className={`h-3 bg-gradient-to-r ${level.color}`} />
              <div className="p-6">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-black text-slate-950">{topic.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">{topic.description ?? "Тренировка по теме и ее подтемам."}</p>
                  </div>
                  <span className="text-3xl">{level.emoji}</span>
                </div>

                <div className="mb-3 flex items-center justify-between text-sm font-black">
                  <span className="text-slate-500">Прогресс</span>
                  <span className="text-slate-950">{stat.percent}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full bg-gradient-to-r ${level.color}`} style={{ width: `${stat.percent}%` }} />
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
                    {topic.subtopics.length} подтем · {stat.attempts} попыток
                  </span>
                  <Link href={`/test?topicId=${topic.id}`} className="rounded-full bg-blue-50 px-4 py-2 text-sm font-black text-blue-700 hover:bg-blue-100">
                    Тренировать
                  </Link>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      <div className="mt-8 rounded-[2rem] bg-white p-6 shadow-xl shadow-slate-900/5">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-50 text-fuchsia-600">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-950">AI-рекомендации</h2>
            <p className="mt-2 leading-7 text-slate-600">
              После завершения теста Premium-ученики получают разбор слабых тем и план занятий на 7 дней.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Слабые подтемы", "План на неделю", "Разбор ошибок"].map((item) => (
                <span key={item} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
                  <Star className="h-3 w-3 text-amber-500" /> {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
