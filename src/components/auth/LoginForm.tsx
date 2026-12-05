"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";

const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/perfil";
  const callbackError = searchParams.get("erro");

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(
    callbackError === "auth_callback"
      ? "Não foi possível concluir o login. Tente novamente."
      : null
  );
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email.trim(),
        password: values.password,
      });

      if (error) {
        setServerError(translateAuthError(error.message));
        return;
      }

      const safeNext = nextPath.startsWith("/") ? nextPath : "/perfil";
      router.push(safeNext);
      router.refresh();
    } catch {
      setServerError("Erro de conexão ao tentar entrar. Verifique sua internet.");
    }
  }

  async function handleGoogleLogin() {
    setServerError(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath.startsWith("/") ? nextPath : "/perfil"
      )}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        setServerError(translateAuthError(error.message));
        setGoogleLoading(false);
      }
    } catch {
      setServerError("Não foi possível iniciar o login com Google.");
      setGoogleLoading(false);
    }
  }

  return (
    <div className="card-axpet mx-auto w-full max-w-md p-6 sm:p-8">
      <div className="text-center">
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Entrar na AXPET
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Acesse sua conta de tutor, profissional ou empresa
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/10 p-3.5 text-sm font-semibold text-[#E5484D]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="mt-6">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          loading={googleLoading}
          disabled={isSubmitting}
          onClick={handleGoogleLogin}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
            />
          </svg>
          Continuar com Google
        </Button>
      </div>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#5B1A7E]/15" />
        <span className="text-xs font-bold text-[#6E6A78] uppercase">ou</span>
        <span className="h-px flex-1 bg-[#5B1A7E]/15" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
              autoComplete="email"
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

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-sm font-bold text-[#3D0F57]"
            >
              Senha
            </label>
            <Link
              href="/recuperar-senha"
              className="text-xs font-bold text-[#FF7A00] hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E6A78]" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Sua senha"
              {...register("password")}
              className="h-11 w-full rounded-2xl border border-[#5B1A7E]/20 bg-[#FBF8FD] pr-11 pl-10 text-sm text-[#2B2B33] focus:border-[#FF7A00] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6E6A78] hover:text-[#5B1A7E]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs font-semibold text-[#E5484D]">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full"
          size="lg"
          loading={isSubmitting}
          disabled={googleLoading}
        >
          Entrar
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#6E6A78]">
        Ainda não tem conta?{" "}
        <Link
          href="/cadastro"
          className="font-bold text-[#5B1A7E] hover:text-[#FF7A00] hover:underline"
        >
          Criar conta grátis
        </Link>
      </p>
    </div>
  );
}
