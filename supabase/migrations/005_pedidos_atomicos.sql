-- ============================================================
-- Migración 005: creación y transición atómicas de pedidos
-- RASSA JALA. No modifica el esquema original: agrega funciones y
-- reduce los permisos de lectura/escritura por propietario.
-- ============================================================

-- Un Vendedor ve sus pedidos asignados y puede reclamar los pendientes
-- sin asignar; Admin conserva acceso total. Cliente solo ve los suyos.
CREATE OR REPLACE FUNCTION public.auth_puede_ver_pedido(p_pedido integer)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.pedido_cabecera pc
        JOIN public.estado_pedido ep ON ep.id_estado = pc.fk_estado
        WHERE pc.id_pedido = p_pedido
          AND (
              pc.fk_cliente = public.auth_usuario_id()
              OR public.auth_tiene_rol('Admin')
              OR (
                  public.auth_tiene_rol('Vendedor')
                  AND (
                      pc.fk_vendedor = public.auth_usuario_id()
                      OR (pc.fk_vendedor IS NULL AND ep.tipo_estado = 'pendiente')
                  )
              )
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
          AND (
              public.auth_tiene_rol('Admin')
              OR (
                  public.auth_tiene_rol('Vendedor')
                  AND pc.fk_vendedor = public.auth_usuario_id()
              )
          )
    );
$$;

-- La lectura de detalle e historial queda detrás del mismo helper.
-- Antes cualquier Vendedor podía consultar el historial de cualquier pedido.
DROP POLICY IF EXISTS pedido_select ON public.pedido_cabecera;
CREATE POLICY pedido_select ON public.pedido_cabecera
    FOR SELECT TO authenticated
    USING (public.auth_puede_ver_pedido(id_pedido));

DROP POLICY IF EXISTS detalle_pedido_select ON public.detalle_pedido;
CREATE POLICY detalle_pedido_select ON public.detalle_pedido
    FOR SELECT TO authenticated
    USING (public.auth_puede_ver_pedido(fk_pedido));

DROP POLICY IF EXISTS historial_estado_select ON public.historial_estado_pedido;
CREATE POLICY historial_estado_select ON public.historial_estado_pedido
    FOR SELECT TO authenticated
    USING (public.auth_puede_ver_pedido(fk_pedido));

-- Toda creación pasa por crear_pedido; el cliente no puede insertar
-- directamente y un Vendedor no puede fabricar pedidos ajenos.
DROP POLICY IF EXISTS pedido_insert ON public.pedido_cabecera;
CREATE POLICY pedido_insert ON public.pedido_cabecera
    FOR INSERT TO authenticated
    WITH CHECK (false);

-- ------------------------------------------------------------
-- Creación atómica: bloquea stock, recalcula precios en servidor,
-- valida crédito familiar y escribe cabecera, detalle e historial.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.crear_pedido(
    p_cliente integer,
    p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_auth integer := public.auth_usuario_id();
    v_ids integer[] := '{}'::integer[];
    v_cantidades integer[] := '{}'::integer[];
    v_item jsonb;
    v_id_texto text;
    v_cantidad_texto text;
    v_duplicados boolean := false;
    v_fila record;
    v_cantidad integer;
    v_detalles jsonb := '[]'::jsonb;
    v_subtotal numeric(12,2) := 0;
    v_iva numeric(12,2);
    v_total numeric(12,2);
    v_importe numeric(12,2);
    v_pendiente_id integer;
    v_limite numeric(12,2);
    v_usuarios integer[];
    v_gasto numeric(12,2) := 0;
    v_pedido_id integer;
    v_creado_en timestamp;
BEGIN
    IF v_auth IS NULL OR v_auth <> p_cliente
       OR NOT public.auth_tiene_rol('Cliente') THEN
        RAISE EXCEPTION 'Solo el cliente autenticado puede crear su pedido.'
            USING ERRCODE = '42501';
    END IF;

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
       OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Agrega al menos un producto al pedido.'
            USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(p_items) > 100 THEN
        RAISE EXCEPTION 'El pedido no puede tener más de 100 productos.'
            USING ERRCODE = '22023';
    END IF;

    FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
    LOOP
        v_id_texto := v_item->>'id_producto_semanal';
        v_cantidad_texto := v_item->>'cantidad';
        IF jsonb_typeof(v_item) <> 'object'
           OR v_id_texto IS NULL OR v_id_texto !~ '^[1-9][0-9]{0,9}$'
           OR v_cantidad_texto IS NULL
           OR v_cantidad_texto !~ '^[1-9][0-9]{0,3}$' THEN
            RAISE EXCEPTION 'Cada producto requiere un id y una cantidad enteros positivos.'
                USING ERRCODE = '22023';
        END IF;
        v_ids := array_append(v_ids, v_id_texto::integer);
        v_cantidades := array_append(v_cantidades, v_cantidad_texto::integer);
    END LOOP;

    SELECT count(*) <> count(DISTINCT u.id) INTO v_duplicados
    FROM unnest(v_ids) AS u(id);
    IF v_duplicados THEN
        RAISE EXCEPTION 'No se permiten productos duplicados en un mismo pedido.'
            USING ERRCODE = '22023';
    END IF;

    SELECT id_estado INTO v_pendiente_id
    FROM public.estado_pedido
    WHERE tipo_estado = 'pendiente';
    IF v_pendiente_id IS NULL THEN
        RAISE EXCEPTION 'El catálogo de estados de pedido no está completo.'
            USING ERRCODE = '23503';
    END IF;

    FOR v_fila IN
        SELECT ps.id_producto_semanal, ps.stock, ps.precio,
               ps.estado AS estado_semanal,
               pub.estado AS estado_publicacion,
               prod.estado AS estado_producto,
               prod.nombre_producto, u.ord
        FROM unnest(v_ids) WITH ORDINALITY AS u(id_producto_semanal, ord)
        JOIN public.producto_semanal ps
          ON ps.id_producto_semanal = u.id_producto_semanal
        JOIN public.publicacion_semanal pub
          ON pub.id_publicacion = ps.fk_publicacion
        JOIN public.producto prod
          ON prod.id_producto = ps.fk_producto
        ORDER BY ps.id_producto_semanal
        FOR UPDATE OF ps
    LOOP
        v_cantidad := v_cantidades[v_fila.ord];
        IF v_fila.estado_semanal <> 'activo'
           OR v_fila.estado_publicacion <> 'publicado'
           OR NOT v_fila.estado_producto THEN
            RAISE EXCEPTION 'El producto % ya no está disponible.',
                v_fila.nombre_producto USING ERRCODE = '22023';
        END IF;
        IF v_fila.stock < v_cantidad THEN
            RAISE EXCEPTION 'No hay existencias suficientes de %.',
                v_fila.nombre_producto USING ERRCODE = '23514';
        END IF;

        v_importe := round(v_fila.precio * v_cantidad, 2);
        v_subtotal := v_subtotal + v_importe;
        v_detalles := v_detalles || jsonb_build_object(
            'id_producto_semanal', v_fila.id_producto_semanal,
            'nombre_producto', v_fila.nombre_producto,
            'precio_unitario', v_fila.precio,
            'cantidad', v_cantidad
        );
    END LOOP;

    IF jsonb_array_length(v_detalles) <> coalesce(array_length(v_ids, 1), 0) THEN
        RAISE EXCEPTION 'Uno de los productos seleccionados no existe.'
            USING ERRCODE = '22023';
    END IF;

    v_iva := round(v_subtotal * 0.21, 2);
    v_total := v_subtotal + v_iva;

    SELECT monto INTO v_limite
    FROM public.limite_cliente
    WHERE fk_usuario = p_cliente
    FOR UPDATE;

    IF FOUND THEN
        SELECT array_agg(fu.fk_usuario) INTO v_usuarios
        FROM public.familia_usuario fu
        WHERE fu.estado
          AND (
              fu.fk_usuario = p_cliente
              OR fu.fk_familia IN (
                  SELECT fm.fk_familia
                  FROM public.familia_usuario fm
                  WHERE fm.fk_usuario = p_cliente AND fm.estado
              )
          );
        v_usuarios := array_append(coalesce(v_usuarios, '{}'::integer[]), p_cliente);

        SELECT coalesce(sum(pc.total), 0) INTO v_gasto
        FROM (
            SELECT ped.total
            FROM public.pedido_cabecera ped
            WHERE ped.fk_cliente = ANY(v_usuarios)
              AND ped.fk_estado = v_pendiente_id
            ORDER BY ped.id_pedido
            FOR UPDATE
        ) AS pc;

        IF v_gasto + v_total > v_limite THEN
            RAISE EXCEPTION
                'El pedido excede el límite de crédito. Límite: %, saldo pendiente: %, total con este pedido: %.',
                v_limite, v_gasto, v_gasto + v_total
                USING ERRCODE = '23514';
        END IF;
    END IF;

    UPDATE public.producto_semanal ps
    SET stock = ps.stock - v_cantidades[array_position(v_ids, ps.id_producto_semanal)]
    WHERE ps.id_producto_semanal = ANY(v_ids);

    INSERT INTO public.pedido_cabecera
        (fk_cliente, fk_estado, subtotal, iva, fk_vendedor, fecha_expiracion)
    VALUES
        (p_cliente, v_pendiente_id, v_subtotal, v_iva, NULL, NULL)
    RETURNING id_pedido, creado_en INTO v_pedido_id, v_creado_en;

    INSERT INTO public.detalle_pedido
        (fk_pedido, fk_producto_semanal, nombre_producto, precio_unitario, cantidad)
    SELECT v_pedido_id,
           (d->>'id_producto_semanal')::integer,
           d->>'nombre_producto',
           (d->>'precio_unitario')::numeric,
           (d->>'cantidad')::integer
    FROM jsonb_array_elements(v_detalles) AS d;

    INSERT INTO public.historial_estado_pedido
        (fk_pedido, fk_estado_anterior, fk_estado_nuevo, fk_cambiado_por)
    VALUES (v_pedido_id, NULL, v_pendiente_id, p_cliente);

    RETURN jsonb_build_object(
        'id_pedido', v_pedido_id,
        'estado', 'pendiente',
        'subtotal', v_subtotal,
        'iva', v_iva,
        'total', v_total,
        'creado_en', v_creado_en
    );
END;
$$;

-- ------------------------------------------------------------
-- Transición atómica: bloquea el pedido, valida dueño, expiración
-- y secuencia, reclama pedidos sin asignar y escribe historial.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cambiar_estado_pedido(
    p_pedido integer,
    p_estado text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_auth integer := public.auth_usuario_id();
    v_es_admin boolean := public.auth_tiene_rol('Admin');
    v_es_vendedor boolean := public.auth_tiene_rol('Vendedor');
    v_estado_actual text;
    v_vendedor integer;
    v_expiracion timestamp;
    v_esperado text;
    v_nuevo_id integer;
    v_nuevo_vendedor integer;
BEGIN
    IF v_auth IS NULL OR NOT (v_es_admin OR v_es_vendedor) THEN
        RAISE EXCEPTION 'Solo vendedores o administradores pueden cambiar el estado.'
            USING ERRCODE = '42501';
    END IF;
    IF p_estado IS NULL OR NOT (p_estado = ANY(ARRAY[
        'confirmado', 'en_preparacion', 'listo_para_retirar',
        'entregado', 'cancelado'
    ])) THEN
        RAISE EXCEPTION 'El estado seleccionado no es válido.'
            USING ERRCODE = '22023';
    END IF;

    SELECT ep.tipo_estado, pc.fk_vendedor, pc.fecha_expiracion
    INTO v_estado_actual, v_vendedor, v_expiracion
    FROM public.pedido_cabecera pc
    JOIN public.estado_pedido ep ON ep.id_estado = pc.fk_estado
    WHERE pc.id_pedido = p_pedido
    FOR UPDATE OF pc;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pedido no encontrado.' USING ERRCODE = 'P0002';
    END IF;
    IF NOT v_es_admin
       AND v_vendedor IS DISTINCT FROM v_auth
       AND NOT (
           v_es_vendedor AND v_vendedor IS NULL
           AND v_estado_actual = 'pendiente'
       )
    THEN
        RAISE EXCEPTION 'No tienes permiso para gestionar este pedido.'
            USING ERRCODE = '42501';
    END IF;
    IF v_estado_actual = 'pendiente' AND v_expiracion IS NOT NULL
       AND v_expiracion <= now() THEN
        RAISE EXCEPTION 'El pedido expiró y ya no está disponible.'
            USING ERRCODE = '23514';
    END IF;
    IF v_estado_actual IN ('entregado', 'cancelado') THEN
        RAISE EXCEPTION 'El pedido ya está en un estado final.'
            USING ERRCODE = '23514';
    END IF;

    IF p_estado = 'cancelado' THEN
        IF v_estado_actual NOT IN (
            'pendiente', 'confirmado', 'en_preparacion', 'listo_para_retirar'
        ) THEN
            RAISE EXCEPTION 'No se puede cancelar un pedido en estado %.',
                v_estado_actual USING ERRCODE = '23514';
        END IF;
    ELSE
        v_esperado := CASE v_estado_actual
            WHEN 'pendiente' THEN 'confirmado'
            WHEN 'confirmado' THEN 'en_preparacion'
            WHEN 'en_preparacion' THEN 'listo_para_retirar'
            WHEN 'listo_para_retirar' THEN 'entregado'
            ELSE NULL
        END;
        IF p_estado IS DISTINCT FROM v_esperado THEN
            RAISE EXCEPTION 'Desde % solo se puede avanzar a %.',
                v_estado_actual, coalesce(v_esperado, 'un estado final')
                USING ERRCODE = '23514';
        END IF;
    END IF;

    SELECT id_estado INTO v_nuevo_id
    FROM public.estado_pedido
    WHERE tipo_estado = p_estado;
    IF v_nuevo_id IS NULL THEN
        RAISE EXCEPTION 'El estado % no está configurado en el sistema.', p_estado
            USING ERRCODE = '23503';
    END IF;

    v_nuevo_vendedor := coalesce(
        v_vendedor,
        CASE WHEN v_es_vendedor THEN v_auth ELSE NULL END
    );

    UPDATE public.pedido_cabecera
    SET fk_estado = v_nuevo_id, fk_vendedor = v_nuevo_vendedor
    WHERE id_pedido = p_pedido;

    INSERT INTO public.historial_estado_pedido
        (fk_pedido, fk_estado_anterior, fk_estado_nuevo, fk_cambiado_por)
    VALUES (p_pedido, (SELECT id_estado FROM public.estado_pedido
                       WHERE tipo_estado = v_estado_actual), v_nuevo_id, v_auth);

    RETURN jsonb_build_object(
        'id_pedido', p_pedido,
        'estado', p_estado,
        'fk_vendedor', v_nuevo_vendedor
    );
END;
$$;

REVOKE ALL ON FUNCTION public.crear_pedido(integer, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cambiar_estado_pedido(integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.crear_pedido(integer, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cambiar_estado_pedido(integer, text) TO authenticated;
