/** Reglas puras del dominio de pedidos, compartidas por acciones e interfaz. */

export const IVA_RATE = 0.21;

export const ORDER_STATUSES = [
  "pendiente",
  "confirmado",
  "en_preparacion",
  "listo_para_retirar",
  "entregado",
  "cancelado",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const STATUS_VALUES: readonly string[] = ORDER_STATUSES;

export function isOrderStatus(value: string): value is OrderStatus {
  return STATUS_VALUES.includes(value);
}

const ORDER_SEQUENCE: Partial<Record<OrderStatus, OrderStatus>> = {
  pendiente: "confirmado",
  confirmado: "en_preparacion",
  en_preparacion: "listo_para_retirar",
  listo_para_retirar: "entregado",
};

const TERMINAL_STATUSES: readonly OrderStatus[] = ["entregado", "cancelado"];
const CANCELLABLE_STATUSES: readonly OrderStatus[] = [
  "pendiente",
  "confirmado",
  "en_preparacion",
  "listo_para_retirar",
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  en_preparacion: "En preparación",
  listo_para_retirar: "Listo para retirar",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export type OrderBadgeVariant =
  | "secondary"
  | "default"
  | "success"
  | "warning"
  | "destructive";

export const STATUS_VARIANTS: Record<OrderStatus, OrderBadgeVariant> = {
  pendiente: "warning",
  confirmado: "secondary",
  en_preparacion: "default",
  listo_para_retirar: "default",
  entregado: "success",
  cancelado: "destructive",
};

export function labelForStatus(value: string): string {
  return isOrderStatus(value) ? STATUS_LABELS[value] : value;
}

export function nextStatus(current: OrderStatus): OrderStatus | null {
  return ORDER_SEQUENCE[current] ?? null;
}

export function canTransition(
  current: OrderStatus,
  next: string,
): next is OrderStatus {
  if (!isOrderStatus(next)) return false;
  if (TERMINAL_STATUSES.includes(current)) return false;
  if (next === "cancelado") return CANCELLABLE_STATUSES.includes(current);
  return nextStatus(current) === next;
}

export function cancellableTargets(current: OrderStatus): OrderStatus[] {
  if (TERMINAL_STATUSES.includes(current)) return [];
  const targets: OrderStatus[] = [];
  const following = nextStatus(current);
  if (following) targets.push(following);
  if (CANCELLABLE_STATUSES.includes(current)) targets.push("cancelado");
  return targets;
}

export function isOrderExpired(
  status: string,
  expiry: string | null,
  now: Date = new Date(),
): boolean {
  if (status !== "pendiente" || !expiry) return false;
  const date = new Date(expiry);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() <= now.getTime();
}

export type OrderItemInput = {
  id_producto_semanal: number;
  cantidad: number;
};

export type ParsedOrderItems =
  | { ok: true; items: OrderItemInput[] }
  | { ok: false; error: string };

/** Parsea el JSON del carrito que envía la interfaz; nunca confía en el navegador. */
export function parseOrderItemsJson(raw: string): ParsedOrderItems {
  try {
    return parseOrderItems(JSON.parse(raw));
  } catch {
    return {
      ok: false,
      error: "El carrito no es válido. Vuelve a agregar los productos.",
    };
  }
}

export function parseOrderItems(value: unknown): ParsedOrderItems {
  if (!Array.isArray(value) || value.length === 0) {
    return { ok: false, error: "Agrega al menos un producto al pedido." };
  }

  const items: OrderItemInput[] = [];
  const seen = new Set<number>();
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) {
      return { ok: false, error: "Los productos del pedido no son válidos." };
    }
    const record = entry as Record<string, unknown>;
    const id = record.id_producto_semanal;
    const quantity = record.cantidad;
    if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
      return { ok: false, error: "El producto seleccionado no es válido." };
    }
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return { ok: false, error: "La cantidad debe ser un entero mayor a cero." };
    }
    if (seen.has(id)) {
      return {
        ok: false,
        error: "No se permiten productos duplicados en un mismo pedido.",
      };
    }
    seen.add(id);
    items.push({ id_producto_semanal: id, cantidad: quantity });
  }

  return { ok: true, items };
}

export type OrderTotals = { subtotal: number; iva: number; total: number };

/** Calcula en centavos para no arrastrar binarios de punto flotante. */
export function computeOrderTotals(
  items: readonly { price: number; quantity: number }[],
  ivaRate: number = IVA_RATE,
): OrderTotals {
  let subtotalCents = 0;
  for (const item of items) {
    if (
      !Number.isFinite(item.price) ||
      item.price < 0 ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      throw new Error("Datos de producto inválidos para calcular el pedido.");
    }
    subtotalCents += Math.round(item.price * 100) * item.quantity;
  }
  if (!Number.isFinite(ivaRate) || ivaRate < 0 || ivaRate > 1) {
    throw new Error("Tasa de IVA inválida.");
  }
  const ivaCents = Math.round(subtotalCents * ivaRate);
  return {
    subtotal: subtotalCents / 100,
    iva: ivaCents / 100,
    total: (subtotalCents + ivaCents) / 100,
  };
}

export type OrderAccess = {
  clientId: number;
  sellerId: number | null;
  status: OrderStatus;
};

export type AccessContext = { userId: number; roles: readonly string[] };

export function canViewOrder(
  context: AccessContext,
  order: OrderAccess,
): boolean {
  if (context.roles.includes("Admin")) return true;
  if (context.userId === order.clientId) return true;
  if (!context.roles.includes("Vendedor")) return false;
  return (
    order.sellerId === context.userId ||
    (order.sellerId === null && order.status === "pendiente")
  );
}

export function canManageOrder(
  context: AccessContext,
  order: OrderAccess,
): boolean {
  if (context.roles.includes("Admin")) return true;
  if (!context.roles.includes("Vendedor")) return false;
  return (
    order.sellerId === context.userId ||
    (order.sellerId === null && order.status === "pendiente")
  );
}
