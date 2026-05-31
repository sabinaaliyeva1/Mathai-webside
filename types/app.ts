export type TestMode = "subtopic" | "mixed";

export type QuestionType = "single_choice" | "text";

export type CatalogSubtopic = {
  id: string;
  topic_id: string;
  title: string;
  slug: string;
  description: string | null;
  order_index: number;
};

export type CatalogTopic = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  order_index: number;
  subtopics: CatalogSubtopic[];
};

export type PublicQuestion = {
  id: string;
  subtopic_id: string;
  prompt: string;
  question_type: QuestionType;
  options: unknown;
  difficulty: number;
};

export type GeneratedTest = {
  sessionId: string;
  mode: TestMode;
  totalQuestions: number;
  questions: PublicQuestion[];
};
