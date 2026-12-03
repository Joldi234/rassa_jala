import Link from "next/link";
import { connection } from "next/server";
import { Layers, Sprout, Store } from "lucide-react";
import { MarketHero } from "@/components/layout/market-hero";
import { CartLink } from "@/components/market/cart-link";
import { MarketCatalog } from "@/components/market/market-catalog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentPublication } from "@/lib/data";

export default async function MarketPage() {
  await connection();
  const publications = await getCurrentPublication();
  const items = publications.flatMap((publication) => publication.items);
  const categories = [...new Set(items.map((item) => item.category))].sort((a, b) =>
    a.localeCompare(b, "es-MX"),
  );
  const farmers = new Set(items.map((item) => item.farmer)).size;
  const week = items[0]?.week;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <MarketHero
        eyebrow="Publicación semanal"
        title="Mercado de la semana"
        description="Productos frescos publicados por productores de la región."
        meta={
          week ? (
            <span className="w-fit rounded-full border border-primary-foreground/30 bg-primary-foreground/10 px-3 py-1 text-xs font-medium">
              Semana {week}
            </span>
          ) : null
        }
        action={
          <>
            <CartLink />
            <Button asChild variant="secondary" size="sm">
              <Link href="/market/pedidos">Mis pedidos</Link>
            </Button>
          </>
        }
      />

      <section className="grid grid-cols-3 gap-3" aria-label="Resumen del mercado">
        <Card className="border-border/70 p-4">
          <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="mt-2 text-2xl font-semibold text-foreground">{items.length}</p>
          <p className="text-xs text-muted">Productos</p>
        </Card>
        <Card className="border-border/70 p-4">
          <Store className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="mt-2 text-2xl font-semibold text-foreground">{categories.length}</p>
          <p className="text-xs text-muted">Categorías</p>
        </Card>
        <Card className="border-border/70 p-4">
          <Sprout className="h-4 w-4 text-primary" aria-hidden="true" />
          <p className="mt-2 text-2xl font-semibold text-foreground">{farmers}</p>
          <p className="text-xs text-muted">Productores</p>
        </Card>
      </section>

      <MarketCatalog items={items} categories={categories} />
    </main>
  );
}
