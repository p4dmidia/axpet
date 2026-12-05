"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  PawPrint,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  formatCpfCnpj,
  onlyDigits,
  translateAuthError,
} from "@/lib/formatters";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface ServiceCategoryOption {
  id: string;
  name: string;
  slug: string;
}

type AccountType = "tutor" | "professional" | "company";

const ACCOUNT_OPTIONS: {
  id: AccountType;
  title: string;
  subtitle: string;
  icon: typeof PawPrint;
}[] = [
  {
    id: "tutor",
    title: "Tutor de Pet",
    subtitle: "Cadastre seus pets, agende serviços e interaja",
    icon: PawPrint,
  },
  {
    id: "professional",
    title: "Profissional",
    subtitle: "Passeador, adestrador, cuidador ou vet autônomo",
    icon: Briefcase,
  },
  {
    id: "company",
    title: "Empresa",
    subtitle: "Petshop, clínica, hotel ou creche + loja própria",
    icon: Building2,
  },
];

export function RegisterFlow({
  categories,
}: {
  categories: ServiceCategoryOption[];
}) {
  const router = useRouter();
  const [accountType, setAccountType] = useState<AccountType>("tutor");
  const [loading, setLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailConfirmationNotice, setEmailConfirmationNotice] = useState(false);

  // Dados comuns
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Dados Profissional / Empresa
  const [businessName, setBusinessName] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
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
      // Usuário pode preencher manualmente se ViaCEP falhar
    } finally {
      setCepLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Informe seu nome completo.");
      return;
    }
    if (!email.includes("@")) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    if (accountType !== "tutor") {
      if (businessName.trim().length < 2) {
        setError("Informe o nome comercial ou profissional.");
        return;
      }
      const docDigits = onlyDigits(documentNumber);
      if (accountType === "professional" && docDigits.length !== 11) {
        setError("Informe um CPF válido com 11 dígitos.");
        return;
      }
      if (accountType === "company" && docDigits.length !== 14) {
        setError("Informe um CNPJ válido com 14 dígitos.");
        return;
      }
      if (onlyDigits(phone).length < 10) {
        setError("Informe um telefone/WhatsApp com DDD.");
        return;
      }
      if (onlyDigits(zip).length !== 8 || !street.trim() || !number.trim() || !city.trim() || stateUf.trim().length !== 2) {
        setError("Preencha o endereço completo (CEP, rua, número, bairro, cidade e UF).");
        return;
      }
      if (selectedCategories.length === 0) {
        setError("Selecione pelo menos uma categoria de atendimento.");
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/perfil`,
        },
      });

      if (signUpError) {
        setError(translateAuthError(signUpError.message));
        setLoading(false);
        return;
      }

      // Se sessão já ficou ativa (sem confirmação obrigatória de e-mail)
      if (signUpData.session) {
        await supabase
          .from("profiles")
          .update({
            full_name: fullName.trim(),
            phone: phone.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", signUpData.user!.id);

        if (accountType !== "tutor") {
          const res = await fetch("/api/providers/onboarding", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: accountType,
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
            setError(payload.error || "Conta criada, mas houve erro ao salvar os dados profissionais.");
            setLoading(false);
            return;
          }
        }

        router.push("/perfil?bemvindo=1");
        router.refresh();
        return;
      }

      // Caso o projeto Supabase exija confirmação de e-mail antes de abrir sessão
      setEmailConfirmationNotice(true);
      setLoading(false);
    } catch {
      setError("Erro de conexão ao criar conta. Tente novamente.");
      setLoading(false);
    }
  }

  if (emailConfirmationNotice) {
    return (
      <div className="card-axpet mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#22A861]/15 text-[#22A861]">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h1 className="font-display mt-4 text-3xl font-extrabold text-[#5B1A7E]">
          Confirme seu e-mail!
        </h1>
        <p className="mt-2 text-sm text-[#6E6A78]">
          Enviamos um link de confirmação para <strong>{email}</strong>. Assim
          que confirmar, faça login para acessar sua conta{" "}
          {accountType !== "tutor"
            ? "e finalizar seu perfil profissional em /ativar-profissional."
            : "e cadastrar seu pet."}
        </p>
        <div className="mt-6">
          <Link
            href="/entrar"
            className="bg-brand-orange-gradient inline-flex h-11 items-center justify-center rounded-full px-6 text-sm font-bold text-white"
          >
            Ir para Entrar
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card-axpet mx-auto w-full max-w-2xl p-6 sm:p-8">
      <div className="text-center">
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Criar conta na AXPET
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Escolha como você quer começar — tutores também podem ativar perfil
          profissional depois
        </p>
      </div>

      {/* Seletor dos 3 perfis */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {ACCOUNT_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = accountType === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAccountType(opt.id)}
              className={cn(
                "flex flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer",
                active
                  ? "border-[#FF7A00] bg-[#FFF7EE] shadow-[0_6px_18px_-6px_rgba(255,122,0,0.3)]"
                  : "border-[#5B1A7E]/15 bg-white hover:border-[#5B1A7E]/40"
              )}
            >
              <span
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl",
                  active
                    ? "bg-brand-orange-gradient text-white"
                    : "bg-[#EFE6F7] text-[#5B1A7E]"
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-base font-bold text-[#5B1A7E]">
                  {opt.title}
                </p>
                <p className="text-xs text-[#6E6A78]">{opt.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Nome completo *
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex.: Camila Souza"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Telefone / WhatsApp {accountType !== "tutor" ? "*" : "(opcional)"}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(11) 99999-9999"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
            E-mail *
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
            className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Senha *
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
              Confirmar senha *
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a senha"
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] px-4 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Campos extras para Profissional ou Empresa */}
        {accountType !== "tutor" && (
          <div className="space-y-4 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-5">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#5B1A7E]">
              <MapPin className="h-5 w-5 text-[#FF7A00]" />
              Dados {accountType === "company" ? "da Empresa" : "do Profissional"}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  {accountType === "company"
                    ? "Nome Fantasia *"
                    : "Nome Profissional *"}
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={
                    accountType === "company"
                      ? "Ex.: Petshop Patinhas Felizes"
                      : "Ex.: Rafael Passeador"
                  }
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  {accountType === "company" ? "CNPJ *" : "CPF *"}
                </label>
                <input
                  type="text"
                  value={documentNumber}
                  onChange={(e) =>
                    setDocumentNumber(formatCpfCnpj(e.target.value))
                  }
                  placeholder={
                    accountType === "company"
                      ? "00.000.000/0001-00"
                      : "000.000.000-00"
                  }
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#3D0F57]">
                Categorias de atendimento *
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
                        "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                        selected
                          ? "bg-[#5B1A7E] text-white"
                          : "bg-white text-[#5B1A7E] border border-[#5B1A7E]/20 hover:bg-[#EFE6F7]"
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
                  CEP * {cepLoading && <span className="text-xs text-[#FF7A00]">(buscando...)</span>}
                </label>
                <input
                  type="text"
                  value={zip}
                  onChange={(e) => setZip(e.target.value)}
                  onBlur={handleZipBlur}
                  placeholder="00000-000"
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Rua / Avenida *
                </label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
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
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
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
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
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
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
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
                  placeholder="SP"
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm uppercase focus:border-[#FF7A00] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-[#3D0F57]">
                  Complemento (opcional)
                </label>
                <input
                  type="text"
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  placeholder="Sala, bloco..."
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-2xl border border-[#5B1A7E]/15 bg-white px-4 py-3 text-sm font-bold text-[#3D0F57]">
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
                Sobre o seu trabalho (opcional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Conte brevemente sobre sua experiência, estrutura e diferenciais..."
                className="w-full rounded-2xl border border-[#5B1A7E]/20 bg-white p-3.5 text-sm focus:border-[#FF7A00] focus:outline-none"
              />
            </div>
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          {accountType === "tutor"
            ? "Criar minha conta de Tutor"
            : accountType === "professional"
            ? "Cadastrar como Profissional"
            : "Cadastrar minha Empresa"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#6E6A78]">
        Já tem uma conta?{" "}
        <Link
          href="/entrar"
          className="font-bold text-[#5B1A7E] hover:text-[#FF7A00] hover:underline"
        >
          Entrar agora
        </Link>
      </p>
    </div>
  );
}
