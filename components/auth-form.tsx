"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthForm() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const result = isSignUp
        ? await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName
              }
            }
          })
        : await supabase.auth.signInWithPassword({ email, password });

      if (result.error) {
        setMessage(result.error.message);
        return;
      }

      router.push("/test");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось выполнить вход");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-black text-slate-950">{isSignUp ? "Регистрация" : "Вход"}</h1>
        <p className="mt-2 text-slate-600">Supabase Auth уже подключен к форме.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {isSignUp ? (
          <label className="block text-sm font-semibold text-slate-700">
            Имя ребенка
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-primary-500 transition focus:ring-2"
              placeholder="Али"
            />
          </label>
        ) : null}

        <label className="block text-sm font-semibold text-slate-700">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-primary-500 transition focus:ring-2"
            placeholder="child@example.com"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Пароль
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none ring-primary-500 transition focus:ring-2"
            placeholder="Минимум 6 символов"
          />
        </label>

        {message ? <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">{message}</p> : null}

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? "Подождите..." : isSignUp ? "Создать аккаунт" : "Войти"}
        </Button>
      </form>

      <button
        type="button"
        onClick={() => setIsSignUp((value) => !value)}
        className="mt-6 w-full text-center text-sm font-semibold text-primary-700 hover:text-primary-800"
      >
        {isSignUp ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Зарегистрироваться"}
      </button>
    </div>
  );
}
