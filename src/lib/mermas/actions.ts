"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePanelUser } from "@/lib/auth/roles";
import { getServerClient } from "@/lib/supabase-server";
import { canManageWastes, validarMerma } from "@/lib/mermas/rules";

const ROUTE = "/dashboard/mermas";

function fail(message: string): never {
  redirect(`${ROUTE}?error=${encodeURIComponent(message)}`);
}

export async function registrarMerma(formData: FormData): Promise<void> {
  const context = await requirePanelUser();
  if (!canManageWastes(context.roles)) redirect("/market");

  const opcion = String(formData.get("opcion") ?? "").split("|");
  const productoSemanal = Number(opcion[0]);
  const pedido = Number(opcion[1]);
  const cantidad = Number(formData.get("cantidad"));
  const decision = Number(formData.get("decision"));
  const parsed = validarMerma(
    cantidad,
    String(formData.get("motivo") ?? ""),
    String(formData.get("comentarios") ?? ""),
  );
  if (!parsed.ok) fail(parsed.error);
  if (
    !Number.isInteger(productoSemanal) ||
    productoSemanal <= 0 ||
    !Number.isInteger(pedido) ||
    pedido <= 0 ||
    !Number.isInteger(decision) ||
    decision <= 0
  ) {
    fail("Selecciona un producto, un pedido y una decisión válidos.");
  }

  const supabase = await getServerClient();
  const { error } = await supabase.rpc("registrar_merma", {
    p_producto_semanal: productoSemanal,
    p_pedido: pedido,
    p_cantidad: parsed.cantidad,
    p_motivo: parsed.motivo,
    p_comentarios: parsed.comentarios,
    p_decision: decision,
  });
  if (error) {
    const texto = error.message.toLowerCase();
    if (texto.includes("stock insuficiente")) {
      fail(`Stock insuficiente. Revisa el disponible del producto semanal.`);
    }
    if (texto.includes("no pertenece")) {
      fail("El producto no pertenece al pedido seleccionado.");
    }
    if (texto.includes("permiso") || texto.includes("solo un")) {
      fail("No tienes permiso para registrar mermas.");
    }
    fail("No se pudo registrar la merma. Intenta de nuevo.");
  }

  revalidatePath(ROUTE);
  redirect(`${ROUTE}?ok=${encodeURIComponent("Merma registrada correctamente.")}`);
}
