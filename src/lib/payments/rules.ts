import {
  canViewOrder,
  isOrderStatus,
  type AccessContext,
} from "@/lib/orders/rules";

export const PAYMENT_REQUIRED_STATUS = "listo_para_retirar";
export const REFERENCE_MAX_LENGTH = 100;

export type PaymentInput = {
  pedido: number;
  tipoPago: number;
  monto: number;
  totalPedido: number;
  referencia?: string | null;
};

export type PaymentValidation =
  | { ok: true; monto: number; referencia: string }
  | { ok: false; error: string };

/** El total del pedido se compara en centavos para evitar coma flotante. */
export function validatePayment(input: PaymentInput): PaymentValidation {
  if (!Number.isInteger(input.pedido) || input.pedido <= 0) {
    return { ok: false, error: "El pedido no es válido." };
  }
  if (!Number.isInteger(input.tipoPago) || input.tipoPago <= 0) {
    return { ok: false, error: "Selecciona un método de pago." };
  }
  if (!Number.isFinite(input.monto) || input.monto <= 0) {
    return { ok: false, error: "El monto debe ser mayor a cero." };
  }
  if (Math.round(input.monto * 100) !== Math.round(input.totalPedido * 100)) {
    return {
      ok: false,
      error: "El monto del pago no coincide con el total del pedido.",
    };
  }
  return {
    ok: true,
    monto: input.monto,
    referencia: (input.referencia ?? "").trim().slice(0, REFERENCE_MAX_LENGTH),
  };
}

export function canRegisterPayment(
  context: AccessContext,
  order: { sellerId: number | null; status: string },
): boolean {
  if (context.roles.includes("Admin")) return order.status === PAYMENT_REQUIRED_STATUS;
  return (
    context.roles.includes("Vendedor") &&
    order.sellerId === context.userId &&
    order.status === PAYMENT_REQUIRED_STATUS
  );
}

/** Un recibo hereda la visibilidad del pedido que lo originó. */
export function canViewReceipt(
  context: AccessContext,
  order: { clientId: number; sellerId: number | null; status: string },
): boolean {
  const status = isOrderStatus(order.status) ? order.status : "pendiente";
  return canViewOrder(context, { ...order, status });
}
