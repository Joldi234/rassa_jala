export default function PedidosPage() {
  const pedidos = [
    { id: "PED-001", fecha: "2026-11-10", estado: "Entregado", total: "$180.00", detalles: ["Tomate Saladet 2kg", "Cebolla Blanca 1kg"] },
    { id: "PED-002", fecha: "2026-11-09", estado: "Entregado", total: "$280.00", detalles: ["Aguacate 3 piezas", "Manzana 1kg"] },
    { id: "PED-003", fecha: "2026-11-05", estado: "En proceso", total: "$120.00", detalles: ["Tomate Saladet 2kg", "Cebolla 1kg"] },
  ];

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-4">
        <button className="flex items-center gap-2 rounded-md p-2 text-muted hover:bg-accent hover:text-accent-foreground">
          <ArrowLeft className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Mis pedidos</h1>
        <div className="w-8" />
      </header>
      <main className="flex-1 overflow-y-auto p-4">
        {pedidos.map((pedido) => (
          <div key={pedido.id} className="rounded-xl border border-border bg-surface p-4 mb-4">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-foreground">{pedido.id}</p>
              <span className="text-xs text-muted">{pedido.fecha}</p>
            </div>
            <div className="space-y-2">
              {pedido.detalles.map((d) => (
                <div key={d} className="flex items-center gap-2 text-sm text-muted">
                  <span className="w-6 text-orange-700">•</span>
                  <span>{d}</span>
                </div>
              ))}
              <div className="flex items-end justify-end pt-2">
                <span className="text-sm font-bold text-foreground">{pedido.total}</span>
              </div>
            </div>
            <span className="text-xs font-medium bg-blue-50 text-blue-700 px-2 py-1 rounded">
              {pedido.estado}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

import { ArrowLeft } from "lucide-react";