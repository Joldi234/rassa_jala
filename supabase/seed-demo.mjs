#!/usr/bin/env node
/**
 * Datos de demostración para RASSA JALA (solo desarrollo).
 *
 * Crea, de forma idempotente:
 *   - una publicación de la semana en curso para el agricultor demo, con
 *     productos semanales activos, para que el mercado tenga catálogo;
 *   - una conversación grupal "Grupo Jala" con los cuatro usuarios demo y
 *     algunos mensajes (algunos sin leer).
 *
 * Lee NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY desde .env.local.
 * No toca el esquema ni modifica migraciones. Ejecutar desde la raíz:
 *
 *   node supabase/seed-demo.mjs
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const DAY_IN_MS = 86_400_000;
const MEXICO_TIME_ZONE = "America/Mexico_City";
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnv() {
  const env = {};
  try {
    const raw = readFileSync(resolve(REPO_ROOT, ".env.local"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      let value = match[2].trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      env[match[1]] = value;
    }
  } catch {
    throw new Error("No se encontró .env.local en la raíz del repositorio.");
  }
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local.");
  }
  return env;
}

// Réplica de src/lib/week.ts para no depender de TypeScript desde Node.
function isoDateInMexico(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MEXICO_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function isoWeekAndYear(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const isoYear = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / DAY_IN_MS + 1) / 7);
  return { week, year: isoYear };
}

function currentWeekRange(now = new Date()) {
  const [year, month, day] = isoDateInMexico(now).split("-").map(Number);
  const todayUtc = Date.UTC(year, month - 1, day);
  const weekday = new Date(todayUtc).getUTCDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  return {
    start: new Date(todayUtc + mondayOffset * DAY_IN_MS).toISOString().slice(0, 10),
    end: new Date(todayUtc + (mondayOffset + 6) * DAY_IN_MS).toISOString().slice(0, 10),
  };
}

const DEMO_USERS = {
  admin: "admin@rassajala.mx",
  cliente: "cliente@rassajala.mx",
  vendedor: "vendedor@rassajala.mx",
  agricultor: "agricultor@rassajala.mx",
};

// Productos reales del catálogo sembrado por la migración base.
const DEMO_ITEMS = [
  { nombre: "Tomate Saladet", unidad: "Kilogramo", precio: 28.5, stock: 40 },
  { nombre: "Cebolla Blanca", unidad: "Kilogramo", precio: 24, stock: 35 },
  { nombre: "Lechuga Romana", unidad: "Pieza", precio: 15, stock: 25 },
  { nombre: "Zanahoria", unidad: "Kilogramo", precio: 18.5, stock: 30 },
  { nombre: "Papa", unidad: "Kilogramo", precio: 26, stock: 50 },
  { nombre: "Cilantro", unidad: "Manojo", precio: 8, stock: 60 },
  { nombre: "Aguacate", unidad: "Kilogramo", precio: 55, stock: 20 },
  { nombre: "Queso Fresco", unidad: "Kilogramo", precio: 120, stock: 10 },
];

const DEMO_CONVERSATION = "Grupo Jala";

const DEMO_MESSAGES = [
  { from: "agricultor", minutesAgo: 95, text: "¡Buenos días! Ya subí la publicación de esta semana con jitomate y aguacate." },
  { from: "cliente", minutesAgo: 80, text: "Perfecto, voy a revisar el mercado. ¿El aguacate está de temporada?" },
  { from: "agricultor", minutesAgo: 72, text: "Sí, está en su mejor momento. También hay queso fresco recién hecho." },
  { from: "vendedor", minutesAgo: 55, text: "Recuerden que los pedidos se confirman antes del viernes para la entrega del sábado." },
  { from: "cliente", minutesAgo: 30, text: "Anotado. ¿Me pueden apartar dos kilos de tomate?", leido: false },
  { from: "agricultor", minutesAgo: 12, text: "Claro que sí, quedan apartados. ¡Gracias!", leido: false },
];

async function must(query, message) {
  const { data, error } = await query;
  if (error) throw new Error(`${message}: ${error.message}`);
  return data;
}

async function main() {
  const env = loadEnv();
  const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const usuarios = await must(
    admin.from("usuario").select("id_usuario, correo").in("correo", Object.values(DEMO_USERS)),
    "No se pudieron leer los usuarios demo",
  );
  const userIdByEmail = new Map((usuarios ?? []).map((u) => [u.correo, u.id_usuario]));
  for (const [rol, correo] of Object.entries(DEMO_USERS)) {
    if (!userIdByEmail.has(correo)) {
      throw new Error(`Falta el usuario demo ${rol} (${correo}). Ejecuta las migraciones base.`);
    }
  }
  const agricultorId = userIdByEmail.get(DEMO_USERS.agricultor);
  const adminId = userIdByEmail.get(DEMO_USERS.admin);
  const demoUserIds = Object.values(DEMO_USERS).map((correo) => userIdByEmail.get(correo));

  // Publicación de la semana en curso.
  const range = currentWeekRange();
  const { week, year } = isoWeekAndYear(range.start);
  const existentes = await must(
    admin
      .from("publicacion_semanal")
      .select("id_publicacion")
      .eq("fk_agricultor", agricultorId)
      .eq("estado", "publicado")
      .gte("fecha_publicacion", range.start)
      .lte("fecha_publicacion", range.end)
      .limit(1),
    "No se pudo consultar la publicación actual",
  );

  let publicacionId = existentes?.[0]?.id_publicacion ?? null;
  if (publicacionId === null) {
    const inserted = await must(
      admin
        .from("publicacion_semanal")
        .insert({
          fk_agricultor: agricultorId,
          fecha_publicacion: range.start,
          semana: week,
          anio: year,
          estado: "publicado",
        })
        .select("id_publicacion")
        .single(),
      "No se pudo crear la publicación demo",
    );
    publicacionId = inserted.id_publicacion;
    console.log(`Publicación creada (semana ${week}/${year}, id ${publicacionId}).`);
  } else {
    console.log(`Publicación actual ya existe (id ${publicacionId}); se reutiliza.`);
  }

  const itemsActuales = await must(
    admin.from("producto_semanal").select("id_producto_semanal").eq("fk_publicacion", publicacionId),
    "No se pudieron consultar los productos semanales",
  );
  if ((itemsActuales ?? []).length === 0) {
    const nombrePorProducto = new Map(
      DEMO_ITEMS.map((item) => [item.nombre, item]),
    );
    const productos = await must(
      admin
        .from("producto")
        .select("id_producto, nombre_producto")
        .in("nombre_producto", [...nombrePorProducto.keys()]),
      "No se pudo leer el catálogo de productos",
    );
    const unidades = await must(
      admin.from("unidad").select("id_unidad, tipo"),
      "No se pudo leer el catálogo de unidades",
    );
    const productoIdByNombre = new Map(
      (productos ?? []).map((p) => [p.nombre_producto, p.id_producto]),
    );
    const unidadIdByTipo = new Map((unidades ?? []).map((u) => [u.tipo, u.id_unidad]));

    const filas = DEMO_ITEMS.map((item) => {
      const productoId = productoIdByNombre.get(item.nombre);
      const unidadId = unidadIdByTipo.get(item.unidad);
      if (!productoId || !unidadId) {
        throw new Error(`No se pudo resolver ${item.nombre} / ${item.unidad}.`);
      }
      return {
        fk_publicacion: publicacionId,
        fk_producto: productoId,
        fk_unidad: unidadId,
        stock: item.stock,
        precio: item.precio,
        foto: null,
        estado: "activo",
      };
    });

    await must(
      admin.from("producto_semanal").insert(filas).select("id_producto_semanal"),
      "No se pudieron insertar los productos semanales",
    );
    console.log(`Productos semanales insertados: ${filas.length}.`);
  } else {
    console.log(`La publicación ya tiene ${itemsActuales.length} productos; no se duplican.`);
  }

  // Conversación grupal y mensajes.
  const conversaciones = await must(
    admin
      .from("conversacion")
      .select("id_conversacion")
      .eq("nombre", DEMO_CONVERSATION)
      .eq("tipo", true)
      .eq("estado", true)
      .limit(1),
    "No se pudo consultar la conversación demo",
  );

  let conversacionId = conversaciones?.[0]?.id_conversacion ?? null;
  if (conversacionId === null) {
    const inserted = await must(
      admin
        .from("conversacion")
        .insert({
          nombre: DEMO_CONVERSATION,
          tipo: true,
          creado_por: adminId,
          estado: true,
        })
        .select("id_conversacion")
        .single(),
      "No se pudo crear la conversación demo",
    );
    conversacionId = inserted.id_conversacion;
    console.log(`Conversación "${DEMO_CONVERSATION}" creada (id ${conversacionId}).`);
  } else {
    console.log(`Conversación "${DEMO_CONVERSATION}" ya existe (id ${conversacionId}).`);
  }

  // Garantiza que los cuatro usuarios demo sean integrantes (idempotente).
  const integrantes = demoUserIds.map((userId) => ({
    fk_usuario: userId,
    fk_conversacion: conversacionId,
    rol: userId === adminId ? "admin" : "miembro",
    estado: true,
  }));
  await must(
    admin
      .from("integrantes")
      .upsert(integrantes, { onConflict: "fk_usuario,fk_conversacion" })
      .select("id_miembro"),
    "No se pudieron asegurar los integrantes de la conversación",
  );

  const mensajesActuales = await must(
    admin.from("mensaje").select("id_mensaje").eq("fk_conversacion", conversacionId).limit(1),
    "No se pudieron consultar los mensajes demo",
  );
  if ((mensajesActuales ?? []).length === 0) {
    const filas = DEMO_MESSAGES.map((message) => ({
      fk_emisor: userIdByEmail.get(DEMO_USERS[message.from]),
      fk_conversacion: conversacionId,
      contenido: message.text,
      leido: message.leido ?? true,
      creado_en: new Date(Date.now() - message.minutesAgo * 60_000).toISOString(),
      estado: true,
    }));
    await must(
      admin.from("mensaje").insert(filas).select("id_mensaje"),
      "No se pudieron insertar los mensajes demo",
    );
    console.log(`Mensajes insertados: ${filas.length}.`);
  } else {
    console.log("La conversación ya tiene mensajes; no se duplican.");
  }

  // Verificación final.
  const [{ count: itemsCount }, { count: messagesCount }] = await Promise.all([
    admin
      .from("producto_semanal")
      .select("*", { count: "exact", head: true })
      .eq("fk_publicacion", publicacionId)
      .eq("estado", "activo"),
    admin
      .from("mensaje")
      .select("*", { count: "exact", head: true })
      .eq("fk_conversacion", conversacionId)
      .eq("estado", true),
  ]);

  if (!itemsCount || itemsCount === 0) throw new Error("La publicación quedó sin productos.");
  if (!messagesCount || messagesCount === 0) throw new Error("La conversación quedó sin mensajes.");

  console.log(
    `Listo: publicación ${publicacionId} con ${itemsCount} productos y conversación ${conversacionId} con ${messagesCount} mensajes.`,
  );
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
