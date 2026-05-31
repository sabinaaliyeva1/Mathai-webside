import { Database, FileUp, LockKeyhole } from "lucide-react";

export default function AdminPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
        <div className="mb-8 flex items-start gap-4">
          <span className="rounded-2xl bg-slate-950 p-3 text-white">
            <LockKeyhole className="h-6 w-6" />
          </span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">Админ-панель</p>
            <h1 className="mt-2 text-3xl font-black text-slate-950">Загрузка учебных материалов</h1>
            <p className="mt-3 max-w-2xl leading-7 text-slate-600">
              Для импорта тем, подтем и вопросов создан защищенный Route Handler: <code className="rounded bg-slate-100 px-2 py-1">/api/admin/import</code>.
              Доступ разрешается только пользователям с role = admin в таблице profiles.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl bg-slate-50 p-6">
            <FileUp className="mb-4 h-6 w-6 text-primary-700" />
            <h2 className="font-bold text-slate-950">Формат импорта</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              JSON: topics → subtopics → questions. Это позволит позже подключить UI-загрузчик или парсер учебника.
            </p>
          </div>
          <div className="rounded-3xl bg-slate-50 p-6">
            <Database className="mb-4 h-6 w-6 text-primary-700" />
            <h2 className="font-bold text-slate-950">Supabase SQL</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Полная схема таблиц, индексов, RLS и триггер профиля лежит в файле <code className="rounded bg-white px-2 py-1">supabase/schema.sql</code>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
