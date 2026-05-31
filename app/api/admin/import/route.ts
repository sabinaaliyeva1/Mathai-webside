import { NextResponse, type NextRequest } from "next/server";

import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { QuestionType } from "@/types/app";
import type { Json } from "@/types/supabase";

export const dynamic = "force-dynamic";

type ImportQuestion = {
  prompt: string;
  questionType?: QuestionType;
  options?: Json;
  correctAnswer: string;
  explanation?: string;
  difficulty?: number;
};

type ImportSubtopic = {
  title: string;
  slug: string;
  description?: string;
  questions?: ImportQuestion[];
};

type ImportTopic = {
  title: string;
  slug: string;
  description?: string;
  subtopics?: ImportSubtopic[];
};

type ImportBody = {
  topics?: ImportTopic[];
};

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = (await request.json()) as ImportBody;

    if (!Array.isArray(body.topics)) {
      return NextResponse.json({ error: "topics array is required" }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    let questionsInserted = 0;

    for (const topicInput of body.topics) {
      const { data: topic, error: topicError } = await supabase
        .from("topics")
        .upsert(
          {
            title: topicInput.title,
            slug: topicInput.slug,
            description: topicInput.description ?? null
          },
          { onConflict: "slug" }
        )
        .select("id")
        .single();

      if (topicError || !topic) {
        throw new Error(topicError?.message ?? "Failed to upsert topic");
      }

      for (const subtopicInput of topicInput.subtopics ?? []) {
        const { data: subtopic, error: subtopicError } = await supabase
          .from("subtopics")
          .upsert(
            {
              topic_id: topic.id,
              title: subtopicInput.title,
              slug: subtopicInput.slug,
              description: subtopicInput.description ?? null
            },
            { onConflict: "topic_id,slug" }
          )
          .select("id")
          .single();

        if (subtopicError || !subtopic) {
          throw new Error(subtopicError?.message ?? "Failed to upsert subtopic");
        }

        const questionRows = (subtopicInput.questions ?? []).map((question) => ({
          subtopic_id: subtopic.id,
          prompt: question.prompt,
          question_type: question.questionType ?? "single_choice",
          options: question.options ?? [],
          correct_answer: question.correctAnswer,
          explanation: question.explanation ?? null,
          difficulty: question.difficulty ?? 1
        }));

        if (questionRows.length > 0) {
          const { error: questionsError } = await supabase.from("questions").insert(questionRows);

          if (questionsError) {
            throw new Error(questionsError.message);
          }

          questionsInserted += questionRows.length;
        }
      }
    }

    return NextResponse.json({ ok: true, questionsInserted });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Import failed";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
