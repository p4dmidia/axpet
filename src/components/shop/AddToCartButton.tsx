"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function AddToCartButton({
  productId,
  stockQty,
  compact = false,
}: {
  productId: string;
  stockQty: number;
  compact?: boolean;
}) {
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  async function handleAdd() {
    if (stockQty <= 0) return;
    setLoading(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: qty, mode: "add" }),
      });
      if (res.ok) {
        setAdded(true);
        setTimeout(() => setAdded(false), 3000);
      }
    } finally {
      setLoading(false);
    }
  }

  if (stockQty <= 0) {
    return (
      <Button type="button" variant="outline" size={compact ? "sm" : "lg"} disabled className="w-full">
        Produto esgotado
      </Button>
    );
  }

  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      {!compact && (
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-[#3D0F57]">Quantidade:</span>
          <div className="inline-flex items-center rounded-full border border-[#5B1A7E]/20 bg-white">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="h-9 w-9 font-bold text-[#5B1A7E] cursor-pointer"
            >
              -
            </button>
            <span className="w-8 text-center text-sm font-extrabold text-[#5B1A7E]">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(stockQty, q + 1))}
              className="h-9 w-9 font-bold text-[#5B1A7E] cursor-pointer"
            >
              +
            </button>
          </div>
          <span className="text-xs text-[#6E6A78]">
            ({stockQty} em estoque)
          </span>
        </div>
      )}

      <Button
        type="button"
        size={compact ? "sm" : "lg"}
        className="w-full"
        loading={loading}
        onClick={handleAdd}
      >
        {added ? (
          <>
            <Check className="h-4 w-4" />
            Adicionado ao carrinho!
          </>
        ) : (
          <>
            <ShoppingBag className="h-4 w-4" />
            Adicionar ao carrinho
          </>
        )}
      </Button>

      {added && !compact && (
        <Link
          href="/carrinho"
          className="block text-center text-xs font-bold text-[#5B1A7E] hover:text-[#FF7A00] hover:underline"
        >
          Ir para o carrinho e finalizar compra →
        </Link>
      )}
    </div>
  );
}
