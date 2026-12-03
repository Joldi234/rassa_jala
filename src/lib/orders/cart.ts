/**
 * Carrito del cliente. Vive en localStorage hasta confirmar el pedido; el
 * servidor vuelve a validar cantidades, stock y precios con el RPC.
 */
import type { OrderItemInput } from "@/lib/orders/rules";

export const CART_KEY = "rassa_carrito_v1";
const CART_EVENT = "rassa-carrito-cambio";

export type CartItem = {
  id_producto_semanal: number;
  nombre: string;
  precio: number;
  unidad: string;
  stock: number;
  imageUrl: string | null;
  productor: string;
  cantidad: number;
};

const EMPTY_CART: CartItem[] = [];

/** Cantidad efectiva: entero entre 1 y el stock; 0 cuando no hay stock. */
export function clampCartQuantity(quantity: number, stock: number): number {
  const max = Math.max(0, Math.floor(stock));
  if (max === 0) return 0;
  const value = Math.floor(Number.isFinite(quantity) ? quantity : 0);
  return Math.min(Math.max(value, 1), max);
}

/** Agrega o acumula un producto sin pasarse del stock disponible. */
export function upsertCartItem(
  items: readonly CartItem[],
  incoming: CartItem,
): CartItem[] {
  const stock = Math.max(0, Math.floor(incoming.stock));
  if (stock === 0) return [...items];
  const existing = items.find(
    (item) => item.id_producto_semanal === incoming.id_producto_semanal,
  );
  const cantidad = clampCartQuantity(
    (existing?.cantidad ?? 0) + incoming.cantidad,
    stock,
  );
  if (cantidad === 0) return [...items];
  const normalized = { ...incoming, stock, cantidad };
  if (!existing) return [...items, normalized];
  return items.map((item) =>
    item.id_producto_semanal === incoming.id_producto_semanal
      ? normalized
      : item,
  );
}

/** Ajusta la cantidad de un producto; con 0 o menos lo elimina. */
export function updateCartQuantity(
  items: readonly CartItem[],
  idProductoSemanal: number,
  cantidad: number,
): CartItem[] {
  if (cantidad <= 0) return removeCartItem(items, idProductoSemanal);
  return items.map((item) =>
    item.id_producto_semanal === idProductoSemanal
      ? { ...item, cantidad: clampCartQuantity(cantidad, item.stock) }
      : item,
  );
}

export function removeCartItem(
  items: readonly CartItem[],
  idProductoSemanal: number,
): CartItem[] {
  return items.filter(
    (item) => item.id_producto_semanal !== idProductoSemanal,
  );
}

export function cartCount(items: readonly CartItem[]): number {
  return items.reduce((total, item) => total + item.cantidad, 0);
}

export function cartToOrderItems(items: readonly CartItem[]): OrderItemInput[] {
  return items.map((item) => ({
    id_producto_semanal: item.id_producto_semanal,
    cantidad: item.cantidad,
  }));
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id_producto_semanal === "number" &&
    Number.isInteger(item.id_producto_semanal) &&
    item.id_producto_semanal > 0 &&
    typeof item.nombre === "string" &&
    typeof item.precio === "number" &&
    Number.isFinite(item.precio) &&
    item.precio >= 0 &&
    typeof item.unidad === "string" &&
    typeof item.stock === "number" &&
    typeof item.productor === "string" &&
    typeof item.cantidad === "number" &&
    (item.imageUrl === null || typeof item.imageUrl === "string")
  );
}

/** Descarta entradas corruptas y recorta cantidades al stock guardado. */
export function parseCart(raw: string): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_CART;
    return parsed.filter(isCartItem).flatMap((item) => {
      const cantidad = clampCartQuantity(item.cantidad, item.stock);
      return cantidad === 0 ? [] : [{ ...item, cantidad }];
    });
  } catch {
    return EMPTY_CART;
  }
}

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;

/** Lectura cacheada para que `useSyncExternalStore` reciba referencias estables. */
export function readCart(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  let raw = "";
  try {
    raw = window.localStorage.getItem(CART_KEY) ?? "";
  } catch {
    return EMPTY_CART;
  }
  if (raw === cachedRaw) return cachedItems;
  cachedRaw = raw;
  cachedItems = raw ? parseCart(raw) : EMPTY_CART;
  return cachedItems;
}

export function writeCart(items: readonly CartItem[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
    cachedRaw = null;
    window.dispatchEvent(new Event(CART_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function clearCart(): void {
  writeCart([]);
}

/** Notifica a esta pestaña y a las demás cuando el carrito cambia. */
export function subscribeCart(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => {
    cachedRaw = null;
    callback();
  };
  window.addEventListener(CART_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CART_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
