"use client";

import { motion } from "framer-motion";
import { BarChart3, BrainCircuit, Shuffle, Sparkles } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: Shuffle,
    title: "Смешанные задания",
    text: "Ровно 25 случайных вопросов из всех подтем выбранной темы."
  },
  {
    icon: BarChart3,
    title: "Прогресс",
    text: "Сохраняем процент, правильные ответы и историю прохождений."
  },
  {
    icon: BrainCircuit,
    title: "AI-рекомендации",
    text: "Premium-режим подсказывает слабые темы и следующий план занятий."
  }
];

export function LandingHero() {
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-24">
      <div className="flex flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-700"
        >
          <Sparkles className="h-4 w-4" />
          Генератор математических тестов на Next.js + Supabase + OpenAI
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.5 }}
          className="text-4xl font-black tracking-tight text-slate-950 sm:text-6xl"
        >
          Персональные тесты по математике для детей
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.5 }}
          className="mt-6 max-w-2xl text-lg leading-8 text-slate-600"
        >
          Администратор загружает темы, подтемы и базу вопросов, а ребенок тренируется по одной подтеме
          или получает смешанный тест по всей теме.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.5 }}
          className="mt-8 flex flex-col gap-3 sm:flex-row"
        >
          <Link href="/test" className={cn(buttonClasses, "bg-primary-600 text-white hover:bg-primary-700")}>
            Создать тест
          </Link>
          <Link href="/dashboard" className={cn(buttonClasses, "border border-slate-200 bg-white text-slate-900 hover:bg-slate-50")}>
            Смотреть прогресс
          </Link>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-soft"
      >
        <div className="rounded-[1.5rem] bg-slate-950 p-6 text-white">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-300">Тема</p>
              <h2 className="text-2xl font-bold">Натуральные числа</h2>
            </div>
            <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-sm text-emerald-200">25 вопросов</span>
          </div>

          <div className="space-y-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="rounded-2xl bg-white/10 p-4">
                  <div className="flex items-start gap-3">
                    <span className="rounded-xl bg-white/10 p-2">
                      <Icon className="h-5 w-5 text-primary-100" />
                    </span>
                    <div>
                      <h3 className="font-semibold">{feature.title}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-300">{feature.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
