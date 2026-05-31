export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          role: Database["public"]["Enums"]["user_role"];
          premium_until: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          premium_until?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          premium_until?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      topics: {
        Row: {
          id: string;
          title: string;
          slug: string;
          description: string | null;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          description?: string | null;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          description?: string | null;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subtopics: {
        Row: {
          id: string;
          topic_id: string;
          title: string;
          slug: string;
          description: string | null;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          topic_id: string;
          title: string;
          slug: string;
          description?: string | null;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          topic_id?: string;
          title?: string;
          slug?: string;
          description?: string | null;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          subtopic_id: string;
          prompt: string;
          question_type: Database["public"]["Enums"]["question_type"];
          options: Json;
          correct_answer: string;
          explanation: string | null;
          difficulty: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          subtopic_id: string;
          prompt: string;
          question_type?: Database["public"]["Enums"]["question_type"];
          options?: Json;
          correct_answer: string;
          explanation?: string | null;
          difficulty?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          subtopic_id?: string;
          prompt?: string;
          question_type?: Database["public"]["Enums"]["question_type"];
          options?: Json;
          correct_answer?: string;
          explanation?: string | null;
          difficulty?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      test_sessions: {
        Row: {
          id: string;
          user_id: string;
          topic_id: string | null;
          subtopic_id: string | null;
          mode: Database["public"]["Enums"]["test_mode"];
          total_questions: number;
          correct_count: number;
          percentage: number;
          status: Database["public"]["Enums"]["test_status"];
          started_at: string;
          finished_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          topic_id?: string | null;
          subtopic_id?: string | null;
          mode: Database["public"]["Enums"]["test_mode"];
          total_questions?: number;
          correct_count?: number;
          percentage?: number;
          status?: Database["public"]["Enums"]["test_status"];
          started_at?: string;
          finished_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          topic_id?: string | null;
          subtopic_id?: string | null;
          mode?: Database["public"]["Enums"]["test_mode"];
          total_questions?: number;
          correct_count?: number;
          percentage?: number;
          status?: Database["public"]["Enums"]["test_status"];
          started_at?: string;
          finished_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      test_session_answers: {
        Row: {
          id: string;
          session_id: string;
          question_id: string;
          selected_answer: string;
          is_correct: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          question_id: string;
          selected_answer: string;
          is_correct?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          question_id?: string;
          selected_answer?: string;
          is_correct?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          plan: Database["public"]["Enums"]["subscription_plan"];
          status: Database["public"]["Enums"]["subscription_status"];
          provider: string | null;
          provider_customer_id: string | null;
          provider_subscription_id: string | null;
          current_period_start: string | null;
          current_period_end: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan?: Database["public"]["Enums"]["subscription_plan"];
          status?: Database["public"]["Enums"]["subscription_status"];
          provider?: string | null;
          provider_customer_id?: string | null;
          provider_subscription_id?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan?: Database["public"]["Enums"]["subscription_plan"];
          status?: Database["public"]["Enums"]["subscription_status"];
          provider?: string | null;
          provider_customer_id?: string | null;
          provider_subscription_id?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      daily_usage: {
        Row: {
          id: string;
          user_id: string;
          usage_date: string;
          tests_created: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          usage_date?: string;
          tests_created?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          usage_date?: string;
          tests_created?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: "student" | "parent" | "admin";
      test_mode: "subtopic" | "mixed";
      test_status: "started" | "completed" | "abandoned";
      question_type: "single_choice" | "text";
      subscription_plan: "free" | "premium";
      subscription_status: "trialing" | "active" | "past_due" | "canceled" | "expired";
    };
    CompositeTypes: Record<string, never>;
  };
};
