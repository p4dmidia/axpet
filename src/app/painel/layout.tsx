import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { requireProviderContext } from "@/lib/provider-auth";
import { PanelNav } from "@/components/panel/PanelNav";

const STATUS_BANNER = {
  approved: {
    label: "Página aprovada e visível na busca",
    className: "bg-[#22A861]/15 text-[#22A861]",
    icon: CheckCircle2,
  },
  pending: {
    label: "Aguardando aprovação do Admin — você já pode cadastrar serviços e horários",
    className: "bg-[#FFB800]/20 text-[#9A6B00]",
    icon: Clock,
  },
  rejected: {
    label: "Cadastro recusado pelo Admin",
    className: "bg-[#E5484D]/15 text-[#E5484D]",
    icon: XCircle,
  },
  suspended: {
    label: "Página suspensa",
    className: "bg-[#E5484D]/15 text-[#E5484D]",
    icon: XCircle,
  },
};

export default async function PainelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { provider } = await requireProviderContext();
  const status = STATUS_BANNER[provider.approval_status];
  const StatusIcon = status.icon;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#FF7A00] uppercase">
              Painel {provider.type === "company" ? "da Empresa" : "do Profissional"}
            </p>
            <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
              {provider.business_name}
            </h1>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${status.className}`}
          >
            <StatusIcon className="h-4 w-4" />
            {status.label}
          </span>
        </div>

        <PanelNav providerType={provider.type} slug={provider.slug} />
      </div>

      {children}
    </div>
  );
}
