/**
 * Tipos derivados de supabase/migrations/000..002.
 * Fuente: esquema real versionado, no el modelo de Django.
 * Regenerar a mano cuando se agregue una migración con columnas nuevas.
 */

type RoleRow = {
  id_rol: number;
  nombre_rol: string;
  descripcion: string;
  creado_en: string;
  estado: boolean;
};

type CategoriaProductoRow = {
  id_categoria: number;
  nombre: string;
  descripcion: string;
  creado_en: string;
  estado: boolean;
};

type UnidadRow = {
  id_unidad: number;
  tipo: string;
  creado_en: string;
  estado: boolean;
};

type EstadoPedidoRow = {
  id_estado: number;
  tipo_estado: string;
  descripcion: string;
  creado_en: string;
};

type DecisionMermaRow = {
  id_decision: number;
  decision: string;
  creado_en: string;
  estado: boolean;
};

type TipoPagoRow = {
  id_tipo_pago: number;
  nombre: string;
  creado_en: string;
};

type MunicipioRow = {
  id_municipio: number;
  nombre: string;
};

type LocalidadRow = {
  id_localidad: number;
  nombre: string;
  fk_municipio: number;
};

type PersonaRow = {
  id_persona: number;
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string | null;
  fecha_nacimiento: string;
  sexo: "M" | "F" | "O";
  domicilio: string;
  fk_localidad: number | null;
  creado_en: string;
  estado: boolean;
};

type UsuarioRow = {
  id_usuario: number;
  fk_persona: number;
  telefono: string;
  /** Columna heredada del esquema original; la autenticación usa Supabase Auth. */
  contrasenia: string;
  correo: string;
  fk_rol: number;
  creado_en: string;
  estado: boolean;
  auth_user_id: string | null;
};

type UsuarioRolesRow = {
  fk_usuario: number;
  fk_rol: number;
  creado_en: string;
  estado: boolean;
};

type FamiliaRow = {
  id_familia: number;
  fk_jefe_familia: number;
  nombre_familia: string;
  detalle_familia: string | null;
  creado_en: string;
  estado: boolean;
};

type FamiliaUsuarioRow = {
  id_familia_usuario: number;
  fk_usuario: number;
  fk_familia: number;
  estado: boolean;
  creado_en: string;
};

type LimiteClienteRow = {
  id_limite: number;
  fk_usuario: number;
  monto: number;
  creado_en: string;
};

type ProductoRow = {
  id_producto: number;
  nombre_producto: string;
  fk_categoria: number;
  es_perecedero: boolean;
  estado: boolean;
  creado_en: string;
};

type PublicacionSemanalRow = {
  id_publicacion: number;
  fk_agricultor: number;
  fecha_publicacion: string;
  semana: number;
  anio: number;
  estado: "borrador" | "publicado" | "cerrado" | "cancelado";
  creado_en: string;
};

type ProductoSemanalRow = {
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

type ConfiguracionRow = {
  clave: string;
  valor: string;
  actualizado_en: string;
};

type PedidoCabeceraRow = {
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

type DetallePedidoRow = {
  id_detalle: number;
  fk_pedido: number;
  fk_producto_semanal: number;
  nombre_producto: string;
  precio_unitario: number;
  cantidad: number;
  importe: number;
  creado_en: string;
};

type PagoRow = {
  id_pago: number;
  fk_pedido: number | null;
  fk_tipo: number;
  monto: number;
  referencia: string | null;
  folio: string;
  creado_en: string;
};

type MermaRow = {
  id_merma: number;
  fk_producto_semanal: number;
  fk_pedido: number | null;
  cantidad: number;
  motivo: string;
  comentarios: string | null;
  fk_decision: number;
  creado_en: string;
  estado: boolean;
};

type CorteRow = {
  id_corte: number;
  fk_vendedor: number | null;
  fecha: string;
  monto_real: number;
  monto_teorico: number;
  diferencia: number;
  estado: "abierto" | "cerrado" | "cuadrado";
  creado_en: string;
};

type LogsRow = {
  id_log: number;
  fk_usuario: number;
  descripcion: string;
  ip: string;
  dispositivo: string;
  creado_en: string;
  estado: boolean;
};

type ConversacionRow = {
  id_conversacion: number;
  nombre: string | null;
  tipo: boolean;
  creado_en: string;
  estado: boolean;
  fk_familia: number | null;
  nombre_override: string | null;
  creado_por: number | null;
};

type IntegrantesRow = {
  id_miembro: number;
  fk_usuario: number;
  fk_conversacion: number;
  creado_en: string;
  estado: boolean;
  rol: string;
};

type MensajeRow = {
  id_mensaje: number;
  fk_emisor: number;
  fk_conversacion: number;
  contenido: string | null;
  leido: boolean;
  creado_en: string;
  estado: boolean;
  editado_en: string | null;
  clave_cliente: string | null;
};

type DocumentoRow = {
  id_documento: number;
  fk_usuario: number;
  nombre_documento: string;
  url_documento: string;
  tipo_documento: "imagen" | "audio" | "video";
  creado_en: string;
  estado: boolean;
};

type MensajesDocumentosRow = {
  id_mensaje_documento: number;
  fk_mensaje: number;
  fk_documento: number;
  creado_en: string;
  estado: boolean;
};

type ProductoImagenRow = {
  id_imagen: number;
  fk_producto: number;
  url: string;
  es_principal: boolean;
  creado_en: string;
};

type RecoleccionRow = {
  id_recoleccion: number;
  fk_agricultor: number;
  fecha_recoleccion: string;
  hora_inicio: string | null;
  hora_fin: string | null;
  estado: "pendiente" | "en_ruta" | "recolectado" | "cancelado";
  comentarios: string | null;
  creado_en: string;
};

type HistorialEstadoRecoleccionRow = {
  id_historial: number;
  fk_recoleccion: number;
  estado_anterior: string | null;
  estado_nuevo: string;
  fk_cambiado_por: number | null;
  creado_en: string;
};

type HistorialEstadoPedidoRow = {
  id_historial: number;
  fk_pedido: number;
  fk_estado_anterior: number | null;
  fk_estado_nuevo: number;
  fk_cambiado_por: number;
  creado_en: string;
};

type ReciboRow = {
  id_recibo: number;
  fk_pago: number;
  fk_pedido: number;
  folio: string;
  monto: number;
  creado_en: string;
};

type LiquidacionRow = {
  id_liquidacion: number;
  fk_agricultor: number;
  periodo_inicio: string;
  periodo_fin: string;
  monto_ventas: number;
  comision: number;
  tasa_comision: number;
  monto_liquidar: number;
  fk_pago_liquidacion: number | null;
  estado: "pendiente" | "pagada" | "parcial";
  creado_en: string;
};

type LiquidacionVentaRow = {
  id_liquidacion_venta: number;
  fk_liquidacion: number;
  fk_pedido: number;
  monto_aportado: number;
};

type Rows = {
  roles: RoleRow;
  categoria_producto: CategoriaProductoRow;
  unidad: UnidadRow;
  estado_pedido: EstadoPedidoRow;
  decision_merma: DecisionMermaRow;
  tipo_pago: TipoPagoRow;
  municipio: MunicipioRow;
  localidad: LocalidadRow;
  persona: PersonaRow;
  usuario: UsuarioRow;
  usuario_roles: UsuarioRolesRow;
  familia: FamiliaRow;
  familia_usuario: FamiliaUsuarioRow;
  limite_cliente: LimiteClienteRow;
  producto: ProductoRow;
  publicacion_semanal: PublicacionSemanalRow;
  producto_semanal: ProductoSemanalRow;
  configuracion: ConfiguracionRow;
  pedido_cabecera: PedidoCabeceraRow;
  detalle_pedido: DetallePedidoRow;
  pago: PagoRow;
  merma: MermaRow;
  corte: CorteRow;
  logs: LogsRow;
  conversacion: ConversacionRow;
  integrantes: IntegrantesRow;
  mensaje: MensajeRow;
  documento: DocumentoRow;
  mensajes_documentos: MensajesDocumentosRow;
  producto_imagen: ProductoImagenRow;
  recoleccion: RecoleccionRow;
  historial_estado_recoleccion: HistorialEstadoRecoleccionRow;
  historial_estado_pedido: HistorialEstadoPedidoRow;
  recibo: ReciboRow;
  liquidacion: LiquidacionRow;
  liquidacion_venta: LiquidacionVentaRow;
};

/** Columnas con DEFAULT, nullable o generadas: omitibles en INSERT. */
type OptionalColumns = {
  roles: "id_rol" | "creado_en" | "estado";
  categoria_producto: "id_categoria" | "creado_en" | "estado";
  unidad: "id_unidad" | "creado_en" | "estado";
  estado_pedido: "id_estado" | "creado_en";
  decision_merma: "id_decision" | "creado_en" | "estado";
  tipo_pago: "id_tipo_pago" | "creado_en";
  municipio: "id_municipio";
  localidad: "id_localidad";
  persona:
    | "id_persona"
    | "apellido_materno"
    | "fk_localidad"
    | "creado_en"
    | "estado";
  usuario: "id_usuario" | "creado_en" | "estado" | "auth_user_id";
  usuario_roles: "creado_en" | "estado";
  familia: "id_familia" | "detalle_familia" | "creado_en" | "estado";
  familia_usuario: "id_familia_usuario" | "estado" | "creado_en";
  limite_cliente: "id_limite" | "creado_en";
  producto: "id_producto" | "es_perecedero" | "estado" | "creado_en";
  publicacion_semanal: "id_publicacion" | "anio" | "estado" | "creado_en";
  producto_semanal: "id_producto_semanal" | "foto" | "estado" | "creado_en";
  configuracion: "actualizado_en";
  pedido_cabecera:
    | "id_pedido"
    | "fk_estado"
    | "fk_vendedor"
    | "fecha_expiracion"
    | "total"
    | "creado_en";
  detalle_pedido: "id_detalle" | "importe" | "creado_en";
  pago: "id_pago" | "fk_pedido" | "referencia" | "creado_en";
  merma: "id_merma" | "fk_pedido" | "comentarios" | "creado_en" | "estado";
  corte:
    | "id_corte"
    | "fk_vendedor"
    | "fecha"
    | "diferencia"
    | "estado"
    | "creado_en";
  logs: "id_log" | "creado_en" | "estado";
  conversacion:
    | "id_conversacion"
    | "nombre"
    | "creado_en"
    | "estado"
    | "fk_familia"
    | "nombre_override"
    | "creado_por";
  integrantes: "id_miembro" | "creado_en" | "estado" | "rol";
  mensaje:
    | "id_mensaje"
    | "contenido"
    | "leido"
    | "creado_en"
    | "estado"
    | "editado_en"
    | "clave_cliente";
  documento: "id_documento" | "creado_en" | "estado";
  mensajes_documentos: "id_mensaje_documento" | "creado_en" | "estado";
  producto_imagen: "id_imagen" | "es_principal" | "creado_en";
  recoleccion:
    | "id_recoleccion"
    | "hora_inicio"
    | "hora_fin"
    | "estado"
    | "comentarios"
    | "creado_en";
  historial_estado_recoleccion:
    | "id_historial"
    | "estado_anterior"
    | "fk_cambiado_por"
    | "creado_en";
  historial_estado_pedido:
    | "id_historial"
    | "fk_estado_anterior"
    | "creado_en";
  recibo: "id_recibo" | "creado_en";
  liquidacion:
    | "id_liquidacion"
    | "tasa_comision"
    | "monto_liquidar"
    | "fk_pago_liquidacion"
    | "estado"
    | "creado_en";
  liquidacion_venta: "id_liquidacion_venta";
};

type TableDefinition<Row, Optional extends keyof Row> = {
  Row: Row;
  Insert: Omit<Row, Optional> & Partial<Pick<Row, Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};

type OrderRpcItem = {
  id_producto_semanal: number;
  cantidad: number;
};

type OrderCreateResult = {
  id_pedido: number;
  estado: string;
  subtotal: number;
  iva: number;
  total: number;
  creado_en: string;
};

type OrderStatusResult = {
  id_pedido: number;
  estado: string;
  fk_vendedor: number | null;
};

type PaymentResult = {
  id_pago: number;
  folio: string;
  pedido: number;
  monto: number;
  referencia: string | null;
  creado_en: string;
  reutilizado: boolean;
};

type SettlementResult = {
  id_liquidacion: number;
  periodo_inicio: string;
  periodo_fin: string;
  monto_ventas: number;
  comision: number;
  monto_liquidar: number;
  pedidos: number;
};

type SettlementPaymentResult = {
  id_pago: number;
  folio: string;
  pedido: number | null;
  monto: number;
  referencia: string | null;
  creado_en: string;
  reutilizado: boolean;
};

type CollectionResult = {
  id_recoleccion: number;
  fk_agricultor: number;
  fecha_recoleccion: string;
  hora_inicio: string | null;
  hora_fin: string | null;
  estado: string;
  comentarios: string | null;
  ya_cancelada?: boolean;
};

type WasteResult = {
  id_merma: number;
  fk_producto_semanal: number;
  fk_pedido: number | null;
  cantidad: number;
  motivo: string;
  fk_decision: number;
  creado_en: string;
};

type WasteSummaryResult = {
  total_general: number;
  producto_mas_afectado: {
    id_producto: number;
    producto: string;
    total_cantidad: number;
  } | null;
  detalle: Array<{
    periodo: string;
    fk_producto: number;
    producto: string;
    decision: string;
    total_cantidad: number;
    total_mermas: number;
  }>;
};

type CashCutResult = {
  id_corte: number;
  fecha: string;
  monto_real: number;
  monto_teorico: number;
  diferencia: number;
  estado: string;
};

export type Database = {
  public: {
    Tables: {
      [K in keyof Rows]: TableDefinition<
        Rows[K],
        Extract<OptionalColumns[K], keyof Rows[K]>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      auth_usuario_id: { Args: Record<string, never>; Returns: number | null };
      auth_persona_id: { Args: Record<string, never>; Returns: number | null };
      auth_tiene_rol: { Args: { p_rol: string }; Returns: boolean };
      auth_es_integrante: {
        Args: { p_conversacion: number };
        Returns: boolean;
      };
      auth_es_jefe_familia: { Args: { p_familia: number }; Returns: boolean };
      auth_es_propietario_publicacion: {
        Args: { p_publicacion: number };
        Returns: boolean;
      };
      auth_es_propietario_prodsem: {
        Args: { p_producto_semanal: number };
        Returns: boolean;
      };
      auth_puede_ver_pedido: { Args: { p_pedido: number }; Returns: boolean };
      auth_puede_editar_pedido: { Args: { p_pedido: number }; Returns: boolean };
      crear_pedido: {
        Args: { p_cliente: number; p_items: OrderRpcItem[] };
        Returns: OrderCreateResult;
      };
      cambiar_estado_pedido: {
        Args: { p_pedido: number; p_estado: string };
        Returns: OrderStatusResult;
      };
      registrar_pago: {
        Args: {
          p_pedido: number;
          p_tipo: number;
          p_monto: number;
          p_referencia: string;
        };
        Returns: PaymentResult;
      };
      calcular_liquidacion: {
        Args: { p_agricultor: number; p_anio: number; p_semana: number };
        Returns: SettlementResult;
      };
      marcar_liquidacion_pagada: {
        Args: { p_liquidacion: number; p_tipo: number; p_referencia: string };
        Returns: SettlementPaymentResult;
      };
      calcular_corte_teorico: {
        Args: { p_vendedor: number; p_fecha: string };
        Returns: number;
      };
      corte_teorico: { Args: { p_fecha: string }; Returns: number };
      registrar_corte: {
        Args: { p_monto_real: number; p_fecha: string };
        Returns: CashCutResult;
      };
      programar_recoleccion: {
        Args: {
          p_agricultor: number;
          p_fecha: string;
          p_hora_inicio: string | null;
          p_hora_fin: string | null;
          p_comentarios: string | null;
        };
        Returns: CollectionResult;
      };
      editar_recoleccion: {
        Args: {
          p_id: number;
          p_agricultor: number;
          p_fecha: string;
          p_hora_inicio: string | null;
          p_hora_fin: string | null;
          p_comentarios: string | null;
        };
        Returns: CollectionResult;
      };
      cambiar_estado_recoleccion: {
        Args: { p_id: number; p_estado: string };
        Returns: CollectionResult;
      };
      cancelar_recoleccion: {
        Args: { p_id: number };
        Returns: CollectionResult;
      };
      registrar_merma: {
        Args: {
          p_producto_semanal: number;
          p_pedido: number;
          p_cantidad: number;
          p_motivo: string;
          p_comentarios: string | null;
          p_decision: number;
        };
        Returns: WasteResult;
      };
      resumen_mermas: {
        Args: {
          p_desde: string | null;
          p_hasta: string | null;
          p_producto: number | null;
          p_agrupar: string;
        };
        Returns: WasteSummaryResult;
      };
      crear_familia: {
        Args: { p_nombre: string; p_detalle: string; p_jefe: number };
        Returns: number;
      };
      actualizar_familia: {
        Args: { p_id: number; p_nombre: string; p_detalle: string };
        Returns: null;
      };
      cambiar_jefe_familia: {
        Args: { p_id: number; p_usuario: number };
        Returns: null;
      };
      agregar_miembro_familia: {
        Args: { p_id: number; p_usuario: number };
        Returns: null;
      };
      remover_miembro_familia: {
        Args: { p_id: number; p_usuario: number };
        Returns: null;
      };
      eliminar_familia: {
        Args: { p_id: number; p_permanente: boolean };
        Returns: null;
      };
      restaurar_familia: { Args: { p_id: number }; Returns: null };
      crear_conversacion_privada: { Args: { p_otro: number }; Returns: number };
      crear_conversacion_grupal: {
        Args: { p_nombre: string; p_usuarios: number[] };
        Returns: number;
      };
      enviar_mensaje: {
        Args: {
          p_conversacion: number;
          p_contenido: string;
          p_clave_cliente: string | null;
        };
        Returns: number;
      };
      editar_mensaje: {
        Args: { p_mensaje: number; p_contenido: string };
        Returns: null;
      };
      marcar_mensajes_leidos: {
        Args: { p_conversacion: number };
        Returns: null;
      };
      renombrar_conversacion: {
        Args: { p_conversacion: number; p_nombre: string };
        Returns: null;
      };
      agregar_integrante_conversacion: {
        Args: { p_conversacion: number; p_usuario: number };
        Returns: null;
      };
      remover_integrante_conversacion: {
        Args: { p_conversacion: number; p_usuario: number };
        Returns: null;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type DatabaseTable = keyof Database["public"]["Tables"];
export type RowOf<T extends DatabaseTable> = Database["public"]["Tables"][T]["Row"];
export type InsertOf<T extends DatabaseTable> = Database["public"]["Tables"][T]["Insert"];
export type UpdateOf<T extends DatabaseTable> = Database["public"]["Tables"][T]["Update"];
