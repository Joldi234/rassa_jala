import { requirePanelUser } from "@/lib/auth/roles";
import { getServerClient } from "@/lib/supabase-server";

const LIMIT = 200;

export type WasteItem = {
  id: number;
  producto: string;
  pedidoId: number | null;
  cantidad: number;
  motivo: string;
  decision: string;
  creadoEn: string;
  estado: boolean;
};

export type WasteOption = {
  productoSemanal: number;
  pedido: number;
  etiqueta: string;
};

export type WasteSummary = {
  totalGeneral: number;
  productoMasAfectado: { producto: string; total: number } | null;
  detalle: Array<{
    periodo: string;
    producto: string;
    decision: string;
    cantidad: number;
    mermas: number;
  }>;
};

export type WasteFilters = {
  desde: string;
  hasta: string;
  producto: number | null;
  agrupar: "mes" | "semana";
};

async function catalogos() {
  const supabase = await getServerClient();
  const { data: decisiones, error } = await supabase
    .from("decision_merma")
    .select("id_decision, decision")
    .eq("estado", true)
    .order("decision");
  if (error) throw new Error("No se pudieron cargar las decisiones de merma.");

  const { data: productos } = await supabase
    .from("producto")
    .select("id_producto, nombre_producto")
    .eq("estado", true)
    .order("nombre");
  return {
    decisiones: (decisiones ?? []).map((d) => ({ id: d.id_decision, nombre: d.decision })),
    productos: (productos ?? []).map((p) => ({
      id: p.id_producto,
      nombre: p.nombre_producto,
    })),
  };
}

export async function listWasteCatalog() {
  const context = await requirePanelUser();
  if (!context.roles.some((rol) => rol === "Admin" || rol === "Vendedor")) {
    return { opciones: [] as WasteOption[], decisiones: [], productos: [] };
  }
  const { decisiones, productos } = await catalogos();
  const supabase = await getServerClient();
  let pedidos = supabase.from("pedido_cabecera").select("id_pedido");
  if (!context.roles.includes("Admin")) {
    pedidos = pedidos.eq("fk_vendedor", context.profile.id_usuario);
  }
  const { data: pedidosData, error: pedidosError } = await pedidos.limit(LIMIT);
  if (pedidosError) throw new Error("No se pudieron cargar los pedidos.");
  const ids = (pedidosData ?? []).map((p) => p.id_pedido);
  if (ids.length === 0) return { opciones: [] as WasteOption[], decisiones, productos };

  const { data: detalles, error } = await supabase
    .from("detalle_pedido")
    .select("fk_pedido, fk_producto_semanal, nombre_producto")
    .in("fk_pedido", ids)
    .limit(LIMIT);
  if (error) throw new Error("No se pudieron cargar los productos de los pedidos.");

  return {
    opciones: (detalles ?? []).map((d) => ({
      productoSemanal: d.fk_producto_semanal,
      pedido: d.fk_pedido,
      etiqueta: `${d.nombre_producto} (pedido #${d.fk_pedido})`,
    })),
    decisiones,
    productos,
  };
}

export async function listMermas(): Promise<WasteItem[]> {
  const context = await requirePanelUser();
  if (!context.roles.some((rol) => rol === "Admin" || rol === "Vendedor")) return [];
  const { decisiones } = await catalogos();
  const decisionPorId = new Map(decisiones.map((d) => [d.id, d.nombre]));
  const supabase = await getServerClient();

  let pedidosIds: number[] | null = null;
  if (!context.roles.includes("Admin")) {
    const { data: pedidos } = await supabase
      .from("pedido_cabecera")
      .select("id_pedido")
      .eq("fk_vendedor", context.profile.id_usuario)
      .limit(LIMIT);
    pedidosIds = (pedidos ?? []).map((p) => p.id_pedido);
    if (pedidosIds.length === 0) return [];
  }

  let query = supabase
    .from("merma")
    .select("id_merma, fk_producto_semanal, fk_pedido, cantidad, motivo, fk_decision, creado_en, estado")
    .eq("estado", true)
    .order("creado_en", { ascending: false })
    .limit(LIMIT);
  if (pedidosIds) query = query.in("fk_pedido", pedidosIds);
  const { data, error } = await query;
  if (error) throw new Error("No se pudieron cargar las mermas.");

  let detalles: Array<{ fk_producto_semanal: number; nombre_producto: string }> = [];
  if (data && data.length) {
    const { data: filas } = await supabase
      .from("detalle_pedido")
      .select("fk_producto_semanal, nombre_producto")
      .in(
        "fk_producto_semanal",
        [...new Set(data.map((m) => m.fk_producto_semanal))],
      );
    detalles = filas ?? [];
  }
  const nombres = new Map(
    detalles.map((d) => [d.fk_producto_semanal, d.nombre_producto]),
  );

  return (data ?? []).map((merma) => ({
    id: merma.id_merma,
    producto: nombres.get(merma.fk_producto_semanal) ?? `#${merma.fk_producto_semanal}`,
    pedidoId: merma.fk_pedido,
    cantidad: merma.cantidad,
    motivo: merma.motivo,
    decision: decisionPorId.get(merma.fk_decision) ?? `#${merma.fk_decision}`,
    creadoEn: merma.creado_en,
    estado: merma.estado,
  }));
}

export async function resumenMermas(filtros: WasteFilters): Promise<WasteSummary> {
  const context = await requirePanelUser();
  if (!context.roles.includes("Admin")) {
    throw new Error("El resumen de mermas es exclusivo de administradores.");
  }
  const supabase = await getServerClient();
  const { data, error } = await supabase.rpc("resumen_mermas", {
    p_desde: filtros.desde || null,
    p_hasta: filtros.hasta || null,
    p_producto: filtros.producto,
    p_agrupar: filtros.agrupar,
  });
  if (error || !data) throw new Error("No se pudo calcular el resumen de mermas.");
  return {
    totalGeneral: Number(data.total_general ?? 0),
    productoMasAfectado: data.producto_mas_afectado
      ? {
          producto: data.producto_mas_afectado.producto,
          total: Number(data.producto_mas_afectado.total_cantidad),
        }
      : null,
    detalle: (data.detalle ?? []).map((fila) => ({
      periodo: fila.periodo,
      producto: fila.producto,
      decision: fila.decision,
      cantidad: Number(fila.total_cantidad),
      mermas: Number(fila.total_mermas),
    })),
  };
}
