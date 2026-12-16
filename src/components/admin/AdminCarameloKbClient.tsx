"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileUp,
  Plus,
  Power,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export interface KnowledgeDocRow {
  id: string;
  title: string;
  category: string;
  source_type: "text" | "txt" | "pdf";
  file_name: string | null;
  content: string;
  is_active: boolean;
  updated_at: string;
}

/**
 * Extrai texto legível básico de PDFs não-criptografados sem dependências nativas.
 */
function extractRoughTextFromPdfBytes(bytes: Uint8Array): string {
  const decoder = new TextDecoder("latin1");
  const raw = decoder.decode(bytes);
  const matches = raw.match(/\(([^()\\]{3,200})\)/g) ?? [];
  const cleaned = matches
    .map((m) => m.slice(1, -1).replace(/[^\x20-\x7EÀ-ÿ\s]/g, " ").trim())
    .filter((s) => s.length >= 3 && /[a-zA-ZÀ-ÿ]/.test(s));
  return cleaned.join(" ").replace(/\s+/g, " ").trim().slice(0, 15000);
}

export function AdminCarameloKbClient({
  userId,
  initialDocs,
}: {
  userId: string;
  initialDocs: KnowledgeDocRow[];
}) {
  const router = useRouter();
  const [docs, setDocs] = useState(initialDocs);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Plataforma");
  const [sourceType, setSourceType] = useState<"text" | "txt" | "pdf">("text");
  const [fileName, setFileName] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setSuccess(null);

    const lower = file.name.toLowerCase();
    if (!title.trim()) {
      setTitle(file.name.replace(/\.(txt|md|pdf)$/i, ""));
    }
    setFileName(file.name);

    if (lower.endsWith(".txt") || lower.endsWith(".md")) {
      const text = await file.text();
      setSourceType("txt");
      setContent(text.slice(0, 20000));
      setSuccess(
        `Arquivo "${file.name}" lido! Revise o conteúdo abaixo e clique em Salvar.`
      );
    } else if (lower.endsWith(".pdf")) {
      const buf = await file.arrayBuffer();
      const extracted = extractRoughTextFromPdfBytes(new Uint8Array(buf));
      setSourceType("pdf");
      if (extracted.length < 20) {
        setError(
          "Este PDF parece ser escaneado/comprimido e não contém texto selecionável. Cole o texto manualmente no campo abaixo."
        );
      } else {
        setContent(extracted);
        setSuccess(
          `Texto extraído de "${file.name}". Revise o conteúdo abaixo antes de salvar.`
        );
      }
    } else {
      setError("Envie um arquivo .txt, .md ou .pdf.");
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (title.trim().length < 2 || content.trim().length < 10) {
      setError("Informe um título e pelo menos 10 caracteres de conteúdo.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error: insErr } = await supabase
        .from("caramelo_knowledge_docs")
        .insert({
          title: title.trim(),
          category: category.trim() || "Geral",
          source_type: sourceType,
          file_name: fileName,
          content: content.trim(),
          is_active: true,
          created_by: userId,
        })
        .select("*")
        .single();

      if (insErr || !data) {
        setError("Erro ao salvar documento: " + (insErr?.message ?? ""));
        return;
      }

      setDocs((prev) => [data as KnowledgeDocRow, ...prev]);
      setTitle("");
      setContent("");
      setFileName(null);
      setSourceType("text");
      setSuccess(
        "Documento adicionado à Base de Conhecimento! O Caramelo IA já está usando este conteúdo."
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(doc: KnowledgeDocRow) {
    setBusyId(doc.id);
    try {
      const supabase = createClient();
      await supabase
        .from("caramelo_knowledge_docs")
        .update({ is_active: !doc.is_active, updated_at: new Date().toISOString() })
        .eq("id", doc.id);
      setDocs((prev) =>
        prev.map((d) =>
          d.id === doc.id ? { ...d, is_active: !d.is_active } : d
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      const supabase = createClient();
      await supabase.from("caramelo_knowledge_docs").delete().eq("id", id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-3.5 text-sm font-semibold text-[#197A46]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleCreate} className="card-axpet space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#5B1A7E]">
            <BookOpen className="h-5 w-5 text-[#FF7A00]" />
            Adicionar conhecimento ao Caramelo IA
          </h3>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EFE6F7] px-4 py-2 text-xs font-extrabold text-[#5B1A7E] hover:bg-[#5B1A7E] hover:text-white">
            <FileUp className="h-4 w-4" />
            Importar .TXT ou .PDF
            <input
              type="file"
              accept=".txt,.md,.pdf,text/plain,application/pdf"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Título do documento *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Política de trocas e reembolsos AXPet"
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
              Categoria
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Plataforma, Parceiros, Cuidados..."
              className="h-10 w-full rounded-xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#3D0F57]">
            Conteúdo de referência (o Caramelo IA consulta este texto ao responder) *
          </label>
          <textarea
            rows={6}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Cole aqui regras, perguntas frequentes, políticas ou orientações oficiais da AXPet..."
            className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm"
          />
        </div>

        <Button type="submit" loading={saving}>
          <Plus className="h-4 w-4" />
          Salvar na Base de Conhecimento
        </Button>
      </form>

      <section className="space-y-3">
        <h3 className="font-display text-xl font-extrabold text-[#5B1A7E]">
          Documentos cadastrados ({docs.length})
        </h3>
        {docs.length === 0 ? (
          <div className="card-axpet p-6 text-center text-sm text-[#6E6A78]">
            Nenhum documento na base ainda.
          </div>
        ) : (
          <div className="space-y-3">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className={`card-axpet space-y-2 p-5 ${
                  doc.is_active ? "" : "opacity-60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-display text-base font-extrabold text-[#3D0F57]">
                        {doc.title}
                      </h4>
                      <span className="rounded-full bg-[#EFE6F7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#5B1A7E]">
                        {doc.category}
                      </span>
                      <span className="rounded-full bg-[#FBF8FD] px-2 py-0.5 text-[10px] font-bold text-[#6E6A78] uppercase">
                        {doc.source_type}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      loading={busyId === doc.id}
                      onClick={() => handleToggle(doc)}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {doc.is_active ? "Desativar" : "Ativar"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      loading={busyId === doc.id}
                      onClick={() => handleDelete(doc.id)}
                      className="text-[#E5484D]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <p className="line-clamp-3 whitespace-pre-line text-xs text-[#6E6A78]">
                  {doc.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
