export default function PedidoDetallePage({ params }: { params: { id: string } }) {
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-4">
        <button className="flex items-center gap-2 rounded-md p-2 text-muted hover:bg-accent hover:text-accent-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Pedido #{params.id}</h1>
        <div className="w-8" />
      </header>
      <main className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
            <div className="flex items-center justify-between py-2 border-b border-border/50">
              <div className="flex flex-col">
                <p className="text-sm font-medium text-foreground">Estado del pedido</p>
                <p className="text-sm font-bold text-foreground">Pedido #{params.id}</p>
              </div>
              <span className="text-xs font-medium bg-green-50 text-green-700 px-2 py-1 rounded">
                Entregado
              </span>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <div className="w-1 h-full bg-border flex-shrink-0" />
              <div className="flex flex-col flex-1">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-700"></div>
                  <span className="text-sm font-medium text-foreground">Recibido</span>
                  <span className="ml-auto text-xs text-muted">2026-11-10 09:00:00</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-700"></div>
                  <span className="text-sm font-medium text-foreground">En proceso</span>
                  <span className="ml-auto text-xs text-muted">2026-11-10 14:30:00</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-700"></div>
                  <span className="text-sm font-medium text-foreground">Entregado</span>
                  <span className="ml-auto text-xs text-muted">2026-11-11 10:30:00</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-border bg-surface p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-foreground mb-4">Detalles del pedido</h3>
            <div className="flex items-center justify-between py-2 border-b border-border/50">
              <span className="text-sm text-muted">Subtotal</span>
              <span className="text-sm font-medium text-foreground">$180.00</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border/50">
              <span className="text-sm text-muted">Impuestos</span>
              <span className="text-sm font-medium text-foreground">$0.00</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="text-sm font-bold text-foreground">Total</span>
              <span className="text-sm font-bold text-foreground">$180.00</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { ArrowLeft } from "lucide.react";