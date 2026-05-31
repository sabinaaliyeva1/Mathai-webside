"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, LockKeyhole, Mail, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace("/dashboard");
      }
    });
  }, [router]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        setMessage(error.message);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось войти");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="relative overflow-hidden px-4 py-10 sm:py-16">
      <div className="absolute left-1/2 top-8 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-300/30 blur-3xl" />
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_460px] lg:items-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="hidden lg:block"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-black text-fuchsia-700 shadow-sm">
            <Sparkles className="h-4 w-4" /> Добро пожаловать назад!
          </div>
          <h1 className="mt-6 text-5xl font-black tracking-tight text-slate-950">
            Продолжим тренировку и прокачаем математику 🚀
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
            Войди в аккаунт, чтобы создавать тесты, сохранять результаты и видеть прогресс по темам.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="rounded-[2rem] border border-white bg-white/90 p-6 shadow-2xl shadow-blue-500/10 backdrop-blur sm:p-8"
        >
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-blue-500 to-fuchsia-500 text-white shadow-lg shadow-blue-500/25">
              <LockKeyhole className="h-8 w-8" />
            </div>
            <h2 className="text-3xl font-black text-slate-950">Вход</h2>
            <p className="mt-2 text-sm font-medium text-slate-500">Введи email и пароль ученика</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block text-sm font-black text-slate-700">
              Email
              <span className="mt-2 flex items-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-100">
                <Mail className="h-5 w-5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full bg-transparent outline-none"
                  placeholder="child@example.com"
                />
              </span>
            </label>

            <label className="block text-sm font-black text-slate-700">
              Пароль
              <span className="mt-2 flex items-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-100">
                <LockKeyhole className="h-5 w-5 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full bg-transparent outline-none"
                  placeholder="Минимум 6 символов"
                />
              </span>
            </label>

            {message ? (
              <p className="rounded-3xl bg-amber-50 p-4 text-sm font-bold leading-6 text-amber-800">{message}</p>
            ) : null}

            <button
              type="submit"
              disabled={isLoading}
              className="group flex w-full items-center justify-center gap-2 rounded-3xl bg-slate-950 px-5 py-4 text-base font-black text-white shadow-xl shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Входим..." : "Войти"}
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm font-bold text-slate-500">
            Нет аккаунта?{" "}
            <Link href="/register" className="text-blue-600 hover:text-blue-700">
              Зарегистрироваться
            </Link>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
