const recentCollections = [
  { id: "REC-001", agricultor: "Juan Pérez", fecha: "Hoy 07:00", estado: "Pendiente" },
  { id: "REC-002", agricultor: "María López", fecha: "Mañana 08:00", estado: "Programado" },
];

export const RecentCollections = () => (
  <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
    <h3 className="text-lg font-semibold text-foreground mb-4">
      Próximas recolecciones
    </h3>
    <div className="space-y-4">
      {recentCollections.map((rec) => (
        <div key={rec.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
          <div className="flex flex-col">
            <p className="text-sm font-medium text-foreground">{rec.id}</p>
            <p className="text-xs text-muted">Agricultor: {rec.agricultor}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium bg-green-50 text-green-700 px-2 py-1 rounded">
              {rec.estado}
            </span>
            <p className="text-sm font-medium text-foreground">{rec.fecha}</p>
          </div>
        </div>
      ))}
    </div>
  </div>