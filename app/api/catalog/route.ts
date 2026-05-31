import { NextResponse } from "next/server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();

    const [{ data: topics, error: topicsError }, { data: subtopics, error: subtopicsError }] = await Promise.all([
      supabase
        .from("topics")
        .select("id, title, slug, description, order_index")
        .order("order_index", { ascending: true })
        .order("title", { ascending: true }),
      supabase
        .from("subtopics")
        .select("id, topic_id, title, slug, description, order_index")
        .order("order_index", { ascending: true })
        .order("title", { ascending: true })
    ]);

    if (topicsError || subtopicsError) {
      throw new Error(topicsError?.message ?? subtopicsError?.message ?? "Catalog query failed");
    }

    const result = (topics ?? []).map((topic) => ({
      ...topic,
      subtopics: (subtopics ?? []).filter((subtopic) => subtopic.topic_id === topic.id)
    }));

    return NextResponse.json({ topics: result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load catalog" },
      { status: 500 }
    );
  }
}
