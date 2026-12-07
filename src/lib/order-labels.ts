export const ORDER_STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  new: {
    label: "Novo pedido",
    badgeClass: "bg-[#FFB800]/20 text-[#9A6B00]",
  },
  preparing: {
    label: "Separando",
    badgeClass: "bg-[#EFE6F7] text-[#5B1A7E]",
  },
  ready_or_shipped: {
    label: "Enviado / Pronto p/ retirada",
    badgeClass: "bg-[#FFF3E0] text-[#FF7A00]",
  },
  delivered: {
    label: "Entregue",
    badgeClass: "bg-[#22A861]/15 text-[#22A861]",
  },
  cancelled: {
    label: "Cancelado",
    badgeClass: "bg-[#E5484D]/15 text-[#E5484D]",
  },
};
