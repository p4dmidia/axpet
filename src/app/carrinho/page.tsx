import { cookies } from "next/headers";
import { getCurrentUserContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { CartCheckoutView } from "@/components/shop/CartCheckoutView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Carrinho — AXPET",
};

export default async function CarrinhoPage() {
  const [user, cookieStore] = await Promise.all([
    getCurrentUserContext(),
    cookies(),
  ]);
  const initialPartnerCode = cookieStore.get("axpet_ref")?.value ?? "";

  let initialCpfCnpj = "";
  if (user) {
    try {
      const admin = createAdminClient();
      const [{ data: prof }, { data: prov }] = await Promise.all([
        admin.from("profiles").select("*").eq("id", user.userId).maybeSingle(),
        admin
          .from("providers")
          .select("document_number")
          .eq("user_id", user.userId)
          .maybeSingle(),
      ]);
      initialCpfCnpj =
        (prof?.document_number as string | null | undefined) ||
        (prov?.document_number as string | null | undefined) ||
        "";
    } catch {
      initialCpfCnpj = "";
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#5B1A7E]">
          Meu Carrinho
        </h1>
        <p className="mt-1 text-sm text-[#6E6A78]">
          Você pode comprar produtos de várias lojas em um único checkout.
        </p>
      </div>

      <CartCheckoutView
        isLoggedIn={Boolean(user)}
        initialPartnerCode={initialPartnerCode}
        initialCpfCnpj={initialCpfCnpj}
      />
    </div>
  );
}
