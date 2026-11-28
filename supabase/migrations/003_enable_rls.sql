-- ============================================================
-- Migración 003: acceso seguro por defecto (RLS)
-- RASSA JALA — ADR-002
-- ============================================================
-- Todas las tablas quedan con RLS habilitado y sin política implícita.
-- Las operaciones privilegiadas se ejecutan desde el servidor con service_role,
-- que omite RLS. Las funciones auxiliares son SECURITY DEFINER para consultar
-- usuario/usuario_roles desde una política sin recursionar sobre sus propias
-- políticas.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Funciones auxiliares de identidad y pertenencia
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.auth_usuario_id()
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT u.id_usuario
    FROM public.usuario u
    WHERE u.auth_user_id = auth.uid()
    LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.auth_persona_id()
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT u.fk_persona
    FROM public.usuario u
    WHERE u.auth_user_id = auth.uid()
    LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.auth_tiene_rol(p_rol text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.usuario_roles ur
        JOIN public.roles r ON r.id_rol = ur.fk_rol
        WHERE ur.fk_usuario = public.auth_usuario_id()
          AND ur.estado IS TRUE
          AND r.estado IS TRUE
          AND r.nombre_rol = p_rol
    );
$$;

CREATE OR REPLACE FUNCTION public.auth_es_integrante(p_conversacion integer)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.integrantes i
        WHERE i.fk_conversacion = p_conversacion
          AND i.fk_usuario = public.auth_usuario_id()
          AND i.estado IS TRUE
    );
$$;

CREATE OR REPLACE FUNCTION public.auth_es_jefe_familia(p_familia integer)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.familia f
        WHERE f.id_familia = p_familia
          AND f.fk_jefe_familia = public.auth_usuario_id()
          AND f.estado IS TRUE
    );
$$;

CREATE OR REPLACE FUNCTION public.auth_es_propietario_publicacion(p_publicacion integer)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.publicacion_semanal p
        WHERE p.id_publicacion = p_publicacion
          AND p.fk_agricultor = public.auth_usuario_id()
    );
$$;

CREATE OR REPLACE FUNCTION public.auth_es_propietario_prodsem(p_producto_semanal integer)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.producto_semanal ps
        JOIN public.publicacion_semanal p ON p.id_publicacion = ps.fk_publicacion
        WHERE ps.id_producto_semanal = p_producto_semanal
          AND p.fk_agricultor = public.auth_usuario_id()
    );
$$;

CREATE OR REPLACE FUNCTION public.auth_puede_ver_pedido(p_pedido integer)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.pedido_cabecera pc
        WHERE pc.id_pedido = p_pedido
          AND (
              pc.fk_cliente = public.auth_usuario_id()
              OR pc.fk_vendedor = public.auth_usuario_id()
              OR public.auth_tiene_rol('Admin')
              OR public.auth_tiene_rol('Vendedor')
          )
    );
$$;

CREATE OR REPLACE FUNCTION public.auth_puede_editar_pedido(p_pedido integer)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.pedido_cabecera pc
        WHERE pc.id_pedido = p_pedido
          AND (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor'))
    );
$$;

DO $$
DECLARE
    fn text;
BEGIN
    FOREACH fn IN ARRAY ARRAY[
        'auth_usuario_id()',
        'auth_persona_id()',
        'auth_tiene_rol(text)',
        'auth_es_integrante(integer)',
        'auth_es_jefe_familia(integer)',
        'auth_es_propietario_publicacion(integer)',
        'auth_es_propietario_prodsem(integer)',
        'auth_puede_ver_pedido(integer)',
        'auth_puede_editar_pedido(integer)'
    ]::text[]
    LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC', fn);
        EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', fn);
    END LOOP;
END $$;

-- ------------------------------------------------------------
-- 2. Habilitar RLS en todas las tablas (sin FORCE: service_role debe omitirlo)
-- ------------------------------------------------------------

DO $$
DECLARE
    tbl text;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'roles', 'categoria_producto', 'unidad', 'estado_pedido',
        'decision_merma', 'tipo_pago', 'municipio', 'localidad',
        'persona', 'usuario', 'usuario_roles', 'familia', 'familia_usuario',
        'limite_cliente', 'producto', 'publicacion_semanal', 'producto_semanal',
        'pedido_cabecera', 'detalle_pedido', 'pago', 'merma', 'corte', 'logs',
        'conversacion', 'integrantes', 'mensaje', 'documento',
        'mensajes_documentos', 'producto_imagen', 'recoleccion',
        'historial_estado_pedido', 'recibo', 'liquidacion'
    ]::text[]
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    END LOOP;
END $$;

-- ------------------------------------------------------------
-- 3. Catálogos de referencia: solo lectura para usuarios autenticados
-- ------------------------------------------------------------

CREATE POLICY catalog_read ON public.roles
    FOR SELECT TO authenticated USING (true);
CREATE POLICY catalog_read ON public.categoria_producto
    FOR SELECT TO authenticated USING (true);
CREATE POLICY catalog_read ON public.unidad
    FOR SELECT TO authenticated USING (true);
CREATE POLICY catalog_read ON public.estado_pedido
    FOR SELECT TO authenticated USING (true);
CREATE POLICY catalog_read ON public.decision_merma
    FOR SELECT TO authenticated USING (true);
CREATE POLICY catalog_read ON public.tipo_pago
    FOR SELECT TO authenticated USING (true);
CREATE POLICY catalog_read ON public.municipio
    FOR SELECT TO authenticated USING (true);
CREATE POLICY catalog_read ON public.localidad
    FOR SELECT TO authenticated USING (true);

-- ------------------------------------------------------------
-- 4. Identidad, perfiles y roles
-- ------------------------------------------------------------

CREATE POLICY persona_select ON public.persona
    FOR SELECT TO authenticated
    USING (id_persona = public.auth_persona_id() OR public.auth_tiene_rol('Admin'));
CREATE POLICY persona_update ON public.persona
    FOR UPDATE TO authenticated
    USING (id_persona = public.auth_persona_id() OR public.auth_tiene_rol('Admin'))
    WITH CHECK (id_persona = public.auth_persona_id() OR public.auth_tiene_rol('Admin'));

CREATE POLICY usuario_select ON public.usuario
    FOR SELECT TO authenticated
    USING (auth_user_id = auth.uid() OR public.auth_tiene_rol('Admin'));
CREATE POLICY usuario_update ON public.usuario
    FOR UPDATE TO authenticated
    USING (auth_user_id = auth.uid() OR public.auth_tiene_rol('Admin'))
    WITH CHECK (auth_user_id = auth.uid() OR public.auth_tiene_rol('Admin'));

-- El cliente no puede cambiar su propio rol, identidad de Auth ni estado.
REVOKE UPDATE ON TABLE public.usuario FROM authenticated;
GRANT UPDATE (telefono, correo) ON TABLE public.usuario TO authenticated;

CREATE POLICY usuario_roles_select ON public.usuario_roles
    FOR SELECT TO authenticated
    USING (fk_usuario = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'));
CREATE POLICY usuario_roles_admin_write ON public.usuario_roles
    FOR ALL TO authenticated
    USING (public.auth_tiene_rol('Admin'))
    WITH CHECK (public.auth_tiene_rol('Admin'));

-- ------------------------------------------------------------
-- 5. Familias y crédito
-- ------------------------------------------------------------

CREATE POLICY familia_select ON public.familia
    FOR SELECT TO authenticated
    USING (
        public.auth_es_jefe_familia(id_familia)
        OR public.auth_tiene_rol('Admin')
        OR EXISTS (
            SELECT 1 FROM public.familia_usuario fu
            WHERE fu.fk_familia = familia.id_familia
              AND fu.fk_usuario = public.auth_usuario_id()
              AND fu.estado IS TRUE
        )
    );
CREATE POLICY familia_write ON public.familia
    FOR ALL TO authenticated
    USING (public.auth_es_jefe_familia(id_familia) OR public.auth_tiene_rol('Admin'))
    WITH CHECK (public.auth_es_jefe_familia(id_familia) OR public.auth_tiene_rol('Admin'));

CREATE POLICY familia_usuario_select ON public.familia_usuario
    FOR SELECT TO authenticated
    USING (fk_usuario = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'));
CREATE POLICY familia_usuario_write ON public.familia_usuario
    FOR ALL TO authenticated
    USING (public.auth_es_jefe_familia(fk_familia) OR public.auth_tiene_rol('Admin'))
    WITH CHECK (public.auth_es_jefe_familia(fk_familia) OR public.auth_tiene_rol('Admin'));

CREATE POLICY limite_cliente_select ON public.limite_cliente
    FOR SELECT TO authenticated
    USING (fk_usuario = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'));
CREATE POLICY limite_cliente_admin_write ON public.limite_cliente
    FOR ALL TO authenticated
    USING (public.auth_tiene_rol('Admin'))
    WITH CHECK (public.auth_tiene_rol('Admin'));

-- ------------------------------------------------------------
-- 6. Catálogo y publicación semanal
-- ------------------------------------------------------------

CREATE POLICY producto_select ON public.producto
    FOR SELECT TO authenticated USING (true);
CREATE POLICY producto_write ON public.producto
    FOR ALL TO authenticated
    USING (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor'))
    WITH CHECK (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor'));

CREATE POLICY producto_imagen_select ON public.producto_imagen
    FOR SELECT TO authenticated USING (true);
CREATE POLICY producto_imagen_write ON public.producto_imagen
    FOR ALL TO authenticated
    USING (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor'))
    WITH CHECK (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor'));

CREATE POLICY publicacion_select ON public.publicacion_semanal
    FOR SELECT TO authenticated USING (true);
CREATE POLICY publicacion_owner_write ON public.publicacion_semanal
    FOR ALL TO authenticated
    USING (
        fk_agricultor = public.auth_usuario_id()
        OR public.auth_tiene_rol('Admin')
    )
    WITH CHECK (
        fk_agricultor = public.auth_usuario_id()
        OR public.auth_tiene_rol('Admin')
    );

CREATE POLICY producto_semanal_select ON public.producto_semanal
    FOR SELECT TO authenticated USING (true);
CREATE POLICY producto_semanal_owner_write ON public.producto_semanal
    FOR ALL TO authenticated
    USING (
        public.auth_es_propietario_publicacion(fk_publicacion)
        OR public.auth_tiene_rol('Admin')
    )
    WITH CHECK (
        public.auth_es_propietario_publicacion(fk_publicacion)
        OR public.auth_tiene_rol('Admin')
    );

-- ------------------------------------------------------------
-- 7. Pedidos, pagos e historial
-- ------------------------------------------------------------

CREATE POLICY pedido_select ON public.pedido_cabecera
    FOR SELECT TO authenticated
    USING (public.auth_puede_ver_pedido(id_pedido));
-- La creación de pedidos calcula dinero en servidor con service_role.
CREATE POLICY pedido_insert ON public.pedido_cabecera
    FOR INSERT TO authenticated
    WITH CHECK (
        public.auth_tiene_rol('Admin')
        OR public.auth_tiene_rol('Vendedor')
    );
CREATE POLICY pedido_update ON public.pedido_cabecera
    FOR UPDATE TO authenticated
    USING (public.auth_puede_editar_pedido(id_pedido))
    WITH CHECK (public.auth_puede_editar_pedido(id_pedido));

CREATE POLICY detalle_pedido_select ON public.detalle_pedido
    FOR SELECT TO authenticated
    USING (public.auth_puede_ver_pedido(fk_pedido));
CREATE POLICY detalle_pedido_write ON public.detalle_pedido
    FOR ALL TO authenticated
    USING (public.auth_puede_editar_pedido(fk_pedido))
    WITH CHECK (public.auth_puede_editar_pedido(fk_pedido));

CREATE POLICY pago_select ON public.pago
    FOR SELECT TO authenticated
    USING (public.auth_puede_ver_pedido(fk_pedido));
CREATE POLICY pago_write ON public.pago
    FOR ALL TO authenticated
    USING (public.auth_puede_editar_pedido(fk_pedido))
    WITH CHECK (public.auth_puede_editar_pedido(fk_pedido));

CREATE POLICY recibo_select ON public.recibo
    FOR SELECT TO authenticated
    USING (public.auth_puede_ver_pedido(fk_pedido));
CREATE POLICY recibo_write ON public.recibo
    FOR ALL TO authenticated
    USING (public.auth_puede_editar_pedido(fk_pedido))
    WITH CHECK (public.auth_puede_editar_pedido(fk_pedido));

CREATE POLICY historial_estado_select ON public.historial_estado_pedido
    FOR SELECT TO authenticated
    USING (public.auth_puede_ver_pedido(fk_pedido));
CREATE POLICY historial_estado_insert ON public.historial_estado_pedido
    FOR INSERT TO authenticated
    WITH CHECK (public.auth_puede_editar_pedido(fk_pedido));

-- ------------------------------------------------------------
-- 8. Mermas, recolección, liquidaciones y corte
-- ------------------------------------------------------------

CREATE POLICY merma_select ON public.merma
    FOR SELECT TO authenticated
    USING (
        public.auth_es_propietario_prodsem(fk_producto_semanal)
        OR public.auth_tiene_rol('Admin')
        OR public.auth_tiene_rol('Vendedor')
    );
CREATE POLICY merma_write ON public.merma
    FOR ALL TO authenticated
    USING (
        public.auth_es_propietario_prodsem(fk_producto_semanal)
        OR public.auth_tiene_rol('Admin')
        OR public.auth_tiene_rol('Vendedor')
    )
    WITH CHECK (
        public.auth_es_propietario_prodsem(fk_producto_semanal)
        OR public.auth_tiene_rol('Admin')
        OR public.auth_tiene_rol('Vendedor')
    );

CREATE POLICY recoleccion_select ON public.recoleccion
    FOR SELECT TO authenticated
    USING (
        fk_agricultor = public.auth_usuario_id()
        OR public.auth_tiene_rol('Admin')
        OR public.auth_tiene_rol('Vendedor')
    );
CREATE POLICY recoleccion_write ON public.recoleccion
    FOR ALL TO authenticated
    USING (
        fk_agricultor = public.auth_usuario_id()
        OR public.auth_tiene_rol('Admin')
        OR public.auth_tiene_rol('Vendedor')
    )
    WITH CHECK (
        fk_agricultor = public.auth_usuario_id()
        OR public.auth_tiene_rol('Admin')
        OR public.auth_tiene_rol('Vendedor')
    );

CREATE POLICY liquidacion_select ON public.liquidacion
    FOR SELECT TO authenticated
    USING (fk_agricultor = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'));
CREATE POLICY liquidacion_admin_write ON public.liquidacion
    FOR ALL TO authenticated
    USING (public.auth_tiene_rol('Admin'))
    WITH CHECK (public.auth_tiene_rol('Admin'));

CREATE POLICY corte_admin_only ON public.corte
    FOR ALL TO authenticated
    USING (public.auth_tiene_rol('Admin'))
    WITH CHECK (public.auth_tiene_rol('Admin'));

CREATE POLICY logs_admin_select ON public.logs
    FOR SELECT TO authenticated
    USING (public.auth_tiene_rol('Admin'));

-- ------------------------------------------------------------
-- 9. Chat y documentos
-- ------------------------------------------------------------

CREATE POLICY conversacion_select ON public.conversacion
    FOR SELECT TO authenticated
    USING (public.auth_es_integrante(id_conversacion) OR public.auth_tiene_rol('Admin'));
CREATE POLICY conversacion_insert ON public.conversacion
    FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY conversacion_update ON public.conversacion
    FOR UPDATE TO authenticated
    USING (public.auth_es_integrante(id_conversacion) OR public.auth_tiene_rol('Admin'))
    WITH CHECK (public.auth_es_integrante(id_conversacion) OR public.auth_tiene_rol('Admin'));

CREATE POLICY integrantes_select ON public.integrantes
    FOR SELECT TO authenticated
    USING (
        fk_usuario = public.auth_usuario_id()
        OR public.auth_es_integrante(fk_conversacion)
        OR public.auth_tiene_rol('Admin')
    );
CREATE POLICY integrantes_insert ON public.integrantes
    FOR INSERT TO authenticated
    WITH CHECK (
        public.auth_es_integrante(fk_conversacion)
        OR public.auth_tiene_rol('Admin')
    );
CREATE POLICY integrantes_delete ON public.integrantes
    FOR DELETE TO authenticated
    USING (
        fk_usuario = public.auth_usuario_id()
        OR public.auth_tiene_rol('Admin')
    );

CREATE POLICY mensaje_select ON public.mensaje
    FOR SELECT TO authenticated
    USING (public.auth_es_integrante(fk_conversacion) OR public.auth_tiene_rol('Admin'));
CREATE POLICY mensaje_insert ON public.mensaje
    FOR INSERT TO authenticated
    WITH CHECK (
        fk_emisor = public.auth_usuario_id()
        AND public.auth_es_integrante(fk_conversacion)
    );
CREATE POLICY mensaje_update ON public.mensaje
    FOR UPDATE TO authenticated
    USING (fk_emisor = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'))
    WITH CHECK (fk_emisor = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'));

CREATE POLICY documento_select ON public.documento
    FOR SELECT TO authenticated
    USING (fk_usuario = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'));
CREATE POLICY documento_write ON public.documento
    FOR ALL TO authenticated
    USING (fk_usuario = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'))
    WITH CHECK (fk_usuario = public.auth_usuario_id() OR public.auth_tiene_rol('Admin'));

CREATE POLICY mensajes_documentos_select ON public.mensajes_documentos
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.mensaje m
            WHERE m.id_mensaje = mensajes_documentos.fk_mensaje
              AND public.auth_es_integrante(m.fk_conversacion)
        )
        OR public.auth_tiene_rol('Admin')
    );
CREATE POLICY mensajes_documentos_insert ON public.mensajes_documentos
    FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.documento d
            WHERE d.id_documento = mensajes_documentos.fk_documento
              AND d.fk_usuario = public.auth_usuario_id()
        )
    );

COMMIT;
