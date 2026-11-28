import { redirect } from "next/navigation";
import { getSessionContext, type SessionContext } from "@/lib/auth/roles";
import type { RowOf } from "@/lib/database.types";
import { mexicanDateTimeFormatter } from "@/lib/format";
import type { RassaClient } from "@/lib/supabase";
import { getServerClient } from "@/lib/supabase-server";

const SETTLEMENT_LIMIT = 100;

type Settlement = RowOf<"liquidacion">;

async function requireAdmin(): Promise<SessionContext> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (!context.roles.includes("Admin")) redirect("/market");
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

/** Nombres de agricultores activos; el rpc ya valida la pertenencia al rol. */
async function farmerNames(supabase: RassaClient): Promise<Map<number, string>> {
  const { data: roles } = await supabase
    .from("roles")
    .select("id_rol")
    .eq("nombre_rol", "Agricultor")
    .eq("estado", true);
  const roleIds = (roles ?? []).map((role) => role.id_rol);
  if (roleIds.length === 0) return new Map();

  const { data: assignments } = await supabase
    .from("usuario_roles")
    .select("fk_usuario")
    .in("fk_rol", roleIds)
    .eq("estado", true);
  const userIds = [...new Set((assignments ?? []).map((item) => item.fk_usuario))];
  if (userIds.length === 0) return new Map();

  const { data: users } = await supabase
    .from("usuario")
    .select("id_usuario, fk_persona")
    .in("id_usuario", userIds);
  const personaIds = [...new Set((users ?? []).map((user) => user.fk_persona))];
  if (personaIds.length === 0) return new Map();

  const { data: personas } = await supabase
    .from("persona")
    .select("id_persona, nombre, apellido_paterno, apellido_materno")
    .in("id_persona", personaIds);
  const byPersona = new Map(
    (personas ?? []).map((person) => [person.id_persona, fullName(person)]),
  );
  return new Map(
    (users ?? []).map((user) => [
      user.id_usuario,
      byPersona.get(user.fk_persona) ?? "—",
    ]),
  );
}

export type FarmerOption = { id: number; name: string };

export async function listFarmers(): Promise<FarmerOption[]> {
  await requireAdmin();
  const supabase = await getServerClient();
  return [...(await farmerNames(supabase))].map(([id, name]) => ({ id, name }));
}

export type SettlementSummary = {
  id: number;
  agricultor: string;
  inicio: string;
  fin: string;
  ventas: number;
  comision: number;
  total: number;
  estado: Settlement["estado"];
  creadoEn: string;
};

export type SettlementDetail = SettlementSummary & {
  tasaComision: number;
  folio: string | null;
  fechaLabel: string;
  sales: { pedido: number; monto: number }[];
};

/** Solo administradores: las liquidaciones no son visibles para el comprador. */
export async function listSettlements(): Promise<SettlementSummary[]> {
  await requireAdmin();
  const supabase = await getServerClient();
  const { data, error } = await supabase
    .from("liquidacion")
    .select("*")
    .order("creado_en", { ascending: false })
    .limit(SETTLEMENT_LIMIT);
  if (error) throw new Error("No se pudieron cargar las liquidaciones.");

  const names = await farmerNames(supabase);
  return (data ?? []).map((settlement) => ({
    id: settlement.id_liquidacion,
    agricultor: names.get(settlement.fk_agricultor) ?? "—",
    inicio: settlement.periodo_inicio,
    fin: settlement.periodo_fin,
    ventas: settlement.monto_ventas,
    comision: settlement.comision,
    total: settlement.monto_liquidar,
    estado: settlement.estado,
    creadoEn: settlement.creado_en,
  }));
}

export async function getSettlement(id: number): Promise<SettlementDetail | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  await requireAdmin();
  const supabase = await getServerClient();
  const { data: settlement, error } = await supabase
    .from("liquidacion")
    .select("*")
    .eq("id_liquidacion", id)
    .maybeSingle();
  if (error || !settlement) return null;

  const { data: sales, error: salesError } = await supabase
    .from("liquidacion_venta")
    .select("fk_pedido, monto_aportado")
    .eq("fk_liquidacion", id)
    .order("id_liquidacion_venta", { ascending: true });
  if (salesError) throw new Error("No se pudo cargar el detalle de la liquidación.");

  const { data: pago } = settlement.fk_pago_liquidacion
    ? await supabase
        .from("pago")
        .select("folio")
        .eq("id_pago", settlement.fk_pago_liquidacion)
        .maybeSingle()
    : { data: null };

  return {
    id: settlement.id_liquidacion,
    agricultor: (await farmerNames(supabase)).get(settlement.fk_agricultor) ?? "—",
    inicio: settlement.periodo_inicio,
    fin: settlement.periodo_fin,
    ventas: settlement.monto_ventas,
    comision: settlement.comision,
    total: settlement.monto_liquidar,
    estado: settlement.estado,
    creadoEn: settlement.creado_en,
    tasaComision: settlement.tasa_comision,
    folio: pago?.folio ?? null,
    fechaLabel: mexicanDateTimeFormatter.format(new Date(settlement.creado_en)),
    sales: (sales ?? []).map((sale) => ({
      pedido: sale.fk_pedido,
      monto: sale.monto_aportado,
    })),
  };
}

export async function listPaymentTypes(): Promise<{ id: number; name: string }[]> {
  await requireAdmin();
  const supabase = await getServerClient();
  const { data, error } = await supabase
    .from("tipo_pago")
    .select("id_tipo_pago, nombre")
    .order("id_tipo_pago");
  if (error) throw new Error("No se pudieron cargar los métodos de pago.");
  return (data ?? []).map((tipo) => ({ id: tipo.id_tipo_pago, name: tipo.nombre }));
}
