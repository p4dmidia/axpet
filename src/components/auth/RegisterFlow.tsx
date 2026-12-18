"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  PawPrint,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  formatCpfCnpj,
  onlyDigits,
  translateAuthError,
} from "@/lib/formatters";
import {
  formatCnaeCode,
  isValidCnpj,
  isValidCpf,
} from "@/lib/document-validation";
import type { CnpjCheckResponse } from "@/app/api/cnpj/[cnpj]/route";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface ServiceCategoryOption {
  id: string;
  name: string;
  slug: string;
}

type MainAccountType = "tutor" | "provider";
type DocKind = "cpf" | "cnpj";

export function RegisterFlow({
  categories,
}: {
  categories: ServiceCategoryOption[];
}) {
  const router = useRouter();
  const errorBoxRef = useRef<HTMLDivElement>(null);

  const [accountType, setAccountType] = useState<MainAccountType>("tutor");
  const [docKind, setDocKind] = useState<DocKind>("cpf");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailConfirmationNotice, setEmailConfirmationNotice] = useState(false);

  // Validação CNPJ/CNAE
  const [cnpjChecking, setCnpjChecking] = useState(false);
  const [cnpjResult, setCnpjResult] = useState<CnpjCheckResponse | null>(null);
  const [cnpjError, setCnpjError] = useState<string | null>(null);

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
  const [acceptedLegal, setAcceptedLegal] = useState(false);

  function showError(msg: string) {
    setError(msg);
    setTimeout(() => {
      errorBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }

  async function handleGoogleRegister() {
    setError(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const targetNext =
        accountType === "provider" ? "/ativar-profissional" : "/perfil";
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        targetNext
      )}`;
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthErr) {
        showError(translateAuthError(oauthErr.message));
        setGoogleLoading(false);
      }
    } catch {
      showError("Não foi possível iniciar o cadastro com Google.");
      setGoogleLoading(false);
    }
  }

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
      setCnpjError(
        "CNPJ inválido. Confira os 14 números informados (dígitos verificadores não conferem)."
      );
      return false;
    }

    setCnpjChecking(true);
    try {
      const res = await fetch(`/api/cnpj/${digits}`);
      const data = await res.json();

      if (!res.ok || !data.valid) {
        setCnpjError(
          data.error ||
            "CNPJ rejeitado na verificação de segurança (situação ou CNAE incompatível)."
        );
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
      setCnpjError("Erro de conexão ao consultar CNPJ na Receita Federal.");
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
      // Usuário pode preencher manualmente se ViaCEP falhar
    } finally {
      setCepLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      showError("Informe seu nome completo.");
      return;
    }
    if (!email.includes("@")) {
      showError("Informe um e-mail válido.");
      return;
    }
    if (password.length < 6) {
      showError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      showError("As senhas não coincidem.");
      return;
    }
    if (!acceptedLegal) {
      showError(
        "Você precisa concordar com os Termos de Uso, Política de Privacidade e LGPD para criar sua conta."
      );
      return;
    }

    if (accountType === "provider") {
      if (businessName.trim().length < 2) {
        showError("Informe o nome comercial ou profissional.");
        return;
      }

      const docDigits = onlyDigits(documentNumber);
      if (docKind === "cpf") {
        if (!isValidCpf(docDigits)) {
          showError("CPF inválido. Confira os 11 dígitos informados.");
          return;
        }
      } else {
        // Garante verificação de CNPJ + CNAE ANTES de criar qualquer conta no sistema!
        const ok =
          cnpjResult?.valid && cnpjResult.cnpj === docDigits
            ? true
            : await validateCnpjLive(docDigits);

        if (!ok) {
          showError(
            cnpjError ||
              "O CNPJ informado não passou na validação de segurança/CNAE. Corrija o CNPJ antes de prosseguir."
          );
          return;
        }
      }

      if (onlyDigits(phone).length < 10) {
        showError("Informe um telefone/WhatsApp com DDD.");
        return;
      }
      if (
        onlyDigits(zip).length !== 8 ||
        !street.trim() ||
        !number.trim() ||
        !city.trim() ||
        stateUf.trim().length !== 2
      ) {
        showError(
          "Preencha o endereço completo (CEP, rua, número, bairro, cidade e UF)."
        );
        return;
      }
      if (selectedCategories.length === 0) {
        showError("Selecione pelo menos uma categoria de atendimento.");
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
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/perfil`,
        },
      });

      if (signUpError) {
        showError(translateAuthError(signUpError.message));
        setLoading(false);
        return;
      }

      if (signUpData.session && signUpData.user) {
        const userId = signUpData.user.id;

        await supabase
          .from("profiles")
          .update({
            full_name: fullName.trim(),
            phone: phone.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId);

        if (accountType === "provider") {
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
            showError(
              payload.error ||
                "Conta criada, mas houve erro na validação dos dados profissionais."
            );
            setLoading(false);
            return;
          }
        }

        router.push("/perfil?bemvindo=1");
        router.refresh();
        return;
      }

      setEmailConfirmationNotice(true);
      setLoading(false);
    } catch {
      showError("Erro de conexão ao criar conta. Tente novamente.");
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
          que confirmar, faça login para acessar sua conta.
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
          Escolha como você quer entrar — tutores também podem ativar perfil
          profissional depois
        </p>
      </div>

      {/* Seletor unificado (2 perfis: Tutor ou Profissional/Empresa) */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setAccountType("tutor")}
          className={cn(
            "flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer",
            accountType === "tutor"
              ? "border-[#FF7A00] bg-[#FFF7EE] shadow-[0_6px_18px_-6px_rgba(255,122,0,0.3)]"
              : "border-[#5B1A7E]/15 bg-white hover:border-[#5B1A7E]/40"
          )}
        >
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              accountType === "tutor"
                ? "bg-brand-orange-gradient text-white"
                : "bg-[#EFE6F7] text-[#5B1A7E]"
            )}
          >
            <PawPrint className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-base font-bold text-[#5B1A7E]">
              Tutor de Pet
            </p>
            <p className="text-xs text-[#6E6A78]">
              Cadastre seus pets, carteirinha, agende serviços e compre na loja
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setAccountType("provider")}
          className={cn(
            "flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer",
            accountType === "provider"
              ? "border-[#FF7A00] bg-[#FFF7EE] shadow-[0_6px_18px_-6px_rgba(255,122,0,0.3)]"
              : "border-[#5B1A7E]/15 bg-white hover:border-[#5B1A7E]/40"
          )}
        >
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              accountType === "provider"
                ? "bg-brand-orange-gradient text-white"
                : "bg-[#EFE6F7] text-[#5B1A7E]"
            )}
          >
            <Building2 className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-base font-bold text-[#5B1A7E]">
              Profissional / Empresa
            </p>
            <p className="text-xs text-[#6E6A78]">
              Autônomos (CPF) e Petshops/Clínicas (CNPJ com loja e equipe)
            </p>
          </div>
        </button>
      </div>

      {/* Cadastro rápido com Google (direciona conforme o perfil selecionado) */}
      <div className="mt-5 space-y-2">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          loading={googleLoading}
          disabled={loading}
          onClick={handleGoogleRegister}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
            />
          </svg>
          {accountType === "provider"
            ? "Continuar com Google como Profissional / Empresa"
            : "Continuar com Google como Tutor"}
        </Button>
        <p className="text-center text-[11px] text-[#6E6A78]">
          {accountType === "provider"
            ? "Após entrar com o Google, você completará seu CPF/CNPJ e dados comerciais."
            : "Cria sua conta de Tutor em 1 clique usando seu e-mail do Google."}
        </p>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#5B1A7E]/10" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-[#6E6A78]">
              ou cadastre-se com e-mail e senha
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div
          ref={errorBoxRef}
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#E5484D]/40 bg-[#E5484D]/10 p-4 text-sm font-semibold text-[#E5484D]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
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
              Telefone / WhatsApp{" "}
              {accountType === "provider" ? "*" : "(opcional)"}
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

        {/* Bloco Profissional / Empresa */}
        {accountType === "provider" && (
          <div className="space-y-4 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#5B1A7E]">
                <MapPin className="h-5 w-5 text-[#FF7A00]" />
                Dados Profissionais / Empresa
              </h2>

              <div className="inline-flex rounded-full border border-[#5B1A7E]/20 bg-white p-1">
                <button
                  type="button"
                  onClick={() => {
                    setDocKind("cpf");
                    setDocumentNumber("");
                    setCnpjError(null);
                    setCnpjResult(null);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer",
                    docKind === "cpf"
                      ? "bg-[#5B1A7E] text-white"
                      : "text-[#5B1A7E]"
                  )}
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  CPF (Autônomo)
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
                    "inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer",
                    docKind === "cnpj"
                      ? "bg-[#5B1A7E] text-white"
                      : "text-[#5B1A7E]"
                  )}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  CNPJ (Empresa + Loja)
                </button>
              </div>
            </div>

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
                      const formatted = formatCpfCnpj(e.target.value);
                      setDocumentNumber(formatted);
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
                    placeholder={
                      docKind === "cnpj"
                        ? "00.000.000/0001-00"
                        : "000.000.000-00"
                    }
                    className={cn(
                      "h-11 flex-1 rounded-2xl border bg-white px-4 text-sm focus:outline-none",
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
                  {docKind === "cnpj"
                    ? "Nome Fantasia *"
                    : "Nome Profissional *"}
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={
                    docKind === "cnpj"
                      ? "Ex.: Petshop Patinhas Felizes"
                      : "Ex.: Rafael Passeador"
                  }
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-white px-4 text-sm focus:border-[#FF7A00] focus:outline-none"
                />
              </div>
            </div>

            {/* Retorno da verificação de CNPJ / CNAE */}
            {docKind === "cnpj" && cnpjChecking && (
              <div className="flex items-center gap-2 rounded-2xl bg-[#EFE6F7] px-4 py-3 text-xs font-bold text-[#5B1A7E]">
                <Loader2 className="h-4 w-4 animate-spin text-[#FF7A00]" />
                Consultando situação e CNAE na Receita Federal...
              </div>
            )}

            {docKind === "cnpj" && cnpjError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border-2 border-[#E5484D] bg-[#E5484D]/10 p-3.5 text-xs font-bold text-[#E5484D]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{cnpjError}</span>
              </div>
            )}

            {docKind === "cnpj" && cnpjResult?.valid && (
              <div className="space-y-1 rounded-2xl border border-[#22A861]/40 bg-[#22A861]/10 p-3.5 text-xs text-[#197A46]">
                <p className="flex items-center gap-1.5 font-extrabold">
                  <ShieldCheck className="h-4 w-4" />
                  CNPJ verificado na Receita Federal ({cnpjResult.situacao})
                </p>
                <p>
                  <strong>Razão Social:</strong> {cnpjResult.razaoSocial}
                </p>
                <p>
                  <strong>CNAE Principal:</strong>{" "}
                  {formatCnaeCode(cnpjResult.cnaePrimary)} —{" "}
                  {cnpjResult.cnaePrimaryDesc}
                </p>
              </div>
            )}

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
                  CEP *{" "}
                  {cepLoading && (
                    <span className="text-xs text-[#FF7A00]">(buscando...)</span>
                  )}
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

        <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#5B1A7E]/15 bg-[#FBF8FD] p-3.5 text-xs leading-relaxed text-[#2B2B33]">
          <input
            type="checkbox"
            checked={acceptedLegal}
            onChange={(e) => setAcceptedLegal(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#FF7A00]"
          />
          <span>
            Li e concordo com os{" "}
            <Link
              href="/termos"
              target="_blank"
              className="font-bold text-[#5B1A7E] underline hover:text-[#FF7A00]"
            >
              Termos de Uso
            </Link>
            , a{" "}
            <Link
              href="/privacidade"
              target="_blank"
              className="font-bold text-[#5B1A7E] underline hover:text-[#FF7A00]"
            >
              Política de Privacidade
            </Link>{" "}
            e o tratamento dos meus dados conforme a{" "}
            <Link
              href="/lgpd"
              target="_blank"
              className="font-bold text-[#5B1A7E] underline hover:text-[#FF7A00]"
            >
              LGPD
            </Link>
            . *
          </span>
        </label>

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={loading}
          disabled={cnpjChecking}
        >
          {accountType === "tutor"
            ? "Criar minha conta de Tutor"
            : docKind === "cnpj"
            ? "Cadastrar Empresa (CNPJ)"
            : "Cadastrar Profissional (CPF)"}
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
