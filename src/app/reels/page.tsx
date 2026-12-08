import Link from "next/link";
import { Film, Heart, PawPrint, Plus, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Reels Pet — AXPET",
};

export default async function ReelsPage() {
  const supabase = await createClient();
  const { data: reels } = await supabase
    .from("posts")
    .select(
      "id, caption, media_urls, likes_count, comments_count, pets(id, name, avatar_url), providers(id, business_name, slug, logo_url)"
    )
    .eq("post_type", "reel")
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="mx-auto max-w-md space-y-5 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[#5B1A7E]">
          <Film className="h-6 w-6 text-[#FF7A00]" />
          Reels Pet
        </h1>
        <Link
          href="/postar?tipo=reel"
          className="bg-brand-orange-gradient inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          Enviar Reel
        </Link>
      </div>

      {!reels || reels.length === 0 ? (
        <div className="card-axpet p-10 text-center">
          <Film className="mx-auto h-10 w-10 text-[#FF7A00]" />
          <h2 className="font-display mt-3 text-xl font-extrabold text-[#5B1A7E]">
            Nenhum Reel publicado ainda
          </h2>
          <p className="mt-1 text-xs text-[#6E6A78]">
            Publique um vídeo curto vertical do seu pet para inaugurar os Reels!
          </p>
          <Link
            href="/postar?tipo=reel"
            className="bg-brand-orange-gradient mt-5 inline-flex h-10 items-center rounded-full px-5 text-xs font-bold text-white"
          >
            Publicar primeiro Reel
          </Link>
        </div>
      ) : (
        <div className="h-[76vh] snap-y snap-mandatory space-y-4 overflow-y-auto pb-6">
          {reels.map((r) => {
            const pet = r.pets as unknown as {
              id: string;
              name: string;
              avatar_url: string | null;
            } | null;
            const prov = r.providers as unknown as {
              business_name: string;
              slug: string;
              logo_url: string | null;
            } | null;

            const name = pet?.name ?? prov?.business_name ?? "AXPET";
            const href = pet
              ? `/pet/${pet.id}`
              : prov
              ? `/profissional/${prov.slug}`
              : "/feed";

            return (
              <div
                key={r.id}
                className="relative h-[74vh] snap-start overflow-hidden rounded-[24px] bg-[#1A0926] shadow-xl"
              >
                <video
                  src={r.media_urls?.[0]}
                  controls
                  playsInline
                  loop
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5 pt-12 text-white">
                  <Link
                    href={href}
                    className="pointer-events-auto inline-flex items-center gap-2 font-display text-base font-extrabold"
                  >
                    {pet ? (
                      <PawPrint className="h-4 w-4 text-[#FFB800]" />
                    ) : (
                      <Store className="h-4 w-4 text-[#FFB800]" />
                    )}
                    {name}
                  </Link>
                  {r.caption && (
                    <p className="mt-1 line-clamp-2 text-xs text-white/90">
                      {r.caption}
                    </p>
                  )}
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#FFB800]">
                    <Heart className="h-3.5 w-3.5 fill-[#FFB800]" />
                    {r.likes_count ?? 0} curtidas
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
