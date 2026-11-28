/** Validación del servidor para los artículos de una publicación semanal. */

export type PublicationItemInput = {
  fk_producto: number;
  fk_unidad: number;
  stock: number;
  precio: number;
  foto: string | null;
};

export type ItemErrors = Record<string, string>;

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function validateItemInput(input: PublicationItemInput): ItemErrors {
  const errors: ItemErrors = {};
  if (!Number.isInteger(input.fk_producto) || input.fk_producto <= 0) {
    errors.fk_producto = "Selecciona un producto.";
  }
  if (!Number.isInteger(input.fk_unidad) || input.fk_unidad <= 0) {
    errors.fk_unidad = "Selecciona una unidad.";
  }
  if (!Number.isInteger(input.stock) || input.stock <= 0) {
    errors.stock = "El stock debe ser un número entero mayor a 0.";
  }
  if (
    !Number.isFinite(input.precio) ||
    input.precio <= 0 ||
    Math.abs(Math.round(input.precio * 100) - input.precio * 100) > 1e-6
  ) {
    errors.precio = "El precio debe ser mayor a 0 y tener máximo dos decimales.";
  }
  if (input.foto !== null && !isHttpUrl(input.foto)) {
    errors.foto = "La foto debe ser una URL http o https.";
  }
  return errors;
}

/** Condiciones que el backend exigía antes de publicar, verificadas en servidor. */
export function validatePublishableItem(
  item: { stock: number; precio: number; fk_unidad: number; foto: string | null },
): ItemErrors {
  const errors: ItemErrors = {};
  if (item.stock <= 0) errors.stock = "El stock debe ser mayor a 0.";
  if (item.precio <= 0) errors.precio = "El precio debe ser mayor a 0.";
  if (!item.fk_unidad) errors.fk_unidad = "La unidad es requerida.";
  if (!item.foto) errors.foto = "La foto es requerida para publicar.";
  return errors;
}

export function hasErrors(errors: ItemErrors): boolean {
  return Object.keys(errors).length > 0;
}
