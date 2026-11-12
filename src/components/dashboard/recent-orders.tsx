import { ChevronRight } from "lucide-react";

const recentOrders = [
  { id: "PED-001", cliente: "Ana Ramírez", estado: "Pendiente", monto: "$450.00" },
  { id: "PED-002", cliente: "José Sánchez", estado: "Confirmado", monto: "$120.00" },
  { id: "PED-003", cliente: "Sofía Torres", estado: "Entregado", monto: "$180.00" },
  { id: "PED-004", cliente: "Luis Flores", estado: "Pendiente", monto: "$89.00" },
];

export const RecentOrders = () => (
  <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-lg font-semibold text-foreground">Pedidos recientes</h3>
      <Link href="/dashboard/pedidos" className="text-sm font-medium text-primary hover:text-primary-foreground">
        Ver todos →
      </Link>
    </div>
    <div className="space-y-3">
      {recentOrders.map((order) => (
        <div key={order.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
          <div className="flex flex-col">
            <p className="text-sm font-medium text-foreground">{order.id}</p>
            <p className="text-xs text-muted">Cliente: {order.cliente}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium bg-blue-50 text-blue-700 px-2 py-1 rounded">
              {order.estado}
            </span>
            <p className="text-sm font-semibold text-foreground">{order.monto}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
</div>
);