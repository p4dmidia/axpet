"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

export interface HomeBannerItem {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  link_url: string | null;
}

export function HomeBannerCarousel({ banners }: { banners: HomeBannerItem[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (banners.length === 0) return null;

  const current = banners[index % banners.length];

  return (
    <section
      aria-label="Destaques da AXPET"
      className="relative overflow-hidden rounded-[24px] shadow-[0_14px_32px_-8px_rgba(91,26,126,0.24)]"
    >
      <div className="relative h-56 sm:h-72 md:h-80">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.image_url}
          alt={current.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#3D0F57]/90 via-[#5B1A7E]/65 to-transparent" />

        <div className="absolute inset-0 flex flex-col justify-center px-6 py-6 text-white sm:px-10">
          <div className="max-w-xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#FFB800]" />
              Destaque AXPET
            </span>
            <h2 className="font-display text-2xl leading-tight font-extrabold sm:text-4xl">
              {current.title}
            </h2>
            {current.subtitle && (
              <p className="text-sm text-white/90 sm:text-base">
                {current.subtitle}
              </p>
            )}
            <div className="pt-1">
              <Link
                href={current.link_url || "/servicos"}
                className="bg-brand-orange-gradient inline-flex h-10 items-center rounded-full px-5 text-sm font-bold text-white shadow-[0_8px_20px_-4px_rgba(255,122,0,0.5)] transition-transform hover:-translate-y-0.5"
              >
                Conferir agora
              </Link>
            </div>
          </div>
        </div>

        {banners.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setIndex((prev) => (prev - 1 + banners.length) % banners.length)
              }
              aria-label="Banner anterior"
              className="absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#5B1A7E] shadow hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % banners.length)}
              aria-label="Próximo banner"
              className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#5B1A7E] shadow hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute right-0 bottom-3 left-0 flex justify-center gap-2">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Ir para banner ${i + 1}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    i === index ? "w-7 bg-[#FFB800]" : "w-2.5 bg-white/55"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
