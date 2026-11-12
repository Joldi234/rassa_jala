export default function MermaPage() {
  const mermas = [
    { id: "MER-001", producto: "Tomate Saladet", cantidad: "2 kg", motivo: "Se magullaron durante el transporte", decision: "Desechar", fecha: "2026-11-10" },
    { id: "MER-002", producto: "Lechuga Romana", cantidad: "3 kg", motivo: "Se marchitaron", decision: "Donar", fecha: "2026-11-09" },
    { id: "MER-003", producto: "Chile Serrano", cantidad: "1 kg", motivo: "Se echaron a perder", decision: "Desechar", fecha: "2026-11-08" },
    { id: "MER-004", producto: "Cilantro", cantidad: "4 manojos", motivo: "No se vendieron", decision: "Vender más barato", fecha: "2026-11-07" },
  ];

  const DECISION_LABELS: Record<string, string> = {
    donar: "Donar",
    desechar: "Desechar",
    vender_barato: "Vender más barato",
    compostar: "Compostar",
  };

  const DECISION_COLORS: Record<string, string> = {
    donar: "bg-green-50 text-green-700",
    desechar: "bg-red-50 text-red-700",
    vender_barato: "bg-orange-50 text-orange-700",
    compostar: "bg-yellow-50 text-yellow-700",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Mermas y Corte
          </h1>
          <p className="text-muted text-sm">
            Registra mermas de producto y gestiona el corte de caja
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button className="flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <span className="h-4 w-4">+</span>
            Nueva merma
          </Button>
          <Button outline className="flex items-center gap-2 rounded-md bg-transparent px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Nuevo corte de caja
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Registrar merma
          </h3>
          <form className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="producto">Producto</Label>
              <Input placeholder="Seleccionar producto" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cantidad">Cantidad</Label>
              <Input type="number" placeholder="0 kg" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="motivo">Motivo</Label>
              <Input type="text" placeholder="Ej: Se echaron a perder" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="decision">Decisión</Label>
              <select className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option value="donar">Donar</option>
                <option value="desechar">Desechar</option>
                <option value="vender_barato">Vender más barato</option>
                <option value="compostar">Compostar</option>
              </select>
            </div>
            <Button type="submit" className="w-full">
              Registrar merma
            </Button>
          </form>
        </div>

        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              Mermas recientes
            </h3>
          </div>
          <div className="space-y-4">
            {mermas.map((merma) => (
              <div key={merma.id} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                <div className="flex flex-col">
                  <p className="text-sm font-medium text-foreground">{merma.producto}</p>
                  <p className="text-xs text-muted">{merma.motivo}</p>
                </div>
                <div className="flex flex-col items-end">
                  <p className="text-sm font-medium text-foreground">{merma.cantidad}</p>
                  <span className={clsx("text-xs font-medium bg-orange-50 text-orange-700 px-2 py-1 rounded", DECISION_COLORS[merma.decision as keyof typeof DECISION_COLORS])}>
                    {DECISION_LABELS[merma.decision]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { clsx } from "clsx";