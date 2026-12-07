import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";

export async function requireAdminContext() {
  const user = await getCurrentUserContext();
  if (!user) {
    redirect("/entrar?next=/admin");
  }
  if (!user.profile.is_admin || user.profile.is_blocked) {
    redirect("/perfil");
  }
  return user;
}
