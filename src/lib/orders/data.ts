import { redirect } from "next/navigation";
import { getSessionContext, type SessionContext } from "@/lib/auth/roles";
import type { RowOf } from "@/lib/database.types";
import {
  canManageOrder,
  canViewOrder,
  isOrderExpired,
  isOrderStatus,
  STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders/rules";
import type { RassaClient } from "@/lib/supabase";
import { getServerClient } from "@/lib/supabase-server";

const ORDER_LIMIT = 100;
const PRODUCT_PREVIEW_LIMIT = 3;

type OrderHeader = Pick<
  RowOf<"pedido_cabecera">,
  "id_pedido" | "fk_estado" | "total" | "creado_en"
>;

export type OrderLine = {
  id: number;
  name: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

export type OrderHistoryEntry = {
  id: number;
  previous: string;
  next: string;
  changedAt: string;
  changedBy: string;
};

export type OrderSummary = {
  id: number;
  status: OrderStatus;
  statusLabel: string;
  createdAt: string;
  total: number;
  products: string[];
  hasMoreProducts: boolean;
};

export type OrderDetail = OrderSummary & {
  clientId: number;
  sellerId: number | null;
  subtotal: number;
  iva: number;
  expired: boolean;
  canManage: boolean;
  lines: OrderLine[];
  history: OrderHistoryEntry[];
};

async function requireContext(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  return context;
}

async function statusNames(supabase: RassaClient): Promise<Map<number, string>> {
  const { data, error } = await supabase
    .from("estado_pedido")
    .select("id_estado, tipo_estado");
  if (error) throw new Error("No se pudo cargar el catálogo de estados.");
  return new Map((data ?? []).map((row) => [row.id_estado, row.tipo_estado]));
}

function statusOf(names: Map<number, string>, id: number): OrderStatus {
  const value = names.get(id) ?? "";
  return isOrderStatus(value) ? value : "pendiente";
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

async function buildSummaries(
  headers: OrderHeader[],
  supabase: RassaClient,
  names: Map<number, string>,
): Promise<OrderSummary[]> {
  const ids = headers.map((header) => header.id_pedido);
  const counts = new Map<number, number>();
  const previews = new Map<number, string[]>();

  if (ids.length > 0) {
    const { data: details, error } = await supabase
      .from("detalle_pedido")
      .select("fk_pedido, nombre_producto")
      .in("fk_pedido", ids);
    if (error) throw new Error("No se pudieron cargar los productos del pedido.");
    for (const detail of details ?? []) {
      const count = counts.get(detail.fk_pedido) ?? 0;
      counts.set(detail.fk_pedido, count + 1);
      if (count < PRODUCT_PREVIEW_LIMIT) {
        const list = previews.get(detail.fk_pedido) ?? [];
        list.push(detail.nombre_producto);
        previews.set(detail.fk_pedido, list);
      }
    }
  }

  return headers.map((header) => {
    const status = statusOf(names, header.fk_estado);
    const products = previews.get(header.id_pedido) ?? [];
    return {
      id: header.id_pedido,
      status,
      statusLabel: STATUS_LABELS[status],
      createdAt: header.creado_en,
      total: header.total,
      products,
      hasMoreProducts: (counts.get(header.id_pedido) ?? 0) > products.length,
    };
  });
}

export async function listBuyerOrders(): Promise<OrderSummary[]> {
  const context = await requireContext();
  const supabase = await getServerClient();
  const { data, error } = await supabase
    .from("pedido_cabecera")
    .select("id_pedido, fk_estado, total, creado_en")
    .eq("fk_cliente", context.profile.id_usuario)
    .order("creado_en", { ascending: false })
    .limit(ORDER_LIMIT);
  if (error) throw new Error("No se pudieron cargar tus pedidos.");

  const names = await statusNames(supabase);
  return buildSummaries(data ?? [], supabase, names);
}

export async function listPanelOrders(): Promise<OrderSummary[]> {
  const context = await requireContext();
  const supabase = await getServerClient();
  const { data, error } = await supabase
    .from("pedido_cabecera")
    .select("id_pedido, fk_cliente, fk_estado, fk_vendedor, total, creado_en")
    .order("creado_en", { ascending: false })
    .limit(ORDER_LIMIT);
  if (error) throw new Error("No se pudieron cargar los pedidos.");

  const names = await statusNames(supabase);
  const visible = (data ?? []).filter((header) =>
    canViewOrder(
      { userId: context.profile.id_usuario, roles: context.roles },
      {
        clientId: header.fk_cliente,
        sellerId: header.fk_vendedor,
        status: statusOf(names, header.fk_estado),
      },
    ),
  );
  return buildSummaries(visible, supabase, names);
}

export async function getOrder(
  id: number,
  scope: "buyer" | "panel",
): Promise<OrderDetail | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const context = await requireContext();
  const supabase = await getServerClient();
  const { data: header, error } = await supabase
    .from("pedido_cabecera")
    .select("*")
    .eq("id_pedido", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar el pedido.");
  if (!header) return null;

  const names = await statusNames(supabase);
  const status = statusOf(names, header.fk_estado);
  if (scope === "buyer" && header.fk_cliente !== context.profile.id_usuario) {
    return null;
  }
  const access = {
    clientId: header.fk_cliente,
    sellerId: header.fk_vendedor,
    status,
  };
  const accessContext = {
    userId: context.profile.id_usuario,
    roles: context.roles,
  };
  if (!canViewOrder(accessContext, access)) return null;

  const { data: detailRows, error: detailError } = await supabase
    .from("detalle_pedido")
    .select("id_detalle, nombre_producto, precio_unitario, cantidad, importe")
    .eq("fk_pedido", id)
    .order("id_detalle");
  if (detailError) throw new Error("No se pudieron cargar los productos del pedido.");

  const { data: historyRows, error: historyError } = await supabase
    .from("historial_estado_pedido")
    .select(
      "id_historial, fk_estado_anterior, fk_estado_nuevo, fk_cambiado_por, creado_en",
    )
    .eq("fk_pedido", id)
    .order("creado_en");
  if (historyError) throw new Error("No se pudo cargar el historial del pedido.");

  const changedByIds = [
    ...new Set((historyRows ?? []).map((row) => row.fk_cambiado_por)),
  ];
  const { data: people } = changedByIds.length
    ? await supabase
        .from("persona")
        .select("id_persona, nombre, apellido_paterno, apellido_materno")
        .in("id_persona", changedByIds)
    : { data: [] };
  const peopleNames = new Map((people ?? []).map((person) => [person.id_persona, fullName(person)]));

  const history: OrderHistoryEntry[] = (historyRows ?? []).map((row) => ({
    id: row.id_historial,
    previous: row.fk_estado_anterior
      ? (names.get(row.fk_estado_anterior) ?? "desconocido")
      : "sin estado",
    next: names.get(row.fk_estado_nuevo) ?? "desconocido",
    changedAt: row.creado_en,
    changedBy: peopleNames.get(row.fk_cambiado_por) ?? "Usuario del sistema",
  }));

  return {
    id: header.id_pedido,
    status,
    statusLabel: STATUS_LABELS[status],
    createdAt: header.creado_en,
    total: header.total,
    products: (detailRows ?? []).map((row) => row.nombre_producto),
    hasMoreProducts: false,
    clientId: header.fk_cliente,
    sellerId: header.fk_vendedor,
    subtotal: header.subtotal,
    iva: header.iva,
    expired: isOrderExpired(status, header.fecha_expiracion),
    canManage: canManageOrder(accessContext, access),
    lines: (detailRows ?? []).map((row) => ({
      id: row.id_detalle,
      name: row.nombre_producto,
      quantity: row.cantidad,
      unitPrice: row.precio_unitario,
      amount: row.importe,
    })),
    history,
  };
}
