import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentPublication } from "@/lib/data";

const priceFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});
const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "long",
  timeZone: "America/Mexico_City",
});

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) notFound();

  const publications = await getCurrentPublication();
  const match = publications
    .flatMap((publication) =>
      publication.items.map((item) => ({ item, publication })),
    )
    .find((entry) => entry.item.id === productId);

  if (!match) notFound();

  const { item, publication } = match;
  const publishedAt = dateFormatter.format(
    new Date(`${publication.publishedAt}T12:00:00Z`),
  );

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
      <PageHeader
        title={item.name}
        description={`${item.category} · ${item.farmer}`}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/market">Volver al mercado</Link>
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="h-64 w-full bg-muted">
          {item.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          )}
        </div>
        <CardHeader className="gap-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-xl">Detalle del producto</CardTitle>
            <Badge variant={item.stock > 0 ? "success" : "warning"}>
              {item.stock > 0 ? `${item.stock} ${item.unit} disponibles` : "Agotado"}
            </Badge>
          </div>
          <p className="text-sm text-muted">Semana {publication.week}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted">Precio por {item.unit}</span>
            <span className="text-lg font-semibold text-foreground">
              {priceFormatter.format(item.price)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted">Unidad de venta</span>
            <span>{item.unit}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted">Productor</span>
            <span>{item.farmer}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted">Publicado</span>
            <span>{publishedAt}</span>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
