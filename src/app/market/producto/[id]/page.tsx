import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Sprout } from "lucide-react";
import { MarketHero } from "@/components/layout/market-hero";
import { AddToCart } from "@/components/market/add-to-cart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionContext } from "@/lib/auth/roles";
import { getCurrentPublication } from "@/lib/data";
import { mxnFormatter } from "@/lib/format";
import { formatMexicanDate } from "@/lib/week";

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) notFound();

  const [publications, session] = await Promise.all([
    getCurrentPublication(),
    getSessionContext(),
  ]);
  const match = publications
    .flatMap((publication) =>
      publication.items.map((item) => ({ item, publication })),
    )
    .find((entry) => entry.item.id === productId);

  if (!match) notFound();

  const { item, publication } = match;
  const publishedAt = formatMexicanDate(publication.publishedAt);
  const isClient = session?.roles.includes("Cliente") ?? false;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6">
      <MarketHero
        eyebrow="Producto de la semana"
        title={item.name}
        description={`${item.category} · ${item.farmer}`}
        meta={
          <Badge variant={item.stock > 0 ? "success" : "warning"}>
            {item.stock > 0 ? `${item.stock} ${item.unit} disponibles` : "Agotado"}
          </Badge>
        }
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/market">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver al mercado
            </Link>
          </Button>
        }
      />

      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card className="overflow-hidden border-border/70">
        <div className="relative aspect-[16/9] w-full bg-primary-soft">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-primary/40">
              <Sprout className="h-16 w-16" aria-hidden="true" />
            </div>
          )}
        </div>
        <CardHeader>
          <CardTitle className="font-serif text-xl">Detalle del producto</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 p-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-primary-soft/50 p-4">
            <p className="text-xs text-muted">Precio por {item.unit}</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-clay-900">
              {mxnFormatter.format(item.price)}
            </p>
          </div>
          <div className="flex flex-col justify-center gap-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted">Unidad de venta</span>
              <span className="font-medium">{item.unit}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted">Productor</span>
              <span className="font-medium">{item.farmer}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted">Publicado</span>
              <span className="font-medium">{publishedAt}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted">Semana</span>
              <span className="font-medium">{publication.week}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {isClient && (
        <Card className="border-primary/20 bg-primary-soft/30">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Agregar al carrito</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 p-4">
            <AddToCart
              item={{
                id_producto_semanal: item.id,
                nombre: item.name,
                precio: item.price,
                unidad: item.unit,
                stock: item.stock,
                imageUrl: item.imageUrl,
                productor: item.farmer,
              }}
            />
          </CardContent>
        </Card>
      )}
    </main>
  );
}
