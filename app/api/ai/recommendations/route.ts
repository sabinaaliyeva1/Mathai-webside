import { NextResponse, type NextRequest } from "next/server";
import OpenAI from "openai";

import { ApiError, getErrorCode, getErrorMessage, getErrorStatus } from "@/lib/api/errors";
import { getAccountAccess, requireUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type SessionRow = {
  id: string;
  topic_id: string | null;
  subtopic_id: string | null;
  mode: "subtopic" | "mixed";
  correct_count: number;
  total_questions: number;
  percentage: number;
  finished_at: string | null;
};

type AnswerRow = {
  session_id: string;
  question_id: string;
  is_correct: boolean;
};

type QuestionRow = {
  id: string;
  subtopic_id: string;
};

type SubtopicRow = {
  id: string;
  topic_id: string;
  title: string;
};

type TopicRow = {
  id: string;
  title: string;
};

type WeakArea = {
  topicId: string;
  topicTitle: string;
  subtopicId: string;
  subtopicTitle: string;
  totalAnswers: number;
  correctAnswers: number;
  accuracy: number;
  mistakes: number;
};

function roundPercent(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildWeakAreas(
  answers: AnswerRow[],
  questionsById: Map<string, QuestionRow>,
  subtopicsById: Map<string, SubtopicRow>,
  topicsById: Map<string, TopicRow>
): WeakArea[] {
  const grouped = new Map<string, WeakArea>();

  for (const answer of answers) {
    const question = questionsById.get(answer.question_id);

    if (!question) {
      continue;
    }

    const subtopic = subtopicsById.get(question.subtopic_id);

    if (!subtopic) {
      continue;
    }

    const topic = topicsById.get(subtopic.topic_id);
    const current = grouped.get(subtopic.id) ?? {
      topicId: subtopic.topic_id,
      topicTitle: topic?.title ?? "Без темы",
      subtopicId: subtopic.id,
      subtopicTitle: subtopic.title,
      totalAnswers: 0,
      correctAnswers: 0,
      accuracy: 0,
      mistakes: 0
    };

    current.totalAnswers += 1;

    if (answer.is_correct) {
      current.correctAnswers += 1;
    } else {
      current.mistakes += 1;
    }

    current.accuracy = current.totalAnswers > 0
      ? roundPercent((current.correctAnswers / current.totalAnswers) * 100)
      : 0;

    grouped.set(subtopic.id, current);
  }

  return Array.from(grouped.values())
    .filter((area) => area.totalAnswers > 0)
    .sort((first, second) => {
      if (first.accuracy !== second.accuracy) {
        return first.accuracy - second.accuracy;
      }

      return second.mistakes - first.mistakes;
    })
    .slice(0, 8);
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const access = await getAccountAccess(user.id);

    if (!access.isPremium) {
      throw new ApiError(403, "AI-рекомендации доступны только в Premium", "premium_required");
    }

    const supabase = createSupabaseAdminClient();
    const { data: sessionsData, error: sessionsError } = await supabase
      .from("test_sessions")
      .select("id, topic_id, subtopic_id, mode, correct_count, total_questions, percentage, finished_at")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .order("finished_at", { ascending: false })
      .limit(30);

    if (sessionsError) {
      throw sessionsError;
    }

    const sessions = (sessionsData ?? []) as SessionRow[];

    if (sessions.length === 0) {
      return NextResponse.json({
        recommendation: "Пока нет завершенных тестов. Пройдите 2–3 теста, и я смогу определить слабые темы и составить персональный план.",
        summary: {
          completedTests: 0,
          averagePercentage: 0,
          weakAreas: []
        }
      });
    }

    const sessionIds = sessions.map((session) => session.id);
    const { data: answersData, error: answersError } = await supabase
      .from("test_session_answers")
      .select("session_id, question_id, is_correct")
      .in("session_id", sessionIds)
      .limit(1500);

    if (answersError) {
      throw answersError;
    }

    const answers = (answersData ?? []) as AnswerRow[];
    const questionIds = Array.from(new Set(answers.map((answer) => answer.question_id)));

    const { data: questionsData, error: questionsError } = questionIds.length > 0
      ? await supabase
          .from("questions")
          .select("id, subtopic_id")
          .in("id", questionIds)
      : { data: [], error: null };

    if (questionsError) {
      throw questionsError;
    }

    const questions = (questionsData ?? []) as QuestionRow[];
    const subtopicIds = Array.from(new Set(questions.map((question) => question.subtopic_id)));

    const { data: subtopicsData, error: subtopicsError } = subtopicIds.length > 0
      ? await supabase
          .from("subtopics")
          .select("id, topic_id, title")
          .in("id", subtopicIds)
      : { data: [], error: null };

    if (subtopicsError) {
      throw subtopicsError;
    }

    const subtopics = (subtopicsData ?? []) as SubtopicRow[];
    const topicIds = Array.from(new Set(subtopics.map((subtopic) => subtopic.topic_id)));

    const { data: topicsData, error: topicsError } = topicIds.length > 0
      ? await supabase
          .from("topics")
          .select("id, title")
          .in("id", topicIds)
      : { data: [], error: null };

    if (topicsError) {
      throw topicsError;
    }

    const topics = (topicsData ?? []) as TopicRow[];
    const questionsById = new Map(questions.map((question) => [question.id, question]));
    const subtopicsById = new Map(subtopics.map((subtopic) => [subtopic.id, subtopic]));
    const topicsById = new Map(topics.map((topic) => [topic.id, topic]));
    const weakAreas = buildWeakAreas(answers, questionsById, subtopicsById, topicsById);

    const totalCorrect = sessions.reduce((sum, session) => sum + Number(session.correct_count ?? 0), 0);
    const totalQuestions = sessions.reduce((sum, session) => sum + Number(session.total_questions ?? 0), 0);
    const averagePercentage = totalQuestions > 0
      ? roundPercent((totalCorrect / totalQuestions) * 100)
      : 0;

    if (!process.env.OPENAI_API_KEY) {
      throw new ApiError(503, "OPENAI_API_KEY is not configured", "openai_not_configured");
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      maxRetries: 2,
      timeout: 20000
    });

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.35,
      messages: [
        {
          role: "system",
          content: [
            "Ты опытный детский методист по математике.",
            "Пиши по-русски, дружелюбно, конкретно и без сложных терминов.",
            "Твоя задача — определить слабые темы ученика и дать понятный план занятий на 7 дней.",
            "Не выдумывай результаты: опирайся только на переданную статистику."
          ].join(" ")
        },
        {
          role: "user",
          content: JSON.stringify({
            completedTests: sessions.length,
            averagePercentage,
            recentSessions: sessions.slice(0, 10).map((session) => ({
              mode: session.mode,
              correctCount: session.correct_count,
              totalQuestions: session.total_questions,
              percentage: Number(session.percentage),
              finishedAt: session.finished_at
            })),
            weakAreas
          })
        }
      ]
    });

    return NextResponse.json({
      recommendation: completion.choices[0]?.message.content ?? "Недостаточно данных для персональной рекомендации.",
      summary: {
        completedTests: sessions.length,
        averagePercentage,
        weakAreas
      }
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: getErrorMessage(error, "Failed to create recommendations"),
        code: getErrorCode(error)
      },
      { status: getErrorStatus(error) }
    );
  }
}
