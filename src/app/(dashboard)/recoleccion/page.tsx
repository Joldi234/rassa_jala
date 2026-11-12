export default function RecoleccionPage() {
  return (
    <div className="flex flex-col">
      <h1 className="text-2xl font-bold tracking-tight text-foreground mb-6">
        Recolección
      </h1>
      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <div className="flex flex-col items-center justify-center h-64">
          <p className="text-muted">Contenido de recolecciones próximamente</p>
        </div>
      </div>
    </div>
  );
}