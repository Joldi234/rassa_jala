export default function CatalogoPage() {
  const productos = [
    { id: "P-001", nombre: "Tomate Saladet", categoria: "Verduras", unidad: "Kilogramo", estado: "Activo", stock: 50 },
    { id: "P-002", nombre: "Cebolla Blanca", categoria: "Verduras", unidad: "Kilogramo", estado: "Activo", stock: 40 },
    { id: "P-003", nombre: "Lechuga Romana", categoria: "Verduras", unidad: "Pieza", estado: "Activo", stock: 30 },
    { id: "P-004", nombre: "Zanahoria", categoria: "Tubérculos", unidad: "Kilogramo", estado: "Activo", stock: 30 },
    { id: "P-005", nombre: "Chile Serrano", categoria: "Verduras", unidad: "Kilogramo", estado: "Activo", stock: 15 },
    { id: "P-006", nombre: "Cilantro", categoria: "Verduras", unidad: "Manojo", estado: "Activo", stock: 25 },
    { id: "P-007", nombre: "Aguacate", categoria: "Frutas", unidad: "Pieza", estado: "Activo", stock: 20 },
    { id: "P-008", nombre: "Manzana", categoria: "Frutas", unidad: "Kilogramo", estado: "Activo", stock: 30 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Catálogo de Productos
          </h1>
          <p className="text-muted text-sm">
            Administra los productos disponibles para la publicación semanal
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button className="flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <span className="h-4 w-4">+</span>
            Nuevo producto
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <div className="relative">
          <input type="text" placeholder="Buscar productos..." className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <select className="rounded-md border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
          <option>Todas las categorías</option>
          <option>Verduras</option>
          <option>Frutas</option>
          <option>Lácteos</option>
          <option>Legumbres</option>
          <option>Hierbas y Especias</option>
          <option>Tubérculos</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {productos.map((producto) => (
          <div key={producto.id} className="rounded-xl border border-border bg-surface p-4 flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-md bg-primary-soft flex items-center justify-center text-primary">
                <span className="text-[10px]">🍅</span>
              </div>
              <div className="flex flex-col">
                <p className="text-sm font-medium text-foreground">{producto.nombre_producto}</p>
                <p className="text-xs text-muted">{producto.categoria}</p>
              </div>
              <span className="text-xs font-medium bg-primary-soft text-primary px-2 py-1 rounded">
                {producto.estado}
              </span>
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Unidad</span>
                <span className="text-sm font-medium text-foreground">{producto.unidad}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Stock</span>
                <span className="font-medium text-foreground">{producto.stock} {producto.unidad === "Kilogramo" ? "kg" : producto.unidad}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { Button } from "@/components/ui/button";