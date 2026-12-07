import { getCurrentUserContext } from "@/lib/auth";
import { CartCheckoutView } from "@/components/shop/CartCheckoutView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Carrinho — AXPET",
};

export default async function CarrinhoPage() {
  const user = await getCurrentUserContext();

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

      <CartCheckoutView isLoggedIn={Boolean(user)} />
    </div>
  );
}
