import type { RowOf } from "@/lib/database.types";

export type UserRole = "Admin" | "Vendedor" | "Agricultor" | "Cliente";

/** Proyección de `roles` usada en la interfaz; no es una fila de `usuario_roles`. */
export type UserRoleItem = Pick<
  RowOf<"roles">,
  "id_rol" | "nombre_rol" | "descripcion" | "estado"
>;

export type UserProfile = RowOf<"usuario"> & { roles?: UserRoleItem[] };
export type Product = RowOf<"producto">;
export type WeeklyPublication = RowOf<"publicacion_semanal">;
export type WeeklyProduct = RowOf<"producto_semanal">;
export type OrderHeader = RowOf<"pedido_cabecera">;
export type OrderDetail = RowOf<"detalle_pedido">;
export type Payment = RowOf<"pago">;
export type Receipt = RowOf<"recibo">;
export type Settlement = RowOf<"liquidacion">;
export type Harvest = RowOf<"recoleccion">;
export type ProductImage = RowOf<"producto_imagen">;
export type Message = RowOf<"mensaje">;
export type Conversation = RowOf<"conversacion">;
export type Merma = RowOf<"merma">;
export type Family = RowOf<"familia">;
export type FamilyUser = RowOf<"familia_usuario">;
export type ClientLimit = RowOf<"limite_cliente">;
