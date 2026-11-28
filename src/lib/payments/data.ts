import { redirect } from "next/navigation";
import { getSessionContext, type SessionContext } from "@/lib/auth/roles";
import type { RowOf } from "@/lib/database.types";
import { mexicanDateTimeFormatter, mxnFormatter } from "@/lib/format";
import { isOrderStatus } from "@/lib/orders/rules";
import { canViewReceipt } from "@/lib/payments/rules";
import type { RassaClient } from "@/lib/supabase";
import { getServerClient } from "@/lib/supabase-server";

const RECEIPT_LIMIT = 100;

type Payment = RowOf<"pago">;

export type ReceiptLine = {
  name: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

export type ReceiptSummary = {
  id: number;
  folio: string;
  pedido: number;
  monto: number;
  fechaPago: string;
};

export type ReceiptDetail = ReceiptSummary & {
  clientName: string;
  paymentType: string;
  referencia: string | null;
  totalPedido: number;
  fechaLabel: string;
  montoLabel: string;
  totalLabel: string;
  lines: ReceiptLine[];
};

async function requireContext(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  return context;
}

function fullName(person: {
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string | null;
}): string {
  return [person.nombre, person.apellido_paterno, person.apellido_materno]
    .filter((part): part is string => Boolean(part))
    .join(" ")
    .trim();
}

/** La lista del comprador se restringe a sus propios pedidos, además de RLS. */
export async function listBuyerReceipts(): Promise<ReceiptSummary[]> {
  const context = await requireContext();
  const supabase = await getServerClient();
  const { data: orders, error: orderError } = await supabase
    .from("pedido_cabecera")
    .select("id_pedido")
    .eq("fk_cliente", context.profile.id_usuario)
    .limit(RECEIPT_LIMIT);
  if (orderError) throw new Error("No se pudieron cargar tus pedidos.");

  const ids = (orders ?? []).map((order) => order.id_pedido);
  if (ids.length === 0) return [];

  const { data: payments, error } = await supabase
    .from("pago")
    .select("id_pago, folio, fk_pedido, monto, creado_en")
    .in("fk_pedido", ids)
    .order("creado_en", { ascending: false })
    .limit(RECEIPT_LIMIT);
  if (error) throw new Error("No se pudieron cargar tus recibos.");

  return (payments ?? []).flatMap((payment) => {
    if (payment.fk_pedido === null) return [];
    return [
      {
        id: payment.id_pago,
        folio: payment.folio,
        pedido: payment.fk_pedido,
        monto: payment.monto,
        fechaPago: payment.creado_en,
      },
    ];
  });
}

export async function getPaymentForOrder(
  orderId: number,
): Promise<{ id: number; folio: string } | null> {
  if (!Number.isInteger(orderId) || orderId <= 0) return null;
  await requireContext();
  const supabase = await getServerClient();
  const { data, error } = await supabase
    .from("pago")
    .select("id_pago, folio")
    .eq("fk_pedido", orderId)
    .maybeSingle();
  if (error || !data) return null;
  return { id: data.id_pago, folio: data.folio };
}

async function paymentType(
  supabase: RassaClient,
  payment: Payment,
): Promise<string> {
  const { data } = await supabase
    .from("tipo_pago")
    .select("nombre")
    .eq("id_tipo_pago", payment.fk_tipo)
    .maybeSingle();
  return data?.nombre ?? "—";
}

async function clientName(
  supabase: RassaClient,
  clientId: number,
): Promise<string> {
  const { data: user } = await supabase
    .from("usuario")
    .select("fk_persona")
    .eq("id_usuario", clientId)
    .maybeSingle();
  if (!user) return "—";
  const { data: person } = await supabase
    .from("persona")
    .select("nombre, apellido_paterno, apellido_materno")
    .eq("id_persona", user.fk_persona)
    .maybeSingle();
  return person ? fullName(person) : "—";
}

/**
 * `scope=buyer` exige además ser el cliente del pedido: la política de RLS
 * también permite al vendedor verlo y esa vía no debe filtrar recibos ajenos.
 */
export async function getReceipt(
  id: number,
  scope: "buyer" | "panel",
): Promise<ReceiptDetail | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const context = await requireContext();
  const supabase = await getServerClient();

  const { data: payment, error } = await supabase
    .from("pago")
    .select("*")
    .eq("id_pago", id)
    .maybeSingle();
  if (error || !payment || payment.fk_pedido === null) return null;

  const { data: order } = await supabase
    .from("pedido_cabecera")
    .select("fk_cliente, fk_vendedor, fk_estado, total")
    .eq("id_pedido", payment.fk_pedido)
    .maybeSingle();
  if (!order) return null;

  const { data: statusRow } = await supabase
    .from("estado_pedido")
    .select("tipo_estado")
    .eq("id_estado", order.fk_estado)
    .maybeSingle();
  const status = statusRow?.tipo_estado ?? "";
  const access = {
    clientId: order.fk_cliente,
    sellerId: order.fk_vendedor,
    status: isOrderStatus(status) ? status : "pendiente",
  };
  if (scope === "buyer" && order.fk_cliente !== context.profile.id_usuario) {
    return null;
  }
  if (
    !canViewReceipt(
      { userId: context.profile.id_usuario, roles: context.roles },
      access,
    )
  ) {
    return null;
  }

  const { data: details, error: detailError } = await supabase
    .from("detalle_pedido")
    .select("nombre_producto, precio_unitario, cantidad")
    .eq("fk_pedido", payment.fk_pedido);
  if (detailError) throw new Error("No se pudieron cargar los productos del recibo.");

  const lines = (details ?? []).map((detail) => ({
    name: detail.nombre_producto,
    quantity: detail.cantidad,
    unitPrice: detail.precio_unitario,
    amount: detail.precio_unitario * detail.cantidad,
  }));
  const totalPedido = order.total;
  const totalLabel = mxnFormatter.format(totalPedido);

  return {
    id: payment.id_pago,
    folio: payment.folio,
    pedido: payment.fk_pedido,
    monto: payment.monto,
    fechaPago: payment.creado_en,
    clientName: await clientName(supabase, order.fk_cliente),
    paymentType: await paymentType(supabase, payment),
    referencia: payment.referencia,
    totalPedido,
    fechaLabel: mexicanDateTimeFormatter.format(new Date(payment.creado_en)),
    montoLabel: mxnFormatter.format(payment.monto),
    totalLabel,
    lines,
  };
}
