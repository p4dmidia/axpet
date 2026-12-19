import { cache } from "react";
import {
  createAdminClient,
  createClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  is_tutor: boolean;
  is_provider: boolean;
  is_admin: boolean;
  is_blocked: boolean;
}

export interface UserProvider {
  id: string;
  type: "professional" | "company";
  business_name: string;
  slug: string;
  approval_status: "pending" | "approved" | "rejected" | "suspended";
  rejection_reason: string | null;
}

export interface CurrentUserContext {
  userId: string;
  email: string;
  profile: UserProfile;
  provider: UserProvider | null;
}

export const getAuthUser = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  } catch {
    return null;
  }
});

export const getCurrentUserContext = cache(
  async (): Promise<CurrentUserContext | null> => {
    const user = await getAuthUser();
    if (!user) return null;

    try {
      const admin = createAdminClient();
      const [{ data: profile }, { data: provider }] = await Promise.all([
        admin
          .from("profiles")
          .select(
            "id, full_name, email, phone, avatar_url, is_tutor, is_provider, is_admin, is_blocked"
          )
          .eq("id", user.id)
          .maybeSingle(),
        admin
          .from("providers")
          .select(
            "id, type, business_name, slug, approval_status, rejection_reason"
          )
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      const resolvedProfile: UserProfile = profile ?? {
        id: user.id,
        full_name:
          (user.user_metadata?.full_name as string) ||
          (user.user_metadata?.name as string) ||
          "",
        email: user.email ?? "",
        phone: null,
        avatar_url: (user.user_metadata?.avatar_url as string) || null,
        is_tutor: true,
        is_provider: Boolean(provider),
        is_admin: false,
        is_blocked: false,
      };

      return {
        userId: user.id,
        email: user.email ?? resolvedProfile.email,
        profile: resolvedProfile,
        provider: (provider as UserProvider | null) ?? null,
      };
    } catch {
      return null;
    }
  }
);
