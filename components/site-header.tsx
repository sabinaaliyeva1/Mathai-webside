import { Calculator, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-950">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-600 text-white">
            <Calculator className="h-5 w-5" />
          </span>
          Math Kids AI
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <Link href="/test" className="hover:text-slate-950">Тесты</Link>
          <Link href="/dashboard" className="hover:text-slate-950">Прогресс</Link>
          <Link href="/admin" className="hover:text-slate-950">Админ</Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/login" className="hidden text-sm font-semibold text-slate-700 hover:text-slate-950 sm:inline-flex">
            Войти
          </Link>
          <Link href="/login" className={cn(buttonClasses, "bg-slate-950 px-4 py-2 text-white hover:bg-slate-800")}>
            <ShieldCheck className="mr-2 h-4 w-4" />
            Начать
          </Link>
        </div>
      </div>
    </header>
  );
}
