import { NextResponse, type NextRequest } from "next/server";

import { ApiError, getErrorCode, getErrorMessage, getErrorStatus } from "@/lib/api/errors";
import { requireUser } from "@/lib/auth";
import { getCorrectAnswersByQuestionIds } from "@/lib/db/questions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { normalizeAnswer } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type SubmittedAnswer = {
  questionId: string;
  selectedAnswer: unknown;
};

type SubmitBody = {
  sessionId?: string;
  answers?: SubmittedAnswer[];
};

type TestSessionRow = {
  id: string;
  user_id: string;
  status: "started" | "completed" | "abandoned";
  total_questions: number;
  correct_count: number;
  percentage: number;
};

function stringifyAnswer(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }

  if (value === null || value === undefined) {
    return "";
  }

  return JSON.stringify(value).trim();
}

async function parseBody(request: NextRequest): Promise<SubmitBody> {
  try {
    return (await request.json()) as SubmitBody;
  } catch {
    throw new ApiError(400, "Invalid JSON body", "invalid_json");
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const supabase = createSupabaseAdminClient();
    const body = await parseBody(request);

    if (!body.sessionId || !Array.isArray(body.answers)) {
      throw new ApiError(400, "sessionId and answers are required", "invalid_submit_payload");
    }

    const sessionId = body.sessionId;

    const { data: sessionData, error: sessionError } = await supabase
      .from("test_sessions")
      .select("id, user_id, status, total_questions, correct_count, percentage")
      .eq("id", sessionId)
      .maybeSingle();

    if (sessionError) {
      throw sessionError;
    }

    if (!sessionData) {
      throw new ApiError(404, "Test session not found", "test_session_not_found");
    }

    const session = sessionData as TestSessionRow;

    if (session.user_id !== user.id) {
      throw new ApiError(403, "Forbidden", "forbidden");
    }

    if (session.status === "completed") {
      return NextResponse.json({
        alreadySubmitted: true,
        result: {
          correctCount: session.correct_count,
          totalQuestions: session.total_questions,
          percentage: Number(session.percentage)
        }
      });
    }

    const { data: issuedRows, error: issuedError } = await supabase
      .from("test_session_answers")
      .select("question_id")
      .eq("session_id", sessionId);

    if (issuedError) {
      throw issuedError;
    }

    const issuedQuestionIds = (issuedRows ?? []).map((row) => String(row.question_id));

    if (issuedQuestionIds.length === 0) {
      throw new ApiError(409, "Test session has no issued questions", "test_session_has_no_questions");
    }

    const issuedQuestionIdSet = new Set(issuedQuestionIds);
    const answersByQuestionId = new Map<string, string>();

    for (const answer of body.answers) {
      if (!answer?.questionId || !issuedQuestionIdSet.has(answer.questionId)) {
        throw new ApiError(400, "Submitted answers contain a question that does not belong to this session", "unknown_question_in_submission");
      }

      answersByQuestionId.set(answer.questionId, stringifyAnswer(answer.selectedAnswer));
    }

    const correctAnswersByQuestionId = await getCorrectAnswersByQuestionIds(supabase, issuedQuestionIds);
    let correctCount = 0;

    const answerRows = issuedQuestionIds.map((questionId) => {
      const selectedAnswer = answersByQuestionId.get(questionId) ?? "";
      const correctAnswer = correctAnswersByQuestionId.get(questionId);
      const isCorrect = Boolean(
        correctAnswer && normalizeAnswer(selectedAnswer) === normalizeAnswer(correctAnswer.correct_answer)
      );

      if (isCorrect) {
        correctCount += 1;
      }

      return {
        session_id: sessionId,
        question_id: questionId,
        selected_answer: selectedAnswer,
        is_correct: isCorrect
      };
    });

    const { error: upsertError } = await supabase
      .from("test_session_answers")
      .upsert(answerRows, { onConflict: "session_id,question_id" });

    if (upsertError) {
      throw upsertError;
    }

    const totalQuestions = issuedQuestionIds.length;
    const percentage = totalQuestions > 0
      ? Math.round((correctCount / totalQuestions) * 10000) / 100
      : 0;

    const finishedAt = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("test_sessions")
      .update({
        correct_count: correctCount,
        percentage,
        total_questions: totalQuestions,
        status: "completed",
        finished_at: finishedAt
      })
      .eq("id", sessionId);

    if (updateError) {
      throw updateError;
    }

    const questionResults = issuedQuestionIds.map((questionId) => {
      const correctAnswer = correctAnswersByQuestionId.get(questionId);
      const selectedAnswer = answersByQuestionId.get(questionId) ?? "";

      return {
        questionId,
        selectedAnswer,
        isCorrect: Boolean(correctAnswer && normalizeAnswer(selectedAnswer) === normalizeAnswer(correctAnswer.correct_answer)),
        correctAnswer: correctAnswer?.correct_answer ?? null,
        explanation: correctAnswer?.explanation ?? null
      };
    });

    return NextResponse.json({
      result: {
        correctCount,
        totalQuestions,
        percentage,
        finishedAt
      },
      questionResults
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: getErrorMessage(error, "Failed to submit test"),
        code: getErrorCode(error)
      },
      { status: getErrorStatus(error) }
    );
  }
}
