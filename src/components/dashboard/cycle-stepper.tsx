import { EmptyState } from "@/components/ui/empty-state";

export function CycleStepper() {
  return (
    <EmptyState
      title="Ciclo pendiente"
      description="Las etapas del ciclo semanal se mostrarán con datos reales."
      className="rounded-xl border border-border bg-surface"
    />
  );
}
