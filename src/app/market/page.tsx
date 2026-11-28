import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { getCurrentPublication, type CurrentCatalogItem } from "@/lib/data";

const priceFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

type MarketSearchParams = {
  q?: string | string[];
  categoria?: string | string[];
};

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function catalogCard(item: CurrentCatalogItem) {
  return (
    <Card key={item.id} className="overflow-hidden">
      <div className="h-36 w-full bg-muted">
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
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{item.name}</CardTitle>
          <Badge variant={item.stock > 0 ? "success" : "warning"}>
            {item.stock > 0 ? `${item.stock} ${item.unit}` : "Agotado"}
          </Badge>
        </div>
        <p className="text-xs text-muted">{item.farmer}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 text-sm">
        <span>{item.category}</span>
        <span className="font-semibold text-foreground">
          {priceFormatter.format(item.price)} / {item.unit}
        </span>
      </CardContent>
      <CardFooter className="justify-between gap-2">
        <span className="text-xs text-muted">Semana {item.week}</span>
        <Button asChild size="sm" variant="outline">
          <Link href={`/market/producto/${item.id}`}>Ver detalle</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default async function MarketPage({
  searchParams,
}: {
  searchParams: Promise<MarketSearchParams>;
}) {
  const params = await searchParams;
  const query = firstValue(params.q).trim();
  const category = firstValue(params.categoria);
  const publications = await getCurrentPublication();
  const items = publications.flatMap((publication) => publication.items);
  const categories = [...new Set(items.map((item) => item.category))].sort((a, b) =>
    a.localeCompare(b, "es-MX"),
  );

  const normalizedQuery = query.toLocaleLowerCase("es-MX");
  const visibleItems = items.filter((item) => {
    const matchesCategory = !category || item.category === category;
    const searchable = `${item.name} ${item.farmer}`.toLocaleLowerCase("es-MX");
    return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
  });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <PageHeader
        title="Mercado de la semana"
        description="Productos publicados esta semana por productores de la región."
      />

      <form action="/market" method="get" className="flex flex-col gap-2 sm:flex-row">
        <Input
          name="q"
          defaultValue={query}
          placeholder="Buscar producto o productor"
          aria-label="Buscar producto o productor"
        />
        <select
          name="categoria"
          defaultValue={category}
          aria-label="Filtrar por categoría"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Todas las categorías</option>
          {categories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <Button type="submit">Filtrar</Button>
        {(query || category) && (
          <Button asChild variant="ghost">
            <Link href="/market">Limpiar</Link>
          </Button>
        )}
      </form>

      {visibleItems.length === 0 ? (
        <EmptyState
          title="No hay productos disponibles"
          description="Todavía no hay publicaciones activas para esta semana o los filtros no coinciden."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map(catalogCard)}
        </div>
      )}
    </main>
  );
}
