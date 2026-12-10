import { requireProviderContext } from "@/lib/provider-auth";
import { ProviderProfileEditor } from "@/components/panel/ProviderProfileEditor";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Minha Página — Painel AXPET",
};

export default async function PainelPerfilPage() {
  const { user, provider } = await requireProviderContext();

  return <ProviderProfileEditor userId={user.userId} provider={provider} />;
}
