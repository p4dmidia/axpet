import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUserContext } from "@/lib/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Entrar — AXPET",
};

export default async function EntrarPage() {
  const currentUser = await getCurrentUserContext();
  if (currentUser) {
    redirect("/perfil");
  }

  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-10 sm:py-14">
      <Suspense fallback={<div className="h-96 w-full max-w-md animate-pulse rounded-[20px] bg-white" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
