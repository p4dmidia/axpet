"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { formatCpfCnpj, onlyDigits } from "@/lib/formatters";
import {
  formatCnaeCode,
  isValidCnpj,
  isValidCpf,
} from "@/lib/document-validation";
import type { CnpjCheckResponse } from "@/app/api/cnpj/[cnpj]/route";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { ServiceCategoryOption } from "@/components/auth/RegisterFlow";

export function ActivateProviderForm({
  categories,
  defaultPhone,
}: {
  categories: ServiceCategoryOption[];
  defaultPhone: string;
}) {
  const router = useRouter();
  const [docKind, setDocKind] = useState<"cpf" | "cnpj">("cpf");
  const [businessName, setBusinessName] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [phone, setPhone] = useState(defaultPhone);
  const [description, setDescription] = useState("");
  const [zip, setZip] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [stateUf, setStateUf] = useState("");
  const [servesAtHome, setServesAtHome] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const [cnpjChecking, setCnpjChecking] = useState(false);
  const [cnpjResult, setCnpjResult] = useState<CnpjCheckResponse | null>(null);
  const [cnpjError, setCnpjError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleCategory(id: string) {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function validateCnpjLive(rawDoc: string): Promise<boolean> {
    const digits = onlyDigits(rawDoc);
    setCnpjError(null);
    setCnpjResult(null);

    if (!isValidCnpj(digits)) {
      setCnpjError("CNPJ inválido. Confira os 14 números informados.");
      return false;
    }

    setCnpjChecking(true);
    try {
      const res = await fetch(`/api/cnpj/${digits}`);
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCnpjError(data.error || "CNPJ ou CNAE incompatível com a AXPET.");
        return false;
      }
      const checked = data as CnpjCheckResponse;
      setCnpjResult(checked);
      const suggestedName = checked.nomeFantasia || checked.razaoSocial;
      if (!businessName.trim() && suggestedName) {
        setBusinessName(suggestedName);
      }
      if (!zip && checked.address?.zip) {
        setZip(checked.address.zip);
        setStreet(checked.address.street || "");
        setNumber(checked.address.number || "");
        setComplement(checked.address.complement || "");
        setNeighborhood(checked.address.neighborhood || "");
        setCity(checked.address.city || "");
        setStateUf(checked.address.state || "");
      }
      return true;
    } catch {
      setCnpjError("Erro ao consultar CNPJ na Receita Federal.");
      return false;
    } finally {
      setCnpjChecking(false);
    }
  }

  async function handleZipBlur() {
    const cleanZip = onlyDigits(zip);
    if (cleanZip.length !== 8) return;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanZip}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setStreet(data.logradouro || "");
        setNeighborhood(data.bairro || "");
        setCity(data.localidade || "");
        setStateUf(data.uf || "");
      }
    } catch {
      // ignora erro de rede ViaCEP
    } finally {
      setCepLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const digits = onlyDigits(documentNumber);
    if (docKind === "cpf") {
      if (!isValidCpf(digits)) {
        setError("CPF inválido. Confira os 11 dígitos informados.");
        return;
      }
    } else {
      const ok =
        cnpjResult?.valid && cnpjResult.cnpj === digits
          ? true
          : await validateCnpjLive(digits);
      if (!ok) {
        setError(cnpjError || "CNPJ inválido ou CNAE incompatível.");
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/providers/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: docKind === "cnpj" ? "company" : "professional",
          business_name: businessName.trim(),
          document_number: documentNumber,
          phone: phone.trim(),
          description: description.trim(),
          address_zip: zip,
          address_street: street.trim(),
          address_number: number.trim(),
          address_complement: complement.trim(),
          address_neighborhood: neighborhood.trim(),
          address_city: city.trim(),
          address_state: stateUf.trim().toUpperCase(),
          serves_at_home: servesAtHome,
          category_ids: selectedCategories,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Erro ao salvar cadastro profissional.");
        setLoading(false);
        return;
      }

      router.push("/perfil?profissional=1");
      router.refresh();
    } catch {
      setError("Erro de conexão ao enviar cadastro.");
      setLoading(false);
    }
  }

  return (
    <div className="card-axpet mx-auto max-w-2xl p-6 sm:p-8">
      <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
        Ativar Perfil Profissional / Empresa
      </h1>
      <p className="mt-1 text-sm text-[#6E6A78]">
        Escolha se vai atuar com CPF (Autônomo) ou CNPJ (Empresa com loja e
        equipe).
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setDocKind("cpf");
            setDocumentNumber("");
            setCnpjError(null);
            setCnpjResult(null);
          }}
          className={cn(
            "flex items-center gap-3 rounded-2xl border-2 p-4 text-left cursor-pointer",
            docKind === "cpf"
              ? "border-[#FF7A00] bg-[#FFF7EE]"
              : "border-[#5B1A7E]/15 bg-white"
          )}
        >
          <Briefcase className="h-6 w-6 text-[#FF7A00]" />
          <div>
            <p className="font-display font-bold text-[#5B1A7E]">
              Atuar com CPF
            </p>
            <p className="text-xs text-[#6E6A78]">Profissional autônomo</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setDocKind("cnpj");
            setDocumentNumber("");
            setCnpjError(null);
            setCnpjResult(null);
          }}
          className={cn(
            "flex items-center gap-3 rounded-2xl border-2 p-4 text-left cursor-pointer",
            docKind === "cnpj"
              ? "border-[#FF7A00] bg-[#FFF7EE]"
              : "border-[#5B1A7E]/15 bg-white"
          )}
        >
          <Building2 className="h-6 w-6 text-[#FF7A00]" />
          <div>
            <p className="font-display font-bold text-[#5B1A7E]">
              Atuar com CNPJ
            </p>
            <p className="text-xs text-[#6E6A78]">
              Empresa + equipe e loja própria
            </p>
          </div>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              {docKind === "cnpj" ? "CNPJ *" : "CPF *"}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={documentNumber}
                onChange={(e) => {
                  setDocumentNumber(formatCpfCnpj(e.target.value));
                  setCnpjError(null);
                  setCnpjResult(null);
                }}
                onBlur={() => {
                  if (
                    docKind === "cnpj" &&
                    onlyDigits(documentNumber).length === 14
                  ) {
                    validateCnpjLive(documentNumber);
                  }
                }}
                className={cn(
                  "h-11 flex-1 rounded-2xl border bg-[#FBF8FD] px-4 text-sm focus:bg-white focus:outline-none",
                  cnpjError
                    ? "border-2 border-[#E5484D] bg-[#E5484D]/5 text-[#E5484D]"
                    : cnpjResult?.valid
                    ? "border-2 border-[#22A861]"
                    : "border-[#5B1A7E]/20 focus:border-[#FF7A00]"
                )}
              />
              {docKind === "cnpj" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={cnpjChecking}
                  onClick={() => validateCnpjLive(documentNumber)}
                >
                  Validar
                </Button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              {docKind === "cnpj" ? "Nome Fantasia *" : "Nome Profissional *"}
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {docKind === "cnpj" && cnpjChecking && (
          <div className="flex items-center gap-2 rounded-2xl bg-[#EFE6F7] px-4 py-3 text-xs font-bold text-[#5B1A7E]">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF7A00]" />
            Consultando Receita Federal...
          </div>
        )}
        {docKind === "cnpj" && cnpjError && (
          <div className="flex items-start gap-2 rounded-2xl border-2 border-[#E5484D] bg-[#E5484D]/10 p-3 text-xs font-bold text-[#E5484D]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{cnpjError}</span>
          </div>
        )}
        {docKind === "cnpj" && cnpjResult?.valid && (
          <div className="space-y-1 rounded-2xl border border-[#22A861]/40 bg-[#22A861]/10 p-3 text-xs text-[#197A46]">
            <p className="flex items-center gap-1.5 font-extrabold">
              <ShieldCheck className="h-4 w-4" />
              CNPJ verificado ({cnpjResult.situacao}) —{" "}
              {formatCnaeCode(cnpjResult.cnaePrimary)} (
              {cnpjResult.cnaePrimaryDesc})
            </p>
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Telefone / WhatsApp comercial *
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(11) 99999-9999"
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-bold text-[#3D0F57]">
            Categorias de serviço *
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const selected = selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer",
                    selected
                      ? "bg-[#5B1A7E] text-white"
                      : "bg-[#FBF8FD] text-[#5B1A7E] border border-[#5B1A7E]/20"
                  )}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              CEP *{" "}
              {cepLoading && (
                <span className="text-xs text-[#FF7A00]">(...)</span>
              )}
            </label>
            <input
              type="text"
              value={zip}
              onChange={(e) => setZip(e.target.value)}
              onBlur={handleZipBlur}
              placeholder="00000-000"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Rua *
            </label>
            <input
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Número *
            </label>
            <input
              type="text"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Bairro *
            </label>
            <input
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Cidade *
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              UF *
            </label>
            <input
              type="text"
              maxLength={2}
              value={stateUf}
              onChange={(e) => setStateUf(e.target.value.toUpperCase())}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm uppercase focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Complemento
            </label>
            <input
              type="text"
              value={complement}
              onChange={(e) => setComplement(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] px-4 py-3 text-sm font-bold text-[#3D0F57]">
            <input
              type="checkbox"
              checked={servesAtHome}
              onChange={(e) => setServesAtHome(e.target.checked)}
              className="h-4 w-4 accent-[#FF7A00]"
            />
            Atendo em domicílio
          </label>
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            Descrição
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] p-3.5 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={loading}
          disabled={cnpjChecking}
        >
          Enviar cadastro profissional
        </Button>
      </form>
    </div>
  );
}
