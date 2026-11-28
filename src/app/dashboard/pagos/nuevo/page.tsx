import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { getSessionContext } from "@/lib/auth/roles";
import { mxnFormatter } from "@/lib/format";
import { getOrder } from "@/lib/orders/data";
import { registerPayment } from "@/lib/payments/actions";
import { getPaymentForOrder } from "@/lib/payments/data";
import { canRegisterPayment, REFERENCE_MAX_LENGTH } from "@/lib/payments/rules";
import { getServerClient } from "@/lib/supabase-server";

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; error?: string }>;
}) {
  const { id, error } = await searchParams;
  const orderId = Number(id);
  const order = await getOrder(orderId, "panel");
  if (!order) notFound();

  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (
    !canRegisterPayment(
      { userId: context.profile.id_usuario, roles: context.roles },
      { sellerId: order.sellerId, status: order.status },
    )
  ) {
    redirect(`/dashboard/pedidos/${order.id}`);
  }

  const existing = await getPaymentForOrder(order.id);
  if (existing) redirect(`/dashboard/pagos/${existing.id}`);

  const supabase = await getServerClient();
  const { data: tipos, error: tiposError } = await supabase
    .from("tipo_pago")
    .select("id_tipo_pago, nombre")
    .order("id_tipo_pago");
  if (tiposError) throw new Error("No se pudieron cargar los métodos de pago.");

  const ordered = [...(tipos ?? [])].sort((a, b) =>
    a.nombre === "Efectivo" ? -1 : b.nombre === "Efectivo" ? 1 : 0,
  );
  const defaultTipo = ordered[0]?.id_tipo_pago;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      <PageHeader
        title={`Registrar pago del pedido #${order.id}`}
        description="El monto se toma del total del pedido."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/pedidos/${order.id}`}>Volver al pedido</Link>
          </Button>
        }
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Datos del pago</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Total a cobrar</span>
            <span className="font-semibold">{mxnFormatter.format(order.total)}</span>
          </div>
          <form action={registerPayment} className="flex flex-col gap-4">
            <input type="hidden" name="id_pedido" value={order.id} />
            <input type="hidden" name="monto" value={order.total} />
            <div className="flex flex-col gap-2">
              <Label htmlFor="id_tipo_pago">Método de pago</Label>
              <select
                id="id_tipo_pago"
                name="id_tipo_pago"
                required
                defaultValue={defaultTipo}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {ordered.map((tipo) => (
                  <option key={tipo.id_tipo_pago} value={tipo.id_tipo_pago}>
                    {tipo.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="referencia">Referencia (opcional)</Label>
              <Input
                id="referencia"
                name="referencia"
                maxLength={REFERENCE_MAX_LENGTH}
                placeholder="Ej. Folio de transferencia"
              />
            </div>
            <Button type="submit" disabled={ordered.length === 0}>
              Registrar pago
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
