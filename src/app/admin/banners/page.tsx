import { requireAdminContext } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  BannersManager,
  type AdminBannerRow,
} from "@/components/admin/BannersManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Banners da Home — Admin AXPET",
};

export default async function AdminBannersPage() {
  const admin = await requireAdminContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("home_banners")
    .select("id, title, subtitle, image_url, link_url, sort_order, is_active")
    .order("sort_order", { ascending: true });

  return (
    <BannersManager
      adminUserId={admin.userId}
      initialBanners={(data as AdminBannerRow[] | null) ?? []}
    />
  );
}
