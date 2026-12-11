import { createClient } from "@/lib/supabase/server";

export async function getUserGuardianPetIds(userId: string): Promise<{
  ownedIds: Set<string>;
  sharedIds: Set<string>;
  allIds: string[];
}> {
  const supabase = await createClient();
  const [ownedRes, sharedRes] = await Promise.all([
    supabase.from("pets").select("id").eq("tutor_id", userId),
    supabase
      .from("pet_tutors")
      .select("pet_id")
      .eq("tutor_id", userId)
      .eq("status", "accepted"),
  ]);

  const ownedIds = new Set((ownedRes.data ?? []).map((p) => p.id as string));
  const sharedIds = new Set(
    (sharedRes.data ?? []).map((r) => r.pet_id as string)
  );
  const allIds = Array.from(new Set([...ownedIds, ...sharedIds]));

  return { ownedIds, sharedIds, allIds };
}

export async function checkPetGuardianAccess(
  petId: string,
  userId: string
): Promise<{ isGuardian: boolean; isPrimaryOwner: boolean }> {
  const supabase = await createClient();
  const [petRes, coRes] = await Promise.all([
    supabase.from("pets").select("tutor_id").eq("id", petId).maybeSingle(),
    supabase
      .from("pet_tutors")
      .select("id")
      .eq("pet_id", petId)
      .eq("tutor_id", userId)
      .eq("status", "accepted")
      .maybeSingle(),
  ]);

  const isPrimaryOwner = petRes.data?.tutor_id === userId;
  const isCoTutor = Boolean(coRes.data);
  return {
    isGuardian: isPrimaryOwner || isCoTutor,
    isPrimaryOwner,
  };
}
