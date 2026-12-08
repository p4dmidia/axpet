"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  PawPrint,
  Plus,
  Store,
  X,
} from "lucide-react";

export interface StoryItem {
  id: string;
  authorName: string;
  authorHref: string;
  authorAvatar: string | null;
  authorKind: "pet" | "provider";
  mediaUrl: string;
  mediaType: "image" | "video";
  caption: string | null;
  createdAt: string;
}

export function StoriesBar({
  stories,
  showAddButton = true,
}: {
  stories: StoryItem[];
  showAddButton?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeStory =
    activeIndex !== null && stories[activeIndex] ? stories[activeIndex] : null;

  return (
    <>
      <section aria-label="Stories" className="overflow-x-auto pb-1">
        <div className="flex items-center gap-4">
          {showAddButton && (
            <Link
              href="/postar?tipo=story"
              className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center"
            >
              <div className="flex h-[70px] w-[70px] items-center justify-center rounded-full border-2 border-dashed border-[#FF7A00] bg-[#FFF7EE] text-[#FF7A00] transition-transform group-hover:scale-105">
                <Plus className="h-7 w-7" />
              </div>
              <span className="w-full truncate text-xs font-bold text-[#5B1A7E]">
                Novo Story
              </span>
            </Link>
          )}

          {stories.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group flex w-20 shrink-0 flex-col items-center gap-1.5 text-center cursor-pointer"
            >
              <div className="story-ring rounded-full p-[3px] transition-transform group-hover:scale-105">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#EFE6F7]">
                  {st.authorAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={st.authorAvatar}
                      alt={st.authorName}
                      className="h-full w-full object-cover"
                    />
                  ) : st.authorKind === "pet" ? (
                    <PawPrint className="h-7 w-7 text-[#FF7A00]" />
                  ) : (
                    <Store className="h-7 w-7 text-[#5B1A7E]" />
                  )}
                </div>
              </div>
              <span className="w-full truncate text-xs font-bold text-[#3D0F57]">
                {st.authorName}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Visualizador de Stories em tela cheia */}
      {activeStory && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <div className="relative flex h-[86vh] w-full max-w-md flex-col overflow-hidden rounded-[24px] bg-[#1A0926] shadow-2xl">
            {/* Barrinha de progresso */}
            <div className="absolute top-3 right-3 left-3 z-20 flex gap-1">
              {stories.map((s, i) => (
                <div
                  key={s.id}
                  className={`h-1 flex-1 rounded-full ${
                    i <= activeIndex ? "bg-[#FFB800]" : "bg-white/30"
                  }`}
                />
              ))}
            </div>

            {/* Cabeçalho do story */}
            <div className="absolute top-6 right-4 left-4 z-20 flex items-center justify-between">
              <Link
                href={activeStory.authorHref}
                onClick={() => setActiveIndex(null)}
                className="flex items-center gap-2.5 rounded-full bg-black/40 pr-3 pl-1 py-1 text-white backdrop-blur-sm"
              >
                <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#EFE6F7]">
                  {activeStory.authorAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeStory.authorAvatar}
                      alt={activeStory.authorName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PawPrint className="h-4 w-4 text-[#FF7A00]" />
                  )}
                </div>
                <span className="text-xs font-bold">
                  {activeStory.authorName}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Fechar story"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mídia */}
            <div className="flex flex-1 items-center justify-center">
              {activeStory.mediaType === "video" ? (
                <video
                  src={activeStory.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeStory.mediaUrl}
                  alt={activeStory.caption || activeStory.authorName}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            {/* Legenda */}
            {activeStory.caption && (
              <div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5 pt-10 text-sm font-semibold text-white">
                {activeStory.caption}
              </div>
            )}

            {/* Navegação anterior / próximo */}
            {activeIndex > 0 && (
              <button
                type="button"
                onClick={() => setActiveIndex(activeIndex - 1)}
                aria-label="Story anterior"
                className="absolute top-1/2 left-2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {activeIndex < stories.length - 1 && (
              <button
                type="button"
                onClick={() => setActiveIndex(activeIndex + 1)}
                aria-label="Próximo story"
                className="absolute top-1/2 right-2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
