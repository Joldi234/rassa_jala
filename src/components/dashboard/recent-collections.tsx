import { EmptyState } from "@/components/ui/empty-state";

export const RecentCollections = () => (
  <EmptyState
    title="Recolecciones pendientes"
    description="Las recolecciones se mostrarán cuando la consulta a Supabase esté disponible."
    className="rounded-xl border border-border bg-surface"
  />
);
