"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, CheckCircle2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";

const schema = z
  .object({
    password: z.string().min(6, "A nova senha deve ter pelo menos 6 caracteres."),
    confirmPassword: z.string().min(6, "Confirme sua nova senha."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

type Values = z.infer<typeof schema>;

export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [done, setDone] = useState(false);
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
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });
      if (error) {
        setServerError(translateAuthError(error.message));
        return;
      }
      setDone(true);
      setTimeout(() => {
        router.push("/perfil");
        router.refresh();
      }, 1500);
    } catch {
      setServerError("Não foi possível atualizar sua senha.");
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-10 sm:py-14">
      <div className="card-axpet w-full max-w-md p-6 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Definir nova senha
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Escolha uma senha segura para sua conta AXPET.
        </p>

        {done ? (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-[#22A861]/30 bg-[#22A861]/10 p-4 text-sm font-semibold text-[#22A861]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Senha atualizada com sucesso! Redirecionando...</span>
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
                htmlFor="password"
                className="mb-1.5 block text-sm font-bold text-[#3D0F57]"
              >
                Nova senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6A78]" />
                <input
                  id="password"
                  type="password"
                  {...register("password")}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] pr-4 pl-10 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-semibold text-[#E5484D]">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1.5 block text-sm font-bold text-[#3D0F57]"
              >
                Confirmar nova senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6A78]" />
                <input
                  id="confirmPassword"
                  type="password"
                  {...register("confirmPassword")}
                  className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] pr-4 pl-10 text-sm focus:border-[#FF7A00] focus:bg-white focus:outline-none"
                />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs font-semibold text-[#E5484D]">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
              Salvar nova senha
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
