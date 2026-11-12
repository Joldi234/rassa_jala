import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Faltan variables de entorno de Supabase. Revisa .env.local"
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      roles: {
        Row: {
          id_rol: number;
          nombre_rol: string;
          descripcion: string;
          creado_en: string;
          estado: boolean;
        };
        Insert: {
          id_rol?: number;
          nombre_rol: string;
          descripcion: string;
          creado_en?: string;
          estado?: boolean;
        };
        Update: {
          id_rol?: number;
          nombre_rol?: string;
          descripcion?: string;
          creado_en?: string;
          estado?: boolean;
        };
      };
      usuario: {
        Row: {
          id_usuario: number;
          fk_persona: number;
          telefono: string;
          contrasenia: string;
          correo: string;
          fk_rol: number;
          creado_en: string;
          estado: boolean;
          auth_user_id: string | null;
        };
        Insert: {
          id_usuario?: number;
          fk_persona: number;
          telefono: string;
          contrasenia: string;
          correo: string;
          fk_rol: number;
          creado_en?: string;
          estado?: boolean;
          auth_user_id?: string | null;
        };
        Update: {
          id_usuario?: number;
          fk_persona?: number;
          telefono?: string;
          contrasenia?: string;
          correo?: string;
          fk_rol?: number;
          creado_en?: string;
          estado?: boolean;
          auth_user_id?: string | null;
        };
      };
      usuario_roles: {
        Row: {
          fk_usuario: number;
          fk_rol: number;
          creado_en: string;
          estado: boolean;
        };
        Insert: {
          fk_usuario: number;
          fk_rol: number;
          creado_en?: string;
          estado?: boolean;
        };
        Update: {
          fk_usuario?: number;
          fk_rol?: number;
          creado_en?: string;
          estado?: boolean;
        };
      };
      producto: {
        Row: {
          id_producto: number;
          nombre_producto: string;
          fk_categoria: number;
          es_perecedero: boolean;
          estado: boolean;
          creado_en: string;
        };
        Insert: {
          id_producto?: number;
          nombre_producto: string;
          fk_categoria: number;
          es_perecedero?: boolean;
          estado?: boolean;
          creado_en?: string;
        };
        Update: {
          id_producto?: number;
          nombre_producto?: string;
          fk_categoria?: number;
          es_perecedero?: boolean;
          estado?: boolean;
          creado_en?: string;
        };
      };
      publicacion_semanal: {
        Row: {
          id_publicacion: number;
          fk_agricultor: number;
          fecha_publicacion: string;
          semana: number;
          estado: string;
          creado_en: string;
        };
        Insert: {
          id_publicacion?: number;
          fk_agricultor: number;
          fecha_publicacion: string;
          semana: number;
          estado?: string;
          creado_en?: string;
        };
        Update: {
          id_publicacion?: number;
          fk_agricultor?: number;
          fecha_publicacion?: string;
          semana?: number;
          estado?: string;
          creado_en?: string;
        };
      };
      producto_semanal: {
        Row: {
          id_producto_semanal: number;
          fk_publicacion: number;
          fk_producto: number;
          fk_unidad: number;
          stock: number;
          precio: number;
          foto: string | null;
          estado: string;
          creado_en: string;
        };
        Insert: {
          id_producto_semanal?: number;
          fk_publicacion: number;
          fk_producto: number;
          fk_unidad: number;
          stock: number;
          precio: number;
          foto?: string | null;
          estado?: string;
          creado_en?: string;
        };
        Update: {
          id_producto_semanal?: number;
          fk_publicacion?: number;
          fk_producto?: number;
          fk_unidad?: number;
          stock?: number;
          precio?: number;
          foto?: string | null;
          estado?: string;
          creado_en?: string;
        };
      };
      pedido_cabecera: {
        Row: {
          id_pedido: number;
          fk_cliente: number;
          fk_estado: number;
          subtotal: number;
          iva: number;
          fk_vendedor: number | null;
          fecha_expiracion: string | null;
          total: number;
          creado_en: string;
        };
        Insert: {
          id_pedido?: number;
          fk_cliente: number;
          fk_estado?: number;
          subtotal: number;
          iva: number;
          fk_vendedor?: number | null;
          fecha_expiracion?: string | null;
          total?: number;
          creado_en?: string;
        };
        Update: {
          id_pedido?: number;
          fk_cliente?: number;
          fk_estado?: number;
          subtotal?: number;
          iva?: number;
          fk_vendedor?: number | null;
          fecha_expiracion?: string | null;
          total?: number;
          creado_en?: string;
        };
      };
      detalle_pedido: {
        Row: {
          id_detalle: number;
          fk_pedido: number;
          fk_producto_semanal: number;
          nombre_producto: string;
          precio_unitario: number;
          cantidad: number;
          importe: number;
          creado_en: string;
        };
        Insert: {
          id_detalle?: number;
          fk_pedido: number;
          fk_producto_semanal: number;
          nombre_producto: string;
          precio_unitario: number;
          cantidad: number;
          importe?: number;
          creado_en?: string;
        };
        Update: {
          id_detalle?: number;
          fk_pedido?: number;
          fk_producto_semanal?: number;
          nombre_producto?: string;
          precio_unitario?: number;
          cantidad?: number;
          importe?: number;
          creado_en?: string;
        };
      };
    };
  };
};

export type DatabaseTable = keyof Database["public"]["Tables"];