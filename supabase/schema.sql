-- Supabase schema for Math Kids AI
-- Run in Supabase SQL Editor after enabling Auth.

create extension if not exists pgcrypto;

create type public.user_role as enum ('student', 'parent', 'admin');
create type public.test_mode as enum ('subtopic', 'mixed');
create type public.test_status as enum ('started', 'completed', 'abandoned');
create type public.question_type as enum ('single_choice', 'text');
create type public.subscription_plan as enum ('free', 'premium');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role public.user_role not null default 'student',
  premium_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subtopics (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  title text not null,
  slug text not null,
  description text,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (topic_id, slug)
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  subtopic_id uuid not null references public.subtopics(id) on delete cascade,
  prompt text not null,
  question_type public.question_type not null default 'single_choice',
  options jsonb not null default '[]'::jsonb,
  correct_answer text not null,
  explanation text,
  difficulty integer not null default 1 check (difficulty between 1 and 5),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.test_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  subtopic_id uuid references public.subtopics(id) on delete set null,
  mode public.test_mode not null,
  total_questions integer not null default 0,
  correct_count integer not null default 0,
  percentage numeric(5,2) not null default 0,
  status public.test_status not null default 'started',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.test_session_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.test_sessions(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_answer text not null,
  is_correct boolean not null default false,
  created_at timestamptz not null default now(),
  unique (session_id, question_id)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan public.subscription_plan not null default 'free',
  status public.subscription_status not null default 'active',
  provider text,
  provider_customer_id text,
  provider_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.daily_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  tests_created integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, usage_date)
);

create index profiles_role_idx on public.profiles(role);
create index topics_order_idx on public.topics(order_index);
create index subtopics_topic_id_idx on public.subtopics(topic_id);
create index questions_subtopic_id_idx on public.questions(subtopic_id);
create index questions_active_idx on public.questions(is_active);
create index test_sessions_user_created_idx on public.test_sessions(user_id, created_at desc);
create index test_sessions_topic_idx on public.test_sessions(topic_id);
create index test_session_answers_session_idx on public.test_session_answers(session_id);
create index subscriptions_user_status_idx on public.subscriptions(user_id, status);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger topics_set_updated_at
before update on public.topics
for each row execute function public.set_updated_at();

create trigger subtopics_set_updated_at
before update on public.subtopics
for each row execute function public.set_updated_at();

create trigger questions_set_updated_at
before update on public.questions
for each row execute function public.set_updated_at();

create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

create trigger daily_usage_set_updated_at
before update on public.daily_usage
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;

  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'active')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();


create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.topics enable row level security;
alter table public.subtopics enable row level security;
alter table public.questions enable row level security;
alter table public.test_sessions enable row level security;
alter table public.test_session_answers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.daily_usage enable row level security;

create policy "profiles_select_own" on public.profiles
for select to authenticated
using (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id and role <> 'admin');

create policy "profiles_admin_all" on public.profiles
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "topics_public_select" on public.topics
for select to anon, authenticated
using (true);

create policy "topics_admin_all" on public.topics
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "subtopics_public_select" on public.subtopics
for select to anon, authenticated
using (true);

create policy "subtopics_admin_all" on public.subtopics
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "questions_admin_all" on public.questions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "test_sessions_select_own" on public.test_sessions
for select to authenticated
using (auth.uid() = user_id);

create policy "test_sessions_insert_own" on public.test_sessions
for insert to authenticated
with check (auth.uid() = user_id);

create policy "test_sessions_update_own" on public.test_sessions
for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "test_sessions_admin_all" on public.test_sessions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "test_answers_select_own" on public.test_session_answers
for select to authenticated
using (
  exists (
    select 1 from public.test_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

create policy "test_answers_insert_own" on public.test_session_answers
for insert to authenticated
with check (
  exists (
    select 1 from public.test_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

create policy "test_answers_update_own" on public.test_session_answers
for update to authenticated
using (
  exists (
    select 1 from public.test_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.test_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  )
);

create policy "subscriptions_select_own" on public.subscriptions
for select to authenticated
using (auth.uid() = user_id);

create policy "subscriptions_admin_all" on public.subscriptions
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "daily_usage_select_own" on public.daily_usage
for select to authenticated
using (auth.uid() = user_id);

create policy "daily_usage_insert_own" on public.daily_usage
for insert to authenticated
with check (auth.uid() = user_id);

create policy "daily_usage_update_own" on public.daily_usage
for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- After creating your personal account, make it admin manually:
-- update public.profiles set role = 'admin' where email = 'your-email@example.com';
