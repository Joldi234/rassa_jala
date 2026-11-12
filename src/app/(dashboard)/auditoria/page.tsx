export default function AuditoriaPage() {
  const logs = [
    { id: "LOG-001", usuario: "Jordi Meza", accion: "Inició sesión", entidad: "usuario", ip: "192.168.1.100", dispositivo: "Chrome 120 / Windows 10", fecha: "2026-11-11 09:30:00" },
    { id: "LOG-002", usuario: "Juan Pérez", accion: "Creó publicación semanal #2", entidad: "publicacion_semanal", ip: "192.168.1.101", dispositivo: "Chrome 120 / Android 14", fecha: "2026-11-11 09:45:00" },
    { id: "LOG-003", usuario: "Ana Ramírez", accion: "Hizo pedido #1", entidad: "pedido_cabecera", ip: "192.168.1.102", dispositivo: "Safari 17 / iOS 18", fecha: "2026-11-10 15:30:00" },
    { id: "LOG-004", usuario: "Vendedor Universitario", accion: "Publicó productos (semana 24)", entidad: "publicacion_semanal", ip: "192.168.1.103", dispositivo: "Firefox 125 / Windows 11", fecha: "2026-11-10 09:00:00" },
    { id: "LOG-005", usuario: "Vendedor Universitario", accion: "Cambió estado pedido #2 a listo", entidad: "pedido_cabecera", ip: "192.168.1.100", dispositivo: "Chrome 120 / Windows 10", fecha: "2026-11-09 14:00:00" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Auditoría
          </h1>
          <p className="text-muted text-sm">
            Historial de operaciones del sistema
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button outline className="flex items-center gap-2 rounded-md bg-transparent px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <Print className="h-4 w-4 mr-2" />
            Exportar CSV
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-muted" />
              <input type="text" placeholder="Buscar en auditoría..." className="ml-2 text-sm border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div className="flex items-center gap-2">
              <Select placeholder="Filtrar por usuario">
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los usuarios</option>
                  <SelectItem value="jorge">Jordi Meza</option>
                  <SelectItem value="ana">Ana Ramírez</option>
                  <SelectItem value="jose">José Sánchez</option>
                </SelectContent>
              </Select>
            </div>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-surface/50">
              <tr className="text-left text-xs font-medium text-muted">
                <th className="px-4 py-3">Fecha y hora</th>
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3">Acción</th>
                <th className="px-4 py-3">Entidad</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">Dispositivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                  <td className="text-sm text-muted">{log.fecha}</td>
                  <td className="text-sm font-medium text-foreground">{log.usuario}</td>
                  <td className="text-sm font-medium text-foreground">{log.accion}</td>
                  <td className="text-sm text-muted">{log.entidad}</td>
                  <td className="text-sm text-muted">{log.ip}</td>
                  <td className="text-sm text-muted">{log.dispositivo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";