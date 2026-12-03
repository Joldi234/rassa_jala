import Link from "next/link";
import { MarketHero } from "@/components/layout/market-hero";
import { CartView } from "@/components/market/cart-view";
import { Button } from "@/components/ui/button";
import { getIvaRate } from "@/lib/config/data";

export default async function CarritoPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const ivaRate = await getIvaRate();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6">
      <MarketHero
        eyebrow="Compra"
        title="Mi carrito"
        description="Revisa los productos y las cantidades antes de confirmar tu pedido."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/market">Seguir comprando</Link>
          </Button>
        }
      />
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <CartView ivaRate={ivaRate} />
    </main>
  );
}
