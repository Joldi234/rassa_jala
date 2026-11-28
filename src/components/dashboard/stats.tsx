import { EmptyState } from "@/components/ui/empty-state";

export const DashboardStats = () => (
  <EmptyState
    title="Métricas pendientes"
    description="Las métricas del ciclo se calcularán con datos de Supabase."
    className="rounded-xl border border-border bg-surface"
  />
);
