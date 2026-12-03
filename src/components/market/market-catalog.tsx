"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import type { CurrentCatalogItem } from "@/lib/data";
import { mxnFormatter } from "@/lib/format";

type MarketCatalogProps = {
  items: CurrentCatalogItem[];
  categories: string[];
};

function catalogCard(item: CurrentCatalogItem) {
  return (
    <Card className="group overflow-hidden border-border/70 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-primary-soft">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-serif text-4xl text-primary/40">
            {item.name.charAt(0).toUpperCase() || "?"}
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm">
          {item.category}
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-serif text-lg leading-tight">{item.name}</h2>
          <Badge variant={item.stock > 0 ? "success" : "warning"} size="sm" className="shrink-0">
            {item.stock > 0 ? `${item.stock} ${item.unit}` : "Agotado"}
          </Badge>
        </div>
        <p className="text-xs text-muted">Por {item.farmer}</p>
        <div className="flex items-end justify-between gap-3 border-t border-border pt-3">
          <div>
            <p className="text-xs text-muted">Precio de la semana</p>
            <p className="text-lg font-semibold text-clay-900">
              {mxnFormatter.format(item.price)}
              <span className="text-xs font-normal text-muted"> / {item.unit}</span>
            </p>
          </div>
          <Button asChild size="sm" variant={item.stock > 0 ? "default" : "outline"}>
            <Link href={`/market/producto/${item.id}`}>
              Ver detalle
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function MarketCatalog({ items, categories }: MarketCatalogProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  const normalizedQuery = query.trim().toLocaleLowerCase("es-MX");
  const visibleItems = items.filter((item) => {
    const matchesCategory = !category || item.category === category;
    const searchable = `${item.name} ${item.farmer}`.toLocaleLowerCase("es-MX");
    return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
  });

  const hasFilters = Boolean(normalizedQuery || category);

  return (
    <>
      <Card className="sticky top-2 z-20 border-border/70 bg-surface/95 p-4 shadow-sm backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar producto o productor"
            aria-label="Buscar producto o productor"
            prefix={<Search className="h-4 w-4 text-muted" />}
            className="sm:flex-1"
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filtrar por categoría"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-56"
          >
            <option value="">Todas las categorías</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setQuery("");
                setCategory("");
              }}
            >
              Limpiar
            </Button>
          )}
        </div>
        <p className="mt-3 text-xs text-muted">
          Mostrando {visibleItems.length} de {items.length}{" "}
          {items.length === 1 ? "producto" : "productos"}
        </p>
      </Card>

      {visibleItems.length === 0 ? (
        <Card className="border-dashed border-border bg-surface/60">
          <EmptyState
            title="No hay productos disponibles"
            description="Todavía no hay publicaciones activas para esta semana o los filtros no coinciden."
            icon={<Search className="h-5 w-5" aria-hidden="true" />}
            action={
              hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setCategory("");
                  }}
                >
                  Limpiar filtros
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map(catalogCard)}
        </div>
      )}
    </>
  );
}
