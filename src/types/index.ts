export type UserRole = "Admin" | "Vendedor" | "Agricultor" | "Cliente";

export interface UserRoleItem {
  id_rol: number;
  nombre_rol: string;
  descripcion: string;
  estado: boolean;
}

export interface UserProfile {
  id_usuario: number;
  fk_persona: number;
  telefono: string;
  correo: string;
  fk_rol: number;
  estado: boolean;
  auth_user_id: string | null;
  roles?: UserRoleItem[];
}

export interface Product {
  id_producto: number;
  nombre_producto: string;
  fk_categoria: number;
  es_perecedero: boolean;
  estado: boolean;
  creado_en: string;
}

export interface WeeklyPublication {
  id_publicacion: number;
  fk_agricultor: number;
  fecha_publicacion: string;
  semana: number;
  estado: string;
  creado_en: string;
}

export interface WeeklyProduct {
  id_producto_semanal: number;
  fk_publicacion: number;
  fk_producto: number;
  fk_unidad: number;
  stock: number;
  precio: number;
  foto: string | null;
  estado: string;
  creado_en: string;
}

export interface OrderHeader {
  id_pedido: number;
  fk_cliente: number;
  fk_estado: number;
  subtotal: number;
  iva: number;
  fk_vendedor: number | null;
  fecha_expiracion: string | null;
  total: number;
  creado_en: string;
}

export interface OrderDetail {
  id_detalle: number;
  fk_pedido: number;
  fk_producto_semanal: number;
  nombre_producto: string;
  precio_unitario: number;
  cantidad: number;
  importe: number;
  creado_en: string;
}

export interface Payment {
  id_pago: number;
  fk_pedido: number;
  fk_tipo: number;
  monto: number;
  referencia: string | null;
  creado_en: string;
}

export interface Receipt {
  id_recibo: number;
  fk_pago: number;
  fk_pedido: number;
  folio: string;
  monto: number;
  creado_en: string;
}

export interface Settlement {
  id_liquidacion: number;
  fk_agricultor: number;
  periodo_inicio: string;
  periodo_fin: string;
  monto_ventas: number;
  comision: number;
  monto_liquidar: number;
  fk_pago_liquidacion: number | null;
  estado: string;
  creado_en: string;
}

export interface Harvest {
  id_recoleccion: number;
  fk_agricultor: number;
  fecha_recoleccion: string;
  hora_inicio: string | null;
  hora_fin: string | null;
  estado: string;
  comentarios: string | null;
  creado_en: string;
}

export interface ProductImage {
  id_imagen: number;
  fk_producto: number;
  url: string;
  es_principal: boolean;
  creado_en: string;
}

export interface Message {
  id_mensaje: number;
  fk_emisor: number;
  fk_conversacion: number;
  contenido: string | null;
  leido: boolean;
  creado_en: string;
  estado: boolean;
}

export interface Conversation {
  id_conversacion: number;
  nombre: string | null;
  tipo: boolean;
  creado_en: string;
  estado: boolean;
}

export interface Merma {
  id_merma: number;
  fk_producto_semanal: number;
  cantidad: number;
  motivo: string;
  comentarios: string | null;
  fk_decision: number;
  creado_en: string;
  estado: boolean;
}

export interface Family {
  id_familia: number;
  fk_jefe_familia: number;
  nombre_familia: string;
  detalle_familia: string | null;
  creado_en: string;
  estado: boolean;
}

export interface FamilyUser {
  id_familia_usuario: number;
  fk_usuario: number;
  fk_familia: number;
  estado: boolean;
  creado_en: string;
}

export interface ClientLimit {
  id_limite: number;
  fk_usuario: number;
  monto: number;
  creado_en: string;
}