import { NextResponse, type NextRequest } from "next/server";

import { getErrorCode, getErrorMessage, getErrorStatus } from "@/lib/api/errors";
import { getAccountAccess, requireUser } from "@/lib/auth";
import { getFreeDailyTestLimit } from "@/lib/constants";
import { getQuestionsForTest } from "@/lib/db/questions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { TestMode } from "@/types/app";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type GenerateBody = {
  mode?: TestMode;
  topicId?: string;
  subtopicId?: string;
  questionCount?: number;
};

function startOfTodayUtc(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

async function parseBody(request: NextRequest): Promise<GenerateBody> {
  try {
    return (await request.json()) as GenerateBody;
  } catch {
    return {};
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const access = await getAccountAccess(user.id);
    const supabase = createSupabaseAdminClient();
    const body = await parseBody(request);

    if (body.mode !== "subtopic" && body.mode !== "mixed") {
      return NextResponse.json(
        { error: "Invalid test mode", code: "invalid_test_mode" },
        { status: 400 }
      );
    }

    if (!access.isPremium) {
      const { count, error: countError } = await supabase
        .from("test_sessions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", startOfTodayUtc());

      if (countError) {
        throw countError;
      }

      const limit = getFreeDailyTestLimit();

      if ((count ?? 0) >= limit) {
        return NextResponse.json(
          {
            error: "Достигнут дневной лимит бесплатных тестов. Оформите Premium, чтобы тренироваться без ограничений.",
            code: "free_daily_limit_reached",
            limit
          },
          { status: 402 }
        );
      }
    }

    const selection = await getQuestionsForTest({
      supabase,
      mode: body.mode,
      topicId: body.topicId,
      subtopicId: body.subtopicId,
      questionCount: body.questionCount
    });

    const { data: session, error: sessionError } = await supabase
      .from("test_sessions")
      .insert({
        user_id: user.id,
        topic_id: selection.topicId,
        subtopic_id: selection.subtopicId,
        mode: selection.mode,
        total_questions: selection.totalQuestions,
        correct_count: 0,
        percentage: 0,
        status: "started"
      })
      .select("id, created_at")
      .single();

    if (sessionError || !session) {
      throw sessionError ?? new Error("Failed to create test session");
    }

    const answerRows = selection.privateQuestions.map((question) => ({
      session_id: session.id,
      question_id: question.id,
      selected_answer: "",
      is_correct: false
    }));

    const { error: answersError } = await supabase
      .from("test_session_answers")
      .insert(answerRows);

    if (answersError) {
      await supabase.from("test_sessions").delete().eq("id", session.id);
      throw answersError;
    }

    return NextResponse.json({
      sessionId: session.id,
      createdAt: session.created_at,
      mode: selection.mode,
      topicId: selection.topicId,
      subtopicId: selection.subtopicId,
      totalQuestions: selection.totalQuestions,
      questions: selection.publicQuestions,
      access: {
        isPremium: access.isPremium,
        freeDailyLimit: access.isPremium ? null : getFreeDailyTestLimit()
      }
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: getErrorMessage(error, "Failed to generate test"),
        code: getErrorCode(error)
      },
      { status: getErrorStatus(error) }
    );
  }
}
