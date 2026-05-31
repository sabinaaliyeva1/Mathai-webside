"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Baby, LockKeyhole, Mail, PartyPopper, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage(null);
    setIsSuccess(false);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName
          }
        }
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setIsSuccess(true);
      setMessage("Аккаунт создан! Проверьте email и подтвердите регистрацию, если подтверждение включено в Supabase.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось создать аккаунт");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="relative overflow-hidden px-4 py-10 sm:py-16">
      <div className="absolute right-10 top-10 -z-10 h-72 w-72 rounded-full bg-fuchsia-300/30 blur-3xl" />
      <div className="absolute bottom-10 left-10 -z-10 h-72 w-72 rounded-full bg-emerald-300/25 blur-3xl" />

      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[460px_1fr] lg:items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="rounded-[2rem] border border-white bg-white/90 p-6 shadow-2xl shadow-fuchsia-500/10 backdrop-blur sm:p-8"
        >
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[1.5rem] bg-gradient-to-br from-emerald-400 to-blue-500 text-white shadow-lg shadow-emerald-500/25">
              <Baby className="h-8 w-8" />
            </div>
            <h2 className="text-3xl font-black text-slate-950">Регистрация</h2>
            <p className="mt-2 text-sm font-medium text-slate-500">Создай аккаунт ученика за минуту</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <label className="block text-sm font-black text-slate-700">
              Имя ученика
              <span className="mt-2 flex items-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-emerald-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-100">
                <UserRound className="h-5 w-5 text-slate-400" />
                <input
                  required
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="w-full bg-transparent outline-none"
                  placeholder="Например, Али"
                />
              </span>
            </label>

            <label className="block text-sm font-black text-slate-700">
              Email
              <span className="mt-2 flex items-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-emerald-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-100">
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
              <span className="mt-2 flex items-center gap-3 rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-emerald-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-100">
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
              <p className={`rounded-3xl p-4 text-sm font-bold leading-6 ${isSuccess ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
                {message}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isLoading}
              className="group flex w-full items-center justify-center gap-2 rounded-3xl bg-gradient-to-r from-emerald-500 to-blue-600 px-5 py-4 text-base font-black text-white shadow-xl shadow-blue-500/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Создаем..." : "Создать аккаунт"}
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm font-bold text-slate-500">
            Уже есть аккаунт?{" "}
            <Link href="/login" className="text-blue-600 hover:text-blue-700">
              Войти
            </Link>
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="hidden lg:block"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-black text-emerald-700 shadow-sm">
            <PartyPopper className="h-4 w-4" /> Первый шаг к уверенной математике
          </div>
          <h1 className="mt-6 text-5xl font-black tracking-tight text-slate-950">
            Яркие тесты, понятный прогресс и AI-подсказки 🌟
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
            После регистрации ученик сможет выбирать подтемы, проходить смешанные тесты и сохранять результаты в Supabase.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
