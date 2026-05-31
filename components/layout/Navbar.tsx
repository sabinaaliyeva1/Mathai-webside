"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Calculator, Crown, LogOut, Menu, Sparkles, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type AuthState = {
  email: string | null;
  isLoading: boolean;
};

const navItems = [
  { href: "/dashboard", label: "Кабинет" },
  { href: "/test", label: "Тесты" },
  { href: "/admin", label: "Админ" }
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [auth, setAuth] = useState<AuthState>({ email: null, isLoading: true });

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    supabase.auth.getSession().then(({ data }) => {
      setAuth({ email: data.session?.user.email ?? null, isLoading: false });
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuth({ email: session?.user.email ?? null, isLoading: false });
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    setAuth({ email: null, isLoading: false });
    router.push("/login");
    router.refresh();
  }

  const isAuthenticated = Boolean(auth.email);

  return (
    <header className="sticky top-0 z-50 border-b border-white/70 bg-white/85 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <motion.span
            whileHover={{ rotate: -8, scale: 1.05 }}
            className="flex h-12 w-12 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-500 via-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-blue-500/25"
          >
            <Calculator className="h-6 w-6" />
          </motion.span>
          <span className="leading-tight">
            <span className="block text-lg font-black tracking-tight text-slate-950">Math Kids</span>
            <span className="flex items-center gap-1 text-xs font-bold text-fuchsia-600">
              <Sparkles className="h-3 w-3" /> AI тренер
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white p-1 shadow-sm md:flex">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-bold transition",
                  isActive ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {auth.isLoading ? (
            <div className="h-10 w-36 animate-pulse rounded-full bg-slate-100" />
          ) : isAuthenticated ? (
            <>
              <Link
                href="/dashboard"
                className="flex max-w-[220px] items-center gap-2 truncate rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700"
                title={auth.email ?? undefined}
              >
                <UserRound className="h-4 w-4 shrink-0" />
                <span className="truncate">{auth.email}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
                aria-label="Выйти"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950">
                Войти
              </Link>
              <Link href="/register" className="rounded-full bg-slate-950 px-5 py-2.5 text-sm font-black text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-slate-800">
                Начать
              </Link>
            </>
          )}
          <Link href="/dashboard" className="flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-4 py-2 text-sm font-black text-slate-950 shadow-lg shadow-orange-400/20">
            <Crown className="h-4 w-4" /> Premium
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((value) => !value)}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm md:hidden"
          aria-label="Открыть меню"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isOpen ? (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-t border-slate-100 bg-white px-4 py-4 shadow-xl md:hidden"
        >
          <div className="space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block rounded-2xl px-4 py-3 text-base font-bold",
                  pathname === item.href ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-700"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 rounded-3xl bg-gradient-to-br from-blue-50 to-fuchsia-50 p-4">
            {auth.isLoading ? (
              <p className="text-sm font-bold text-slate-500">Проверяем вход...</p>
            ) : isAuthenticated ? (
              <div className="space-y-3">
                <p className="truncate text-sm font-bold text-slate-700">Вы вошли как {auth.email}</p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-black text-rose-600 shadow-sm"
                >
                  Выйти
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link href="/login" className="rounded-2xl bg-white px-4 py-3 text-center text-sm font-black text-slate-700 shadow-sm">
                  Войти
                </Link>
                <Link href="/register" className="rounded-2xl bg-slate-950 px-4 py-3 text-center text-sm font-black text-white shadow-sm">
                  Регистрация
                </Link>
              </div>
            )}
          </div>
        </motion.div>
      ) : null}
    </header>
  );
}
