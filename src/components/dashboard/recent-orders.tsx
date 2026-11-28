import { EmptyState } from "@/components/ui/empty-state";

export const RecentOrders = () => (
  <EmptyState
    title="Pedidos recientes pendientes"
    description="Los pedidos se mostrarán cuando la consulta a Supabase esté disponible."
    className="rounded-xl border border-border bg-surface"
  />
);
