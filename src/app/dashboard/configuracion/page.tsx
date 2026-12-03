import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { requirePanelUser } from "@/lib/auth/roles";
import { updateIvaRate } from "@/lib/config/actions";
import { getIvaRate } from "@/lib/config/data";

export default async function ConfiguracionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const context = await requirePanelUser();
  if (!context.roles.includes("Admin")) redirect("/market");

  const [{ error, ok }, rate] = await Promise.all([searchParams, getIvaRate()]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
      <PageHeader
        title="Configuración"
        description="Parámetros generales de la cooperativa."
      />

      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {ok && (
        <p role="status" className="rounded-md bg-primary/10 p-3 text-sm text-primary">
          {ok}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>IVA aplicado a los pedidos</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateIvaRate} className="flex flex-wrap items-end gap-3">
            <div className="w-40 space-y-1">
              <Label htmlFor="iva_porcentaje">Tasa de IVA (%)</Label>
              <Input
                id="iva_porcentaje"
                name="iva_porcentaje"
                type="number"
                min="0"
                max="100"
                step="0.01"
                defaultValue={(rate * 100).toFixed(2)}
                required
              />
            </div>
            <Button type="submit">Guardar</Button>
          </form>
          <p className="mt-3 text-xs text-muted">
            Se aplica al confirmar pedidos nuevos. Los pedidos ya creados conservan el IVA con
            el que se registraron.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
