import { randomInt } from "crypto";

import { ApiError } from "@/lib/api/errors";
import {
  MIXED_TEST_QUESTION_COUNT,
  SUBTOPIC_TEST_DEFAULT_QUESTION_COUNT,
  SUBTOPIC_TEST_MAX_QUESTION_COUNT
} from "@/lib/constants";
import type { PublicQuestion, QuestionType, TestMode } from "@/types/app";
import type { TypedSupabaseClient } from "@/types/supabase-client";

export type DbQuestionWithAnswer = PublicQuestion & {
  correct_answer: string;
  explanation: string | null;
};

type DbSubtopic = {
  id: string;
  topic_id: string;
};

type GenerateQuestionSelectionInput = {
  supabase: TypedSupabaseClient;
  mode: TestMode;
  topicId?: string | null;
  subtopicId?: string | null;
  questionCount?: number | null;
};

export type QuestionSelection = {
  mode: TestMode;
  topicId: string;
  subtopicId: string | null;
  totalQuestions: number;
  publicQuestions: PublicQuestion[];
  privateQuestions: DbQuestionWithAnswer[];
};

function shuffleSecure<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function sanitizeQuestion(question: DbQuestionWithAnswer): PublicQuestion {
  return {
    id: question.id,
    subtopic_id: question.subtopic_id,
    prompt: question.prompt,
    question_type: question.question_type,
    options: question.options,
    difficulty: question.difficulty
  };
}

function normalizeSubtopicQuestionCount(questionCount?: number | null): number {
  if (questionCount === undefined || questionCount === null) {
    return SUBTOPIC_TEST_DEFAULT_QUESTION_COUNT;
  }

  if (!Number.isFinite(questionCount)) {
    throw new ApiError(400, "questionCount must be a number", "invalid_question_count");
  }

  return Math.min(
    Math.max(Math.trunc(questionCount), 1),
    SUBTOPIC_TEST_MAX_QUESTION_COUNT
  );
}

async function getSubtopicById(supabase: TypedSupabaseClient, subtopicId: string): Promise<DbSubtopic> {
  const { data, error } = await supabase
    .from("subtopics")
    .select("id, topic_id")
    .eq("id", subtopicId)
    .maybeSingle();

  if (error) {
    throw new ApiError(500, error.message, "subtopic_lookup_failed");
  }

  if (!data) {
    throw new ApiError(404, "Subtopic not found", "subtopic_not_found");
  }

  return data as DbSubtopic;
}

async function getSubtopicIdsByTopicId(supabase: TypedSupabaseClient, topicId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("subtopics")
    .select("id")
    .eq("topic_id", topicId);

  if (error) {
    throw new ApiError(500, error.message, "subtopics_lookup_failed");
  }

  const subtopicIds = (data ?? []).map((subtopic) => String(subtopic.id));

  if (subtopicIds.length === 0) {
    throw new ApiError(404, "Topic has no subtopics", "topic_has_no_subtopics");
  }

  return subtopicIds;
}

async function getActiveQuestionsBySubtopicIds(
  supabase: TypedSupabaseClient,
  subtopicIds: string[]
): Promise<DbQuestionWithAnswer[]> {
  const { data, error } = await supabase
    .from("questions")
    .select("id, subtopic_id, prompt, question_type, options, correct_answer, explanation, difficulty")
    .in("subtopic_id", subtopicIds)
    .eq("is_active", true);

  if (error) {
    throw new ApiError(500, error.message, "questions_lookup_failed");
  }

  return (data ?? []).map((question) => ({
    id: String(question.id),
    subtopic_id: String(question.subtopic_id),
    prompt: String(question.prompt),
    question_type: question.question_type as QuestionType,
    options: question.options,
    correct_answer: String(question.correct_answer),
    explanation: typeof question.explanation === "string" ? question.explanation : null,
    difficulty: Number(question.difficulty ?? 1)
  }));
}

function pickRandomQuestions(
  questionPool: DbQuestionWithAnswer[],
  requiredCount: number
): DbQuestionWithAnswer[] {
  if (questionPool.length < requiredCount) {
    throw new ApiError(
      400,
      `Недостаточно вопросов: нужно ${requiredCount}, доступно ${questionPool.length}`,
      "not_enough_questions"
    );
  }

  return shuffleSecure(questionPool).slice(0, requiredCount);
}

export async function getRandomQuestionsForSubtopic(
  supabase: TypedSupabaseClient,
  subtopicId: string,
  questionCount?: number | null
): Promise<QuestionSelection> {
  const subtopic = await getSubtopicById(supabase, subtopicId);
  const normalizedQuestionCount = normalizeSubtopicQuestionCount(questionCount);
  const questionPool = await getActiveQuestionsBySubtopicIds(supabase, [subtopicId]);
  const selectedQuestions = pickRandomQuestions(questionPool, normalizedQuestionCount);

  return {
    mode: "subtopic",
    topicId: subtopic.topic_id,
    subtopicId: subtopic.id,
    totalQuestions: selectedQuestions.length,
    publicQuestions: selectedQuestions.map(sanitizeQuestion),
    privateQuestions: selectedQuestions
  };
}

export async function getRandomMixedQuestionsForTopic(
  supabase: TypedSupabaseClient,
  topicId: string
): Promise<QuestionSelection> {
  const subtopicIds = await getSubtopicIdsByTopicId(supabase, topicId);
  const questionPool = await getActiveQuestionsBySubtopicIds(supabase, subtopicIds);
  const selectedQuestions = pickRandomQuestions(questionPool, MIXED_TEST_QUESTION_COUNT);

  return {
    mode: "mixed",
    topicId,
    subtopicId: null,
    totalQuestions: selectedQuestions.length,
    publicQuestions: selectedQuestions.map(sanitizeQuestion),
    privateQuestions: selectedQuestions
  };
}

export async function getQuestionsForTest(
  input: GenerateQuestionSelectionInput
): Promise<QuestionSelection> {
  if (input.mode === "subtopic") {
    if (!input.subtopicId) {
      throw new ApiError(400, "subtopicId is required", "subtopic_id_required");
    }

    return getRandomQuestionsForSubtopic(input.supabase, input.subtopicId, input.questionCount);
  }

  if (input.mode === "mixed") {
    if (!input.topicId) {
      throw new ApiError(400, "topicId is required", "topic_id_required");
    }

    return getRandomMixedQuestionsForTopic(input.supabase, input.topicId);
  }

  throw new ApiError(400, "Invalid test mode", "invalid_test_mode");
}

export async function getCorrectAnswersByQuestionIds(
  supabase: TypedSupabaseClient,
  questionIds: string[]
): Promise<Map<string, Pick<DbQuestionWithAnswer, "id" | "correct_answer" | "explanation">>> {
  if (questionIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabase
    .from("questions")
    .select("id, correct_answer, explanation")
    .in("id", questionIds);

  if (error) {
    throw new ApiError(500, error.message, "correct_answers_lookup_failed");
  }

  return new Map(
    (data ?? []).map((question) => [
      String(question.id),
      {
        id: String(question.id),
        correct_answer: String(question.correct_answer),
        explanation: typeof question.explanation === "string" ? question.explanation : null
      }
    ])
  );
}
