export default function PublicarPage() {
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-4">
        <button className="flex items-center gap-2 rounded-md p-2 text-muted hover:bg-accent hover:text-accent-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Publicar semanal</h1>
        <div className="w-8" />
      </header>
      <main className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-foreground">
              Publicación semanal #{semanaActual}
            </h3>
            <p className="text-sm text-muted">
              Tus productos estarán disponibles para la semana del 9 al 15 de noviembre.
            </p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm font-medium text-muted">Semana activa</span>
              <span className="text-sm font-medium text-primary">2026-W45</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">Producto</label>
              <select className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option>Seleccionar producto...</option>
                {productos.map(p => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">Cantidad</label>
              <input type="number" className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" placeholder="Cantidad en unidades" />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-foreground">Precio unitario</span>
              <span className="text-sm text-muted">Por {unidadSeleccionada?.tipo || "unidad"}</span>
            </div>
            <input type="number" className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" placeholder="0.00" />
          </div>

          <div className="mt-6">
            <h4 className="text-sm font-medium text-muted uppercase tracking-wider">Descripción del producto</h3>
            <textarea className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" rows={4} placeholder="Describe las características de este producto..."></textarea>
          </div>

          <div className="mt-8">
            <Button className="flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              <span className="h-4 w-4">+</span>
              Publicar
            </Button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Productos en esta publicación
        </h3>
        {productosPublicados.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 rounded-xl border border-dashed border-border/50 bg-surface/50">
            <p className="text-sm text-muted">No hay productos agregados todavía</p>
          </div>
        ) : (
          <div className="space-y-3">
            {productosPublicados.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-foreground">{p.nombre}</p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted">{p.cantidad} {p.unidad}</span>
                  <span className="font-medium text-foreground">$${p.precio.toFixed(2)}</span>
                </div>
                <button className="text-muted hover:text-red-500">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <Button className="flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <span className="h-4 w-4">+</span>
          Publicar
        </Button>
      </div>
    </div>
  );
}

import { ArrowLeft } from "lucide.react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { clsx } from "clsx";