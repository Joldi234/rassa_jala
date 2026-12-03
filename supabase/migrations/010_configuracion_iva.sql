-- ------------------------------------------------------------
-- Configuración general de la cooperativa.
-- Almacena parámetros editables por el administrador.
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.configuracion (
    clave          TEXT PRIMARY KEY,
    valor          TEXT NOT NULL,
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.configuracion ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.configuracion TO authenticated;
GRANT ALL ON public.configuracion TO service_role;

CREATE POLICY configuracion_admin_select ON public.configuracion
    FOR SELECT TO authenticated
    USING (public.auth_tiene_rol('Admin'));

CREATE POLICY configuracion_admin_write ON public.configuracion
    FOR ALL TO authenticated
    USING (public.auth_tiene_rol('Admin'))
    WITH CHECK (public.auth_tiene_rol('Admin'));

INSERT INTO public.configuracion (clave, valor)
VALUES ('iva_rate', '0.21')
ON CONFLICT (clave) DO NOTHING;

-- ------------------------------------------------------------
-- Crear pedido: ahora lee la tasa de IVA configurada en lugar de
-- tenerla fija en 0.21. El resto de la lógica no cambia.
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
    v_iva_rate numeric(6,4) := 0.21;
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

    SELECT coalesce(
               (SELECT valor::numeric FROM public.configuracion WHERE clave = 'iva_rate'),
               0.21
           )
    INTO v_iva_rate;

    v_iva := round(v_subtotal * v_iva_rate, 2);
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
