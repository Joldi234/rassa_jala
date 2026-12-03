import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";

const srcDir = new URL("../src/", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const path = specifier.slice(2);
      return nextResolve(
        new URL(path.endsWith(".ts") ? path : `${path}.ts`, srcDir).href,
        context,
      );
    }
    return nextResolve(specifier, context);
  },
});

const load = (path) => import(new URL(`../src/lib/${path}.ts`, import.meta.url).href);

const orders = await load("orders/rules");
const cart = await load("orders/cart");
const payments = await load("payments/rules");
const liquidaciones = await load("liquidaciones/rules");
const familias = await load("familias/rules");
const mermas = await load("mermas/rules");
const chat = await load("chat/rules");

const buyer = { userId: 1, roles: ["Cliente"] };
const seller = { userId: 2, roles: ["Vendedor"] };
const admin = { userId: 3, roles: ["Admin"] };
const order = {
  clientId: 1,
  sellerId: 2,
  status: "pendiente",
};

test("los totales del pedido se calculan en centavos", () => {
  assert.deepEqual(orders.computeOrderTotals([{ price: 0.1, quantity: 3 }]), {
    subtotal: 0.3,
    iva: 0.06,
    total: 0.36,
  });
  assert.throws(
    () => orders.computeOrderTotals([{ price: 10, quantity: 0 }]),
    /Datos de producto inválidos/,
  );
});

test("los totales respetan una tasa de IVA configurada", () => {
  assert.deepEqual(orders.computeOrderTotals([{ price: 100, quantity: 1 }], 0.16), {
    subtotal: 100,
    iva: 16,
    total: 116,
  });
  assert.deepEqual(orders.computeOrderTotals([{ price: 100, quantity: 1 }], 0), {
    subtotal: 100,
    iva: 0,
    total: 100,
  });
  assert.throws(
    () => orders.computeOrderTotals([{ price: 100, quantity: 1 }], 1.5),
    /Tasa de IVA inválida/,
  );
});

test("el carrito acumula productos, respeta el stock y permite quitarlos", () => {
  const base = {
    id_producto_semanal: 5,
    nombre: "Jitomate",
    precio: 20,
    unidad: "kg",
    stock: 3,
    imageUrl: null,
    productor: "Ana",
  };
  let items = cart.upsertCartItem([], { ...base, cantidad: 2 });
  assert.equal(items.length, 1);
  assert.equal(items[0].cantidad, 2);
  items = cart.upsertCartItem(items, { ...base, cantidad: 2 });
  assert.equal(items[0].cantidad, 3);
  items = cart.upsertCartItem(items, {
    ...base,
    id_producto_semanal: 6,
    nombre: "Cebolla",
    cantidad: 1,
  });
  assert.equal(items.length, 2);
  assert.equal(cart.cartCount(items), 4);
  assert.deepEqual(
    cart.cartToOrderItems(items).map((item) => [item.id_producto_semanal, item.cantidad]),
    [
      [5, 3],
      [6, 1],
    ],
  );
  items = cart.updateCartQuantity(items, 5, 1);
  assert.equal(items[0].cantidad, 1);
  items = cart.updateCartQuantity(items, 5, 0);
  assert.equal(items.length, 1);
  assert.deepEqual(cart.removeCartItem(items, 6), []);
  assert.equal(cart.upsertCartItem([], { ...base, stock: 0, cantidad: 1 }).length, 0);
});

test("el payload del carrito se parsea y valida en el servidor", () => {
  assert.deepEqual(
    orders.parseOrderItemsJson(
      JSON.stringify([
        { id_producto_semanal: 1, cantidad: 2 },
        { id_producto_semanal: 2, cantidad: 1 },
      ]),
    ),
    {
      ok: true,
      items: [
        { id_producto_semanal: 1, cantidad: 2 },
        { id_producto_semanal: 2, cantidad: 1 },
      ],
    },
  );
  assert.equal(orders.parseOrderItemsJson("no-json").ok, false);
  assert.equal(orders.parseOrderItemsJson("[]").ok, false);
  assert.equal(
    orders.parseOrderItemsJson(
      JSON.stringify([{ id_producto_semanal: 1, cantidad: 0 }]),
    ).ok,
    false,
  );
});

test("un pago sólo se acepta por el total exacto del pedido", () => {
  const base = { pedido: 7, tipoPago: 1, monto: 121, totalPedido: 121 };
  assert.deepEqual(payments.validatePayment({ ...base, referencia: "  ABC  " }), {
    ok: true,
    monto: 121,
    referencia: "ABC",
  });
  assert.equal(payments.validatePayment({ ...base, monto: 120.99 }).ok, false);
  assert.equal(payments.validatePayment({ ...base, monto: 0 }).ok, false);
});

test("la comisión y el saldo a liquidar respetan el redondeo en centavos", () => {
  assert.equal(liquidaciones.calcularComision(99.99), 10);
  assert.equal(liquidaciones.montoLiquidar(99.99, 10), 89.99);
  const semana2025 = liquidaciones.validarPeriodo(2025, 1);
  const semana2026 = liquidaciones.validarPeriodo(2026, 1);
  assert.equal(semana2025.ok, true);
  assert.equal(semana2026.ok, true);
  assert.notEqual(semana2025.inicio, semana2026.inicio);
});

test("la visibilidad del pedido y del recibo depende del propietario", () => {
  assert.equal(orders.canViewOrder(buyer, order), true);
  assert.equal(orders.canViewOrder({ userId: 9, roles: ["Cliente"] }, order), false);
  assert.equal(orders.canViewOrder(seller, order), true);
  assert.equal(orders.canViewOrder({ userId: 9, roles: ["Vendedor"] }, order), false);
  assert.equal(orders.canViewOrder(admin, order), true);
  assert.equal(orders.canManageOrder(buyer, order), false);
  assert.equal(orders.canManageOrder(seller, order), true);
  assert.equal(
    orders.canManageOrder({ userId: 9, roles: ["Vendedor"] }, { ...order, sellerId: null }),
    true,
  );
  assert.equal(
    payments.canViewReceipt({ userId: 9, roles: ["Cliente"] }, order),
    false,
  );
  assert.equal(payments.canRegisterPayment(seller, { sellerId: 2, status: "listo_para_retirar" }), true);
  assert.equal(payments.canRegisterPayment(seller, { sellerId: 2, status: "pendiente" }), false);
});

test("sólo el autor edita su mensaje", () => {
  assert.equal(chat.puedeEditarMensaje(7, 7), true);
  assert.equal(chat.puedeEditarMensaje(7, 8), false);
});

test("sólo Admin gestiona familias y valida nombres y miembros", () => {
  assert.equal(familias.puedeGestionarFamilias(["Admin"]), true);
  assert.equal(familias.puedeGestionarFamilias(["Vendedor"]), false);
  assert.deepEqual(familias.validarFamilia("  La Rosa  ", "  "), {
    ok: true,
    nombre: "La Rosa",
    detalle: null,
  });
  assert.equal(familias.validarFamilia("ab", "").ok, false);
  assert.equal(familias.validarFamilia("Valida", "x".repeat(301)).ok, false);
  assert.equal(familias.validarMiembro(4).ok, true);
  assert.equal(familias.validarMiembro(0).ok, false);
  assert.equal(familias.validarMiembro(1.5).ok, false);
});

test("el límite de crédito sigue validándose en la base de datos", () => {
  const sql = readFileSync(
    new URL("../supabase/migrations/005_pedidos_atomicos.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /v_gasto \+ v_total > v_limite/);
  const reglas = readFileSync(new URL("../src/lib/familias/rules.ts", import.meta.url), "utf8");
  assert.doesNotMatch(reglas, /limite|crédito|credito/i);
});

test("los mensajes y grupos de chat se validan antes de guardarse", () => {
  assert.deepEqual(chat.validarContenidoMensaje("  hola  "), {
    ok: true,
    contenido: "hola",
  });
  assert.equal(chat.validarContenidoMensaje("   ").ok, false);
  assert.equal(chat.validarContenidoMensaje("x".repeat(2000)).ok, true);
  assert.equal(chat.validarContenidoMensaje("x".repeat(2001)).ok, false);
  assert.deepEqual(chat.validarNombreConversacion("  Grupo  "), {
    ok: true,
    nombre: "Grupo",
  });
  assert.equal(chat.validarNombreConversacion("ab").ok, false);
  assert.equal(chat.validarNombreConversacion("x".repeat(101)).ok, false);
  assert.deepEqual(chat.validarParticipantes([1, 2, 2]), { ok: true, ids: [1, 2] });
  assert.equal(chat.validarParticipantes([1]).ok, false);
  assert.equal(chat.validarParticipantes([1, 0]).ok, false);
  assert.equal(chat.validarParticipantes([1, 1.5]).ok, false);
});

test("la cola offline reconoce duplicados y ordena los mensajes para mostrarlos", () => {
  assert.equal(chat.esErrorDuplicado(new Error("duplicate key value violates unique")), true);
  assert.equal(chat.esErrorDuplicado("23505"), true);
  assert.equal(chat.esErrorDuplicado(new Error("El mensaje ya fue enviado.")), true);
  assert.equal(chat.esErrorDuplicado(new Error("Sin conexión")), false);

  const recientes = [
    { id_mensaje: 3, creado_en: "2026-11-10T10:00:00Z" },
    { id_mensaje: 1, creado_en: "2026-11-10T10:00:00Z" },
    { id_mensaje: 2, creado_en: "2026-11-09T10:00:00Z" },
  ];
  assert.deepEqual(
    chat.ordenarMensajesAscendente(recientes).map((mensaje) => mensaje.id_mensaje),
    [2, 1, 3],
  );
});

test("las mermas exigen cantidad positiva y motivo, y el periodo conserva el año", () => {
  assert.equal(mermas.canManageWastes(["Vendedor"]), true);
  assert.equal(mermas.canManageWastes(["Cliente"]), false);
  assert.equal(mermas.canViewWasteSummary(["Admin"]), true);
  assert.equal(mermas.canViewWasteSummary(["Vendedor"]), false);
  assert.deepEqual(mermas.validarMerma(3, "  Daño  ", "  "), {
    ok: true,
    cantidad: 3,
    motivo: "Daño",
    comentarios: null,
  });
  assert.equal(mermas.validarMerma(0, "Daño", "").ok, false);
  assert.equal(mermas.validarMerma(1, "   ", "").ok, false);
  assert.equal(mermas.etiquetaPeriodo("2026-45", "semana"), "Semana 45 de 2026");
});
