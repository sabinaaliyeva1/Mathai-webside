import type { User } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

import { ApiError } from "@/lib/api/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AccountAccess = {
  isAdmin: boolean;
  isPremium: boolean;
  role: "student" | "parent" | "admin";
};

export function getBearerToken(request: NextRequest): string | null {
  const header = request.headers.get("authorization");

  if (!header?.startsWith("Bearer ")) {
    return null;
  }

  const token = header.replace("Bearer ", "").trim();
  return token.length > 0 ? token : null;
}

export async function requireUser(request: NextRequest): Promise<User> {
  const token = getBearerToken(request);

  if (token) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      throw new ApiError(401, "Unauthorized", "unauthorized");
    }

    return data.user;
  }

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new ApiError(401, "Unauthorized", "unauthorized");
  }

  return data.user;
}

export async function getAccountAccess(userId: string): Promise<AccountAccess> {
  const supabase = createSupabaseAdminClient();
  const now = new Date().toISOString();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, premium_until")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    throw new ApiError(500, profileError.message, "profile_lookup_failed");
  }

  const role = (profile?.role ?? "student") as "student" | "parent" | "admin";

  const { data: subscriptions, error: subscriptionError } = await supabase
    .from("subscriptions")
    .select("id, current_period_end")
    .eq("user_id", userId)
    .eq("plan", "premium")
    .eq("status", "active")
    .limit(5);

  if (subscriptionError) {
    throw new ApiError(500, subscriptionError.message, "subscription_lookup_failed");
  }

  const hasProfilePremium = Boolean(profile?.premium_until && profile.premium_until > now);
  const hasActivePremiumSubscription = (subscriptions ?? []).some(
    (subscription) => !subscription.current_period_end || subscription.current_period_end > now
  );

  return {
    role,
    isAdmin: role === "admin",
    isPremium: role === "admin" || hasProfilePremium || hasActivePremiumSubscription
  };
}

export async function requireAdmin(request: NextRequest): Promise<User> {
  const user = await requireUser(request);
  const access = await getAccountAccess(user.id);

  if (!access.isAdmin) {
    throw new ApiError(403, "Forbidden", "forbidden");
  }

  return user;
}
