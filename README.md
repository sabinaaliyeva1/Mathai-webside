# Math Kids AI

Next.js 14 App Router + Tailwind CSS + Supabase Auth/Database + OpenAI API.

## Start

1. Copy `.env.example` to `.env.local` and fill Supabase/OpenAI keys.
2. Run `supabase/schema.sql` in Supabase SQL Editor.
3. Install dependencies: `npm install`.
4. Start dev server: `npm run dev`.

## Important routes

- `/test` — test generator UI.
- `/api/catalog` — topics and subtopics.
- `/api/test/generate` — creates subtopic or mixed test session.
- `/api/test/submit` — saves answers and result.
- `/api/admin/import` — admin-only JSON import.
- `/api/ai/recommendations` — Premium-only OpenAI recommendations.
