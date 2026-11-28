"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/roles";
import { parseOrderItems } from "@/lib/orders/rules";
import { getServerClient } from "@/lib/supabase-server";

const BUYER_ROUTE = "/market/pedidos";
const PANEL_ROUTE = "/dashboard/pedidos";

function fail(route: string, message: string): never {
  redirect(`${route}?error=${encodeURIComponent(message)}`);
}

function readNumber(formData: FormData, key: string): number {
  return Number(String(formData.get(key) ?? "").trim());
}

function orderErrorMessage(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("permiso") || text.includes("cliente autenticado")) {
    return "No tienes permiso para realizar esta acción.";
  }
  if (text.includes("existencias")) {
    return "No hay existencias suficientes para este pedido.";
  }
  if (text.includes("crédito") || text.includes("credito")) return message;
  if (text.includes("expir")) {
    return "El pedido expiró y ya no se puede gestionar.";
  }
  if (text.includes("duplicados")) {
    return "No se permiten productos duplicados en un mismo pedido.";
  }
  if (text.includes("no encontrado")) {
    return "No se encontró el pedido solicitado.";
  }
  if (text.includes("estado")) return message;
  return "No se pudo completar la operación. Intenta de nuevo.";
}

export async function createOrder(formData: FormData): Promise<void> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (!context.roles.includes("Cliente")) redirect("/market");

  const rawId = String(formData.get("id_producto_semanal") ?? "").trim();
  const productRoute = /^[1-9][0-9]*$/.test(rawId)
    ? `/market/producto/${rawId}`
    : "/market";
  const parsed = parseOrderItems([
    {
      id_producto_semanal: readNumber(formData, "id_producto_semanal"),
      cantidad: readNumber(formData, "cantidad"),
    },
  ]);
  if (!parsed.ok) fail(productRoute, parsed.error);

  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("crear_pedido", {
    p_cliente: context.profile.id_usuario,
    p_items: parsed.items,
  });
  if (error || !data) {
    fail(productRoute, orderErrorMessage(error?.message ?? ""));
  }

  revalidatePath("/market");
  revalidatePath(BUYER_ROUTE);
  revalidatePath(`${BUYER_ROUTE}/${data.id_pedido}`);
  redirect(`${BUYER_ROUTE}/${data.id_pedido}`);
}

export async function changeOrderStatus(formData: FormData): Promise<void> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  const isPanelUser = context.roles.some((role) =>
    ["Admin", "Vendedor"].includes(role),
  );
  if (!isPanelUser) redirect("/market");

  const id = readNumber(formData, "id_pedido");
  const route = Number.isInteger(id) && id > 0 ? `${PANEL_ROUTE}/${id}` : PANEL_ROUTE;
  const status = String(formData.get("estado") ?? "").trim();

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("cambiar_estado_pedido", {
    p_pedido: id,
    p_estado: status,
  });
  if (error) fail(route, orderErrorMessage(error.message));

  revalidatePath(PANEL_ROUTE);
  revalidatePath(route);
  revalidatePath(`${BUYER_ROUTE}/${id}`);
  redirect(route);
}
