export default function FamiliasPage() {
  const familias = [
    { nombre: "Familia Pérez", jefe: "Juan Pérez", miembros: 3, limite: "$500.00", usado: "$320.00" },
    { nombre: "Familia González", jefe: "Pedro González", miembros: 2, limite: "$300.00", usado: "$180.00" },
    { nombre: "Familia Hernández", jefe: "Carlos Hernández", miembros: 3, limite: "$750.00", usado: "$420.00" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Familias
          </h1>
          <p className="text-muted text-sm">
            Gestiona familias y sus límites de crédito
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button className="flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <span className="h-4 w-4">+</span>
            Nueva familia
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-medium text-muted">
                <th className="px-4 py-3">Familia</th>
                <th className="px-4 py-3">Jefe de familia</th>
                <th className="px-4 py-3">Miembros</th>
                <th className="px-4 py-3 text-right">Límite</th>
                <th className="px-4 py-3 text-right">Crédito usado</th>
                <th className="px-4 py-3 text-right">Disponible</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {familias.map((familia) => {
                const disponible = (parseFloat(familia.limite.replace("$", "")) - parseFloat(familia.usado.replace("$", ""))).toFixed(2);
                return (
                  <tr key={familia.nombre} className="hover:bg-surface/50">
                    <td className="px-4 py-3 text-sm text-foreground">{familia.nombre}</td>
                    <td className="px-4 py-3 text-sm text-foreground">{familia.jefe}</td>
                    <td className="px-4 py-3 text-sm text-muted">{familia.miembros}</td>
                    <td className="px-4 py-3 text-sm text-right text-foreground">{familia.limite}</td>
                    <td className="px-4 py-3 text-sm text-right text-muted">{familia.usado}</td>
                    <td className="px-4 py-3 text-sm text-right text-green-700 font-medium">$${disponible}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { Button } from "@/components/ui/button";