"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";

const schema = z.object({
  email: z.string().email("Informe um e-mail válido."),
});

type Values = z.infer<typeof schema>;

export default function RecuperarSenhaPage() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        values.email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/redefinir-senha`,
        }
      );
      if (error) {
        setServerError(translateAuthError(error.message));
        return;
      }
      setSent(true);
    } catch {
      setServerError("Erro de conexão ao enviar o e-mail de recuperação.");
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-10 sm:py-14">
      <div className="card-axpet w-full max-w-md p-6 sm:p-8">
        <Link
          href="/entrar"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B1A7E] hover:text-[#FF7A00]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para entrar
        </Link>

        <h1 className="font-display mt-4 text-3xl font-extrabold text-[#5B1A7E]">
          Recuperar senha
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Informe seu e-mail cadastrado para receber o link de redefinição.
        </p>

        {sent ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-4 text-sm font-semibold text-[#22A861]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              Enviamos um link de recuperação para o seu e-mail. Confira também
              a caixa de spam.
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            {serverError && (
              <div className="flex items-start gap-2 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-bold text-[#3D0F57]"
              >
                E-mail
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6A78]" />
                <input
                  id="email"
                  type="email"
                  placeholder="voce@exemplo.com"
                  {...register("email")}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] pr-4 pl-10 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs font-semibold text-[#E5484D]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
              Enviar link de recuperação
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
