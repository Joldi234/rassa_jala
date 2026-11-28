"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/roles";
import { validatePayment } from "@/lib/payments/rules";
import { getServerClient } from "@/lib/supabase-server";

const ORDERS_ROUTE = "/dashboard/pedidos";
const RECEIPTS_ROUTE = "/dashboard/pagos";

function fail(route: string, message: string): never {
  redirect(`${route}?error=${encodeURIComponent(message)}`);
}

function readNumber(formData: FormData, key: string): number {
  return Number(String(formData.get(key) ?? "").trim());
}

function paymentErrorMessage(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("permiso")) {
    return "No tienes permiso para registrar el pago de este pedido.";
  }
  if (text.includes("no existe") && text.includes("tipo")) {
    return "Selecciona un método de pago válido.";
  }
  if (text.includes("monto")) return message;
  if (text.includes("estado")) return message;
  if (text.includes("ya tiene un pago")) {
    return "Este pedido ya tiene un pago registrado.";
  }
  return "No se pudo registrar el pago. Intenta de nuevo.";
}

export async function registerPayment(formData: FormData): Promise<void> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (!context.roles.some((role) => ["Admin", "Vendedor"].includes(role))) {
    redirect("/market");
  }

  const pedido = readNumber(formData, "id_pedido");
  const tipoPago = readNumber(formData, "id_tipo_pago");
  const monto = readNumber(formData, "monto");
  const route =
    Number.isInteger(pedido) && pedido > 0
      ? `${ORDERS_ROUTE}/${pedido}`
      : ORDERS_ROUTE;

  // El total se lee de la base de datos; el campo oculto del formulario no
  // es una fuente de verdad y el RPC vuelve a validarlo bajo bloqueo.
  const supabase = await getServerClient();
  const { data: order, error: orderError } = await supabase
    .from("pedido_cabecera")
    .select("total")
    .eq("id_pedido", pedido)
    .maybeSingle();
  if (orderError || !order) fail(route, "No se encontró el pedido solicitado.");

  const parsed = validatePayment({
    pedido,
    tipoPago,
    monto,
    totalPedido: order.total,
    referencia: String(formData.get("referencia") ?? ""),
  });
  if (!parsed.ok) fail(route, parsed.error);

  const { data, error } = await supabase.rpc("registrar_pago", {
    p_pedido: pedido,
    p_tipo: tipoPago,
    p_monto: parsed.monto,
    p_referencia: parsed.referencia,
  });
  if (error || !data) fail(route, paymentErrorMessage(error?.message ?? ""));

  revalidatePath(ORDERS_ROUTE);
  revalidatePath(`${ORDERS_ROUTE}/${pedido}`);
  revalidatePath("/market/recibos");
  revalidatePath(`${RECEIPTS_ROUTE}/${data.id_pago}`);
  redirect(`${RECEIPTS_ROUTE}/${data.id_pago}`);
}
