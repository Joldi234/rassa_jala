-- T9: recolecciones con slot único y transiciones auditadas, y mermas con stock bloqueado.
-- Las escrituras pasan por RPC SECURITY DEFINER; RLS no concede escrituras directas.

BEGIN;

CREATE TABLE IF NOT EXISTS public.historial_estado_recoleccion (
    id_historial      BIGSERIAL PRIMARY KEY,
    fk_recoleccion    INT NOT NULL
        REFERENCES public.recoleccion (id_recoleccion) ON DELETE CASCADE,
    estado_anterior   VARCHAR(20),
    estado_nuevo      VARCHAR(20) NOT NULL
        CHECK (estado_nuevo IN ('pendiente', 'en_ruta', 'recolectado', 'cancelado')),
    fk_cambiado_por   INT REFERENCES public.usuario (id_usuario) ON DELETE SET NULL,
    creado_en         TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE public.historial_estado_recoleccion ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS historial_recoleccion_select ON public.historial_estado_recoleccion;
CREATE POLICY historial_recoleccion_select ON public.historial_estado_recoleccion
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.recoleccion r
            WHERE r.id_recoleccion = historial_estado_recoleccion.fk_recoleccion
              AND (
                  r.fk_agricultor = public.auth_usuario_id()
                  OR public.auth_tiene_rol('Admin')
                  OR public.auth_tiene_rol('Vendedor')
              )
        )
    );

GRANT SELECT ON public.historial_estado_recoleccion TO authenticated;

-- El slot queda ocupado mientras exista una fila no cancelada, incluso tras recolectar.
CREATE UNIQUE INDEX IF NOT EXISTS recoleccion_activa_agricultor_fecha_uniq
    ON public.recoleccion (fk_agricultor, fecha_recoleccion)
    WHERE estado <> 'cancelado';

-- Django exige fk_pedido en merma; el esquema importado no lo tenía. Se agrega
-- nullable para no descartar filas históricas sin pedido identificable.
ALTER TABLE public.merma
    ADD COLUMN IF NOT EXISTS fk_pedido INT
        REFERENCES public.pedido_cabecera (id_pedido);

CREATE INDEX IF NOT EXISTS idx_merma_pedido ON public.merma (fk_pedido);

UPDATE public.merma m
SET fk_pedido = (
    SELECT dp.fk_pedido FROM public.detalle_pedido dp
    WHERE dp.fk_producto_semanal = m.fk_producto_semanal
    ORDER BY dp.fk_pedido
    LIMIT 1
)
WHERE m.fk_pedido IS NULL;

-- Los agricultores sólo leen sus recolecciones; agendar y transicionar es Admin/Vendedor.
DROP POLICY IF EXISTS recoleccion_write ON public.recoleccion;

-- El resumen de mermas y el registro son de personal del panel, no del agricultor.
DROP POLICY IF EXISTS merma_write ON public.merma;
DROP POLICY IF EXISTS merma_select ON public.merma;
CREATE POLICY merma_select ON public.merma
    FOR SELECT TO authenticated
    USING (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor'));

CREATE OR REPLACE FUNCTION public.validar_recoleccion(
    p_agricultor INT,
    p_fecha DATE,
    p_hora_inicio TIME,
    p_hora_fin TIME,
    p_permitir_pasada BOOLEAN DEFAULT FALSE
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF p_agricultor IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.usuario u
        WHERE u.id_usuario = p_agricultor
          AND u.estado IS TRUE
          AND (
              EXISTS (
                  SELECT 1 FROM public.usuario_roles ur
                  JOIN public.roles r ON r.id_rol = ur.fk_rol
                  WHERE ur.fk_usuario = u.id_usuario
                    AND ur.estado IS TRUE AND r.estado IS TRUE
                    AND r.nombre_rol = 'Agricultor'
              )
              OR EXISTS (
                  SELECT 1 FROM public.roles r
                  WHERE r.id_rol = u.fk_rol AND r.estado IS TRUE
                    AND r.nombre_rol = 'Agricultor'
              )
          )
    ) THEN
        RAISE EXCEPTION 'Selecciona un agricultor activo.'
            USING ERRCODE = '22023';
    END IF;

    IF p_fecha IS NULL
       OR (p_fecha < (now() AT TIME ZONE 'America/Mexico_City')::date
           AND coalesce(p_permitir_pasada, FALSE) IS FALSE) THEN
        RAISE EXCEPTION 'La fecha de recolección no puede ser pasada.'
            USING ERRCODE = '22023';
    END IF;

    IF (p_hora_inicio IS NULL) <> (p_hora_fin IS NULL)
       OR (p_hora_inicio IS NOT NULL AND p_hora_fin <= p_hora_inicio) THEN
        RAISE EXCEPTION 'Indica ambas horas y que la de fin sea mayor a la de inicio.'
            USING ERRCODE = '22023';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.validar_recoleccion(INT, DATE, TIME, TIME, BOOLEAN) FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.programar_recoleccion(
    p_agricultor INT,
    p_fecha DATE,
    p_hora_inicio TIME,
    p_hora_fin TIME,
    p_comentarios TEXT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_agricultor public.usuario%ROWTYPE;
    v_recoleccion public.recoleccion%ROWTYPE;
BEGIN
    IF NOT (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor')) THEN
        RAISE EXCEPTION 'Solo un vendedor o administrador puede programar recolecciones.'
            USING ERRCODE = '42501';
    END IF;

    PERFORM public.validar_recoleccion(p_agricultor, p_fecha, p_hora_inicio, p_hora_fin, FALSE);

    -- Mismo orden de bloqueo que la edición: agricultor antes que recolección.
    SELECT * INTO v_agricultor FROM public.usuario
    WHERE id_usuario = p_agricultor FOR UPDATE;

    INSERT INTO public.recoleccion
        (fk_agricultor, fecha_recoleccion, hora_inicio, hora_fin, estado, comentarios)
    VALUES
        (p_agricultor, p_fecha, p_hora_inicio, p_hora_fin, 'pendiente', nullif(btrim(coalesce(p_comentarios, '')), ''))
    RETURNING * INTO v_recoleccion;

    INSERT INTO public.historial_estado_recoleccion
        (fk_recoleccion, estado_anterior, estado_nuevo, fk_cambiado_por)
    VALUES
        (v_recoleccion.id_recoleccion, NULL, 'pendiente', public.auth_usuario_id());

    RETURN to_jsonb(v_recoleccion);
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Este agricultor ya tiene una recolección activa para esta fecha.'
            USING ERRCODE = '22023';
END;
$$;

CREATE OR REPLACE FUNCTION public.editar_recoleccion(
    p_id INT,
    p_agricultor INT,
    p_fecha DATE,
    p_hora_inicio TIME,
    p_hora_fin TIME,
    p_comentarios TEXT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_recoleccion public.recoleccion%ROWTYPE;
BEGIN
    IF NOT (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor')) THEN
        RAISE EXCEPTION 'Solo un vendedor o administrador puede editar recolecciones.'
            USING ERRCODE = '42501';
    END IF;

    PERFORM public.validar_recoleccion(p_agricultor, p_fecha, p_hora_inicio, p_hora_fin, TRUE);
    SELECT * INTO v_recoleccion FROM public.recoleccion
    WHERE id_recoleccion = p_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La recolección no existe.' USING ERRCODE = 'P0002';
    END IF;
    IF v_recoleccion.estado <> 'pendiente' THEN
        RAISE EXCEPTION 'No se puede editar una recolección en estado %.', v_recoleccion.estado
            USING ERRCODE = '22023';
    END IF;
    IF p_agricultor <> v_recoleccion.fk_agricultor THEN
        PERFORM 1 FROM public.usuario WHERE id_usuario = p_agricultor FOR UPDATE;
    END IF;

    UPDATE public.recoleccion
    SET fk_agricultor = p_agricultor,
        fecha_recoleccion = p_fecha,
        hora_inicio = p_hora_inicio,
        hora_fin = p_hora_fin,
        comentarios = nullif(btrim(coalesce(p_comentarios, '')), '')
    WHERE id_recoleccion = p_id
    RETURNING * INTO v_recoleccion;

    RETURN to_jsonb(v_recoleccion);
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Este agricultor ya tiene una recolección activa para esta fecha.'
            USING ERRCODE = '22023';
END;
$$;

CREATE OR REPLACE FUNCTION public.cambiar_estado_recoleccion(
    p_id INT,
    p_estado TEXT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_recoleccion public.recoleccion%ROWTYPE;
    v_anterior TEXT;
    v_hoy DATE := (now() AT TIME ZONE 'America/Mexico_City')::date;
BEGIN
    IF NOT (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor')) THEN
        RAISE EXCEPTION 'Solo un vendedor o administrador puede cambiar el estado.'
            USING ERRCODE = '42501';
    END IF;
    IF p_estado NOT IN ('pendiente', 'en_ruta', 'recolectado', 'cancelado') THEN
        RAISE EXCEPTION 'Estado de recolección no válido.' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_recoleccion FROM public.recoleccion
    WHERE id_recoleccion = p_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La recolección no existe.' USING ERRCODE = 'P0002';
    END IF;
    IF v_recoleccion.estado = p_estado THEN
        RAISE EXCEPTION 'La recolección ya está en ese estado.' USING ERRCODE = '22023';
    END IF;
    IF NOT (
        (v_recoleccion.estado = 'pendiente' AND p_estado = 'en_ruta'
         AND v_recoleccion.fecha_recoleccion >= v_hoy)
        OR (v_recoleccion.estado = 'pendiente' AND p_estado = 'recolectado'
            AND v_recoleccion.fecha_recoleccion < v_hoy)
        OR (v_recoleccion.estado = 'en_ruta' AND p_estado IN ('recolectado', 'cancelado'))
        OR (v_recoleccion.estado = 'pendiente' AND p_estado = 'cancelado')
    ) THEN
        RAISE EXCEPTION 'Transición de recolección no permitida.' USING ERRCODE = '22023';
    END IF;

    v_anterior := v_recoleccion.estado;
    UPDATE public.recoleccion SET estado = p_estado
    WHERE id_recoleccion = p_id RETURNING * INTO v_recoleccion;

    INSERT INTO public.historial_estado_recoleccion
        (fk_recoleccion, estado_anterior, estado_nuevo, fk_cambiado_por)
    VALUES (p_id, v_anterior, p_estado, public.auth_usuario_id());

    RETURN to_jsonb(v_recoleccion);
END;
$$;

CREATE OR REPLACE FUNCTION public.cancelar_recoleccion(p_id INT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_recoleccion public.recoleccion%ROWTYPE;
    v_anterior TEXT;
    v_ya_cancelada BOOLEAN;
BEGIN
    IF NOT (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor')) THEN
        RAISE EXCEPTION 'Solo un vendedor o administrador puede cancelar recolecciones.'
            USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_recoleccion FROM public.recoleccion
    WHERE id_recoleccion = p_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La recolección no existe.' USING ERRCODE = 'P0002';
    END IF;

    v_ya_cancelada := v_recoleccion.estado = 'cancelado';
    IF NOT v_ya_cancelada THEN
        IF v_recoleccion.estado = 'recolectado' THEN
            RAISE EXCEPTION 'No se puede cancelar una recolección ya recolectada.'
                USING ERRCODE = '22023';
        END IF;
        v_anterior := v_recoleccion.estado;
        UPDATE public.recoleccion SET estado = 'cancelado'
        WHERE id_recoleccion = p_id RETURNING * INTO v_recoleccion;
        INSERT INTO public.historial_estado_recoleccion
            (fk_recoleccion, estado_anterior, estado_nuevo, fk_cambiado_por)
        VALUES (p_id, v_anterior, 'cancelado', public.auth_usuario_id());
    END IF;

    RETURN to_jsonb(v_recoleccion) || jsonb_build_object('ya_cancelada', v_ya_cancelada);
END;
$$;

CREATE OR REPLACE FUNCTION public.registrar_merma(
    p_producto_semanal INT,
    p_pedido INT,
    p_cantidad INT,
    p_motivo TEXT,
    p_comentarios TEXT,
    p_decision INT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_motivo TEXT := btrim(coalesce(p_motivo, ''));
    v_producto public.producto_semanal%ROWTYPE;
    v_merma public.merma%ROWTYPE;
BEGIN
    IF NOT (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor')) THEN
        RAISE EXCEPTION 'Solo un vendedor o administrador puede registrar mermas.'
            USING ERRCODE = '42501';
    END IF;
    IF p_cantidad IS NULL OR p_cantidad <= 0 THEN
        RAISE EXCEPTION 'La cantidad de merma debe ser mayor que cero.'
            USING ERRCODE = '22023';
    END IF;
    IF v_motivo = '' OR length(v_motivo) > 300 THEN
        RAISE EXCEPTION 'El motivo de la merma es obligatorio y no puede superar 300 caracteres.'
            USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.decision_merma
        WHERE id_decision = p_decision AND estado IS TRUE
    ) THEN
        RAISE EXCEPTION 'Selecciona una decisión de merma activa.'
            USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.detalle_pedido
        WHERE fk_pedido = p_pedido AND fk_producto_semanal = p_producto_semanal
    ) THEN
        RAISE EXCEPTION 'El producto no pertenece al pedido seleccionado.'
            USING ERRCODE = '22023';
    END IF;
    IF NOT public.auth_tiene_rol('Admin') AND NOT EXISTS (
        SELECT 1 FROM public.pedido_cabecera
        WHERE id_pedido = p_pedido AND fk_vendedor = public.auth_usuario_id()
    ) THEN
        RAISE EXCEPTION 'El pedido no pertenece al vendedor autenticado.'
            USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_producto FROM public.producto_semanal
    WHERE id_producto_semanal = p_producto_semanal FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'El producto semanal no existe.' USING ERRCODE = 'P0002';
    END IF;
    IF v_producto.stock < p_cantidad THEN
        RAISE EXCEPTION 'Stock insuficiente. Disponible: %, solicitado: %.',
            v_producto.stock, p_cantidad USING ERRCODE = '22023';
    END IF;

    UPDATE public.producto_semanal
    SET stock = stock - p_cantidad
    WHERE id_producto_semanal = p_producto_semanal;

    INSERT INTO public.merma
        (fk_producto_semanal, fk_pedido, cantidad, motivo, comentarios, fk_decision)
    VALUES
        (p_producto_semanal, p_pedido, p_cantidad, v_motivo,
         nullif(btrim(coalesce(p_comentarios, '')), ''), p_decision)
    RETURNING * INTO v_merma;

    RETURN to_jsonb(v_merma);
END;
$$;

CREATE OR REPLACE FUNCTION public.resumen_mermas(
    p_desde DATE,
    p_hasta DATE,
    p_producto INT,
    p_agrupar TEXT
)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    WITH filtradas AS (
        SELECT m.id_merma, m.cantidad, ps.fk_producto, pr.nombre_producto AS producto,
               dm.decision, m.creado_en,
               CASE WHEN p_agrupar = 'semana'
                    THEN to_char(date_trunc('week', m.creado_en), 'IYYY-IW')
                    ELSE to_char(date_trunc('month', m.creado_en), 'YYYY-MM')
               END AS periodo
        FROM public.merma m
        JOIN public.producto_semanal ps ON ps.id_producto_semanal = m.fk_producto_semanal
        JOIN public.producto pr ON pr.id_producto = ps.fk_producto
        JOIN public.decision_merma dm ON dm.id_decision = m.fk_decision
        WHERE m.estado IS TRUE
          AND public.auth_tiene_rol('Admin')
          AND (p_desde IS NULL OR m.creado_en::date >= p_desde)
          AND (p_hasta IS NULL OR m.creado_en::date <= p_hasta)
          AND (p_producto IS NULL OR ps.fk_producto = p_producto)
    ), totales AS (
        SELECT coalesce(sum(cantidad), 0)::bigint AS total FROM filtradas
    ), por_producto AS (
        SELECT fk_producto, max(producto) AS producto, sum(cantidad) AS cantidad
        FROM filtradas GROUP BY fk_producto ORDER BY cantidad DESC, fk_producto LIMIT 1
    )
    SELECT jsonb_build_object(
        'total_general', (SELECT total FROM totales),
        'producto_mas_afectado', (
            SELECT jsonb_build_object(
                'id_producto', fk_producto,
                'producto', producto,
                'total_cantidad', cantidad
            ) FROM por_producto
        ),
        'detalle', coalesce((
            SELECT jsonb_agg(fila ORDER BY fila->>'periodo' DESC, (fila->>'total_cantidad')::numeric DESC)
            FROM (
                SELECT jsonb_build_object(
                    'periodo', periodo,
                    'fk_producto', fk_producto,
                    'producto', producto,
                    'decision', decision,
                    'total_cantidad', sum(cantidad),
                    'total_mermas', count(*)
                ) AS fila
                FROM filtradas
                GROUP BY periodo, fk_producto, producto, decision
                ORDER BY periodo DESC, sum(cantidad) DESC
                LIMIT 100
            ) agrupado
        ), '[]'::jsonb)
    );
$$;

REVOKE ALL ON FUNCTION public.programar_recoleccion(INT, DATE, TIME, TIME, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.editar_recoleccion(INT, INT, DATE, TIME, TIME, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cambiar_estado_recoleccion(INT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cancelar_recoleccion(INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.registrar_merma(INT, INT, INT, TEXT, TEXT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resumen_mermas(DATE, DATE, INT, TEXT) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.programar_recoleccion(INT, DATE, TIME, TIME, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.editar_recoleccion(INT, INT, DATE, TIME, TIME, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cambiar_estado_recoleccion(INT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancelar_recoleccion(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_merma(INT, INT, INT, TEXT, TEXT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resumen_mermas(DATE, DATE, INT, TEXT) TO authenticated;
GRANT SELECT ON public.recoleccion, public.merma TO authenticated;

COMMIT;
