"use client";

import { useEffect, useRef, useState } from "react";
import { Move, ZoomIn, ZoomOut, Check, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface ImagePositionModalProps {
  imageSrc: string;
  shape: "circle" | "cover";
  title: string;
  onCancel: () => void;
  onConfirm: (croppedBlob: Blob) => Promise<void> | void;
}

export function ImagePositionModal({
  imageSrc,
  shape,
  title,
  onCancel,
  onConfirm,
}: ImagePositionModalProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const outputWidth = shape === "circle" ? 512 : 1200;
  const outputHeight = shape === "circle" ? 512 : 400;

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({
      x: dragStartRef.current.ox + dx,
      y: dragStartRef.current.oy + dy,
    });
  }

  function handlePointerUp() {
    setDragging(false);
  }

  async function handleApply() {
    const img = imgRef.current;
    const container = containerRef.current;
    if (!img || !container) return;

    setSaving(true);
    try {
      const rect = container.getBoundingClientRect();
      const canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Fundo suave caso a foto fique menor que o quadro
      ctx.fillStyle = "#EFE6F7";
      ctx.fillRect(0, 0, outputWidth, outputHeight);

      // Calcula escala base "cover" dentro do container visível
      const baseScale = Math.max(
        rect.width / img.naturalWidth,
        rect.height / img.naturalHeight
      );
      const renderedW = img.naturalWidth * baseScale * zoom;
      const renderedH = img.naturalHeight * baseScale * zoom;

      const drawXInContainer = (rect.width - renderedW) / 2 + offset.x;
      const drawYInContainer = (rect.height - renderedH) / 2 + offset.y;

      const ratioX = outputWidth / rect.width;
      const ratioY = outputHeight / rect.height;

      ctx.drawImage(
        img,
        drawXInContainer * ratioX,
        drawYInContainer * ratioY,
        renderedW * ratioX,
        renderedH * ratioY
      );

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Falha ao gerar imagem."))),
          "image/webp",
          0.86
        );
      });

      await onConfirm(blob);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D0F57]/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="card-axpet w-full max-w-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-extrabold text-[#5B1A7E]">
              {title}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[#6E6A78]">
              <Move className="h-3.5 w-3.5 text-[#FF7A00]" />
              Arraste a imagem para reposicionar e use o zoom abaixo
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E6A78] hover:bg-[#EFE6F7] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Área interativa de recorte */}
        <div className="mt-5 flex justify-center">
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={
              shape === "circle"
                ? "relative h-64 w-64 touch-none overflow-hidden rounded-full border-4 border-[#FF7A00] bg-[#EFE6F7] select-none cursor-grab active:cursor-grabbing"
                : "relative aspect-[3/1] w-full touch-none overflow-hidden rounded-2xl border-2 border-[#FF7A00] bg-[#EFE6F7] select-none cursor-grab active:cursor-grabbing"
            }
          >
            {imgSize && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageSrc}
                alt="Prévia do enquadramento"
                draggable={false}
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  minWidth: "100%",
                  minHeight: "100%",
                  width:
                    shape === "circle"
                      ? imgSize.w >= imgSize.h
                        ? "auto"
                        : "100%"
                      : imgSize.w / imgSize.h >= 3
                      ? "auto"
                      : "100%",
                  height:
                    shape === "circle"
                      ? imgSize.w >= imgSize.h
                        ? "100%"
                        : "auto"
                      : imgSize.w / imgSize.h >= 3
                      ? "100%"
                      : "auto",
                  maxWidth: "none",
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
                  transformOrigin: "center center",
                }}
              />
            )}
          </div>
        </div>

        {/* Controle de Zoom */}
        <div className="mt-5 flex items-center gap-3">
          <ZoomOut className="h-4 w-4 text-[#5B1A7E]" />
          <input
            type="range"
            min={0.7}
            max={2.5}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom da imagem"
            className="h-2 flex-1 cursor-pointer accent-[#FF7A00]"
          />
          <ZoomIn className="h-4 w-4 text-[#5B1A7E]" />
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="rounded-full bg-[#EFE6F7] px-3 py-1 text-xs font-bold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white cursor-pointer"
          >
            Centralizar
          </button>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button type="button" loading={saving} onClick={handleApply}>
            <Check className="h-4 w-4" />
            Aplicar e salvar foto
          </Button>
        </div>
      </div>
    </div>
  );
}
