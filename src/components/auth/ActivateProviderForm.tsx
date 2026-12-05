"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, Briefcase, Building2 } from "lucide-react";
import { formatCpfCnpj, onlyDigits } from "@/lib/formatters";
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
  const [type, setType] = useState<"professional" | "company">("professional");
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
  const [loading, setLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleCategory(id: string) {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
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
    setLoading(true);

    try {
      const res = await fetch("/api/providers/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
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
        Ativar Perfil Profissional ou Empresa
      </h1>
      <p className="mt-1 text-sm text-[#6E6A78]">
        Você continua sendo Tutor dos seus pets e passa a oferecer serviços (e
        produtos, se for Empresa) na mesma conta.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setType("professional")}
          className={cn(
            "flex items-center gap-3 rounded-2xl border-2 p-4 text-left cursor-pointer",
            type === "professional"
              ? "border-[#FF7A00] bg-[#FFF7EE]"
              : "border-[#5B1A7E]/15 bg-white"
          )}
        >
          <Briefcase className="h-6 w-6 text-[#FF7A00]" />
          <div>
            <p className="font-display font-bold text-[#5B1A7E]">
              Profissional Autônomo
            </p>
            <p className="text-xs text-[#6E6A78]">Atendimento com CPF</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setType("company")}
          className={cn(
            "flex items-center gap-3 rounded-2xl border-2 p-4 text-left cursor-pointer",
            type === "company"
              ? "border-[#FF7A00] bg-[#FFF7EE]"
              : "border-[#5B1A7E]/15 bg-white"
          )}
        >
          <Building2 className="h-6 w-6 text-[#FF7A00]" />
          <div>
            <p className="font-display font-bold text-[#5B1A7E]">Empresa</p>
            <p className="text-xs text-[#6E6A78]">
              CNPJ + equipe e loja própria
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
              {type === "company" ? "Nome Fantasia *" : "Nome Profissional *"}
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              {type === "company" ? "CNPJ *" : "CPF *"}
            </label>
            <input
              type="text"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(formatCpfCnpj(e.target.value))}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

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
              CEP * {cepLoading && <span className="text-xs text-[#FF7A00]">(...)</span>}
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

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Enviar cadastro profissional
        </Button>
      </form>
    </div>
  );
}
