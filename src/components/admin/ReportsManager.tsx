"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, EyeOff, Flag, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTimeBR } from "@/lib/appointment-labels";
import { Button } from "@/components/ui/Button";

export interface AdminReportRow {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  reporter_name: string;
  created_at: string;
}

export function ReportsManager({
  initialReports,
}: {
  initialReports: AdminReportRow[];
}) {
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function resolveReport(
    rep: AdminReportRow,
    status: "resolved" | "dismissed",
    hidePost = false
  ) {
    setBusyId(rep.id);
    try {
      const supabase = createClient();
      if (hidePost && rep.target_type === "post") {
        await supabase
          .from("posts")
          .update({ is_hidden: true })
          .eq("id", rep.target_id);
      }

      await supabase
        .from("reports")
        .update({
          status,
          admin_notes: hidePost
            ? "Post ocultado pela moderação"
            : status === "resolved"
            ? "Resolvida pelo admin"
            : "Descartada pelo admin",
        })
        .eq("id", rep.id);

      setReports((prev) =>
        prev.map((r) => (r.id === rep.id ? { ...r, status } : r))
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  if (reports.length === 0) {
    return (
      <div className="card-axpet p-10 text-center text-sm text-[#6E6A78]">
        <Flag className="mx-auto mb-2 h-8 w-8 text-[#5B1A7E]/30" />
        Nenhuma denúncia registrada até o momento.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map((rep) => (
        <div
          key={rep.id}
          className="card-axpet flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#EFE6F7] px-3 py-0.5 text-xs font-bold text-[#5B1A7E] uppercase">
                {rep.target_type}
              </span>
              <span
                className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                  rep.status === "open"
                    ? "bg-[#E5484D]/15 text-[#E5484D]"
                    : rep.status === "resolved"
                    ? "bg-[#22A861]/15 text-[#22A861]"
                    : "bg-[#6E6A78]/15 text-[#6E6A78]"
                }`}
              >
                {rep.status === "open"
                  ? "Em aberto"
                  : rep.status === "resolved"
                  ? "Resolvida"
                  : "Descartada"}
              </span>
              <span className="text-xs text-[#6E6A78]">
                {formatDateTimeBR(rep.created_at)}
              </span>
            </div>
            <p className="font-bold text-[#3D0F57]">Motivo: {rep.reason}</p>
            <p className="text-xs text-[#6E6A78]">
              Denunciado por: {rep.reporter_name} • ID alvo:{" "}
              <code>{rep.target_id.slice(0, 8)}</code>
            </p>
          </div>

          {rep.status === "open" && (
            <div className="flex flex-wrap gap-2">
              {rep.target_type === "post" && (
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  loading={busyId === rep.id}
                  onClick={() => resolveReport(rep, "resolved", true)}
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Ocultar post
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={busyId === rep.id}
                onClick={() => resolveReport(rep, "resolved", false)}
              >
                <Check className="h-3.5 w-3.5" />
                Resolver
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                loading={busyId === rep.id}
                onClick={() => resolveReport(rep, "dismissed", false)}
              >
                <X className="h-3.5 w-3.5" />
                Descartar
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
