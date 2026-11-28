-- T8: liquidaciones con snapshot inmutable y cortes de caja por vendedor.
-- Toda escritura pasa por RPC SECURITY DEFINER; las políticas bloquean el acceso directo.

BEGIN;

ALTER TABLE public.liquidacion
    ADD COLUMN IF NOT EXISTS tasa_comision NUMERIC(5,4) NOT NULL DEFAULT 0.1000;

CREATE UNIQUE INDEX IF NOT EXISTS liquidacion_periodo_uniq
    ON public.liquidacion (fk_agricultor, periodo_inicio, periodo_fin);

CREATE TABLE IF NOT EXISTS public.liquidacion_venta (
    id_liquidacion_venta BIGSERIAL PRIMARY KEY,
    fk_liquidacion INT NOT NULL
        REFERENCES public.liquidacion (id_liquidacion) ON DELETE CASCADE,
    fk_pedido INT NOT NULL
        REFERENCES public.pedido_cabecera (id_pedido),
    monto_aportado NUMERIC(10,2) NOT NULL CHECK (monto_aportado >= 0),
    CONSTRAINT liquidacion_venta_pedido_uniq UNIQUE (fk_liquidacion, fk_pedido)
);

ALTER TABLE public.liquidacion_venta ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS liquidacion_venta_select ON public.liquidacion_venta;
CREATE POLICY liquidacion_venta_select ON public.liquidacion_venta
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.liquidacion l
            WHERE l.id_liquidacion = liquidacion_venta.fk_liquidacion
              AND (
                  l.fk_agricultor = public.auth_usuario_id()
                  OR public.auth_tiene_rol('Admin')
              )
        )
    );

DROP POLICY IF EXISTS liquidacion_venta_write ON public.liquidacion_venta;
CREATE POLICY liquidacion_venta_write ON public.liquidacion_venta
    FOR ALL TO authenticated USING (false) WITH CHECK (false);

GRANT SELECT ON public.liquidacion_venta TO authenticated;

ALTER TABLE public.corte
    ADD COLUMN IF NOT EXISTS fk_vendedor INT REFERENCES public.usuario (id_usuario),
    ADD COLUMN IF NOT EXISTS fecha DATE;

UPDATE public.corte SET fecha = creado_en::date WHERE fecha IS NULL;
ALTER TABLE public.corte ALTER COLUMN fecha SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS corte_vendedor_fecha_uniq
    ON public.corte (fk_vendedor, fecha) WHERE fk_vendedor IS NOT NULL;

DROP POLICY IF EXISTS corte_vendedor_select ON public.corte;
CREATE POLICY corte_vendedor_select ON public.corte
    FOR SELECT TO authenticated
    USING (fk_vendedor = public.auth_usuario_id());

-- Los pagos de liquidación no tienen pedido; la política por pedido no los ve.
ALTER TABLE public.pago ALTER COLUMN fk_pedido DROP NOT NULL;

DROP POLICY IF EXISTS pago_select_liquidacion ON public.pago;
CREATE POLICY pago_select_liquidacion ON public.pago
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.liquidacion l
            WHERE l.fk_pago_liquidacion = pago.id_pago
              AND (
                  l.fk_agricultor = public.auth_usuario_id()
                  OR public.auth_tiene_rol('Admin')
              )
        )
    );

-- Base del monto teórico: efectivo de los pedidos entregados del vendedor, en día local.
CREATE OR REPLACE FUNCTION public.calcular_corte_teorico(p_vendedor INT, p_fecha DATE)
RETURNS NUMERIC(10,2)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT coalesce(sum(p.monto), 0::numeric(10,2))
    FROM public.pago p
    JOIN public.tipo_pago tp ON tp.id_tipo_pago = p.fk_tipo
    WHERE p.fk_pedido IS NOT NULL
      AND lower(tp.nombre) LIKE 'efectivo'
      AND ((p.creado_en AT TIME ZONE 'UTC') AT TIME ZONE 'America/Mexico_City')::date = p_fecha
      AND EXISTS (
          SELECT 1 FROM public.pedido_cabecera pc
          JOIN public.estado_pedido ep ON ep.id_estado = pc.fk_estado
          WHERE pc.id_pedido = p.fk_pedido
            AND pc.fk_vendedor = p_vendedor
            AND ep.tipo_estado = 'entregado'
      );
$$;

REVOKE ALL ON FUNCTION public.calcular_corte_teorico(INT, DATE) FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.calcular_liquidacion(
    p_agricultor INT,
    p_anio INT,
    p_semana INT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_jan4 DATE;
    v_iso_dow INT;
    v_inicio DATE;
    v_fin DATE;
    v_ventas NUMERIC(10,2) := 0;
    v_comision NUMERIC(10,2);
    v_id INT;
    v_row RECORD;
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Solo un administrador puede calcular liquidaciones.'
            USING ERRCODE = '42501';
    END IF;

    IF p_agricultor IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.usuario WHERE id_usuario = p_agricultor
    ) THEN
        RAISE EXCEPTION 'El agricultor no existe.' USING ERRCODE = '22023';
    END IF;

    IF p_anio IS NULL OR p_semana IS NULL
       OR p_anio NOT BETWEEN 2000 AND 2100
       OR p_semana NOT BETWEEN 1 AND 53 THEN
        RAISE EXCEPTION 'La semana y el año no forman un periodo válido.'
            USING ERRCODE = '22023';
    END IF;

    v_jan4 := make_date(p_anio, 1, 4);
    v_iso_dow := extract(isodow FROM v_jan4)::int;
    v_inicio := v_jan4 + (1 - v_iso_dow + (p_semana - 1) * 7);
    v_fin := v_inicio + 6;

    IF extract(isoyear FROM v_inicio)::int <> p_anio
       OR extract(week FROM v_inicio)::int <> p_semana THEN
        RAISE EXCEPTION 'La semana y el año no forman un periodo válido.'
            USING ERRCODE = '22023';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtext('liquidacion:' || p_agricultor::text || ':' || v_inicio::text)
    );

    IF EXISTS (
        SELECT 1 FROM public.liquidacion
        WHERE fk_agricultor = p_agricultor
          AND periodo_inicio = v_inicio
          AND periodo_fin = v_fin
    ) THEN
        RAISE EXCEPTION 'Ya existe una liquidación para este agricultor y periodo.'
            USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.liquidacion
        (fk_agricultor, periodo_inicio, periodo_fin, monto_ventas, comision,
         tasa_comision, estado)
    VALUES (p_agricultor, v_inicio, v_fin, 0, 0, 0.1000, 'pendiente')
    RETURNING id_liquidacion INTO v_id;

    FOR v_row IN
        SELECT dp.fk_pedido, sum(dp.importe) AS aporte
        FROM public.detalle_pedido dp
        JOIN public.producto_semanal ps
            ON ps.id_producto_semanal = dp.fk_producto_semanal
        JOIN public.publicacion_semanal pub
            ON pub.id_publicacion = ps.fk_publicacion
        JOIN public.pedido_cabecera pc ON pc.id_pedido = dp.fk_pedido
        JOIN public.estado_pedido ep ON ep.id_estado = pc.fk_estado
        WHERE pub.fk_agricultor = p_agricultor
          AND ep.tipo_estado = 'entregado'
          AND ((pc.creado_en AT TIME ZONE 'UTC') AT TIME ZONE 'America/Mexico_City')::date
              BETWEEN v_inicio AND v_fin
          AND NOT EXISTS (
              SELECT 1 FROM public.liquidacion_venta lv
              JOIN public.liquidacion l2 ON l2.id_liquidacion = lv.fk_liquidacion
              WHERE lv.fk_pedido = dp.fk_pedido
                AND l2.fk_agricultor = p_agricultor
          )
        GROUP BY dp.fk_pedido
        ORDER BY dp.fk_pedido
    LOOP
        INSERT INTO public.liquidacion_venta
            (fk_liquidacion, fk_pedido, monto_aportado)
        VALUES (v_id, v_row.fk_pedido, v_row.aporte);
        v_ventas := v_ventas + v_row.aporte;
    END LOOP;

    v_comision := round(v_ventas * 0.1000, 2);
    UPDATE public.liquidacion
    SET monto_ventas = v_ventas, comision = v_comision
    WHERE id_liquidacion = v_id;

    RETURN jsonb_build_object(
        'id_liquidacion', v_id,
        'periodo_inicio', v_inicio,
        'periodo_fin', v_fin,
        'monto_ventas', v_ventas,
        'comision', v_comision,
        'monto_liquidar', v_ventas - v_comision,
        'pedidos', (
            SELECT count(*) FROM public.liquidacion_venta
            WHERE fk_liquidacion = v_id
        )
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.marcar_liquidacion_pagada(
    p_liquidacion INT,
    p_tipo INT,
    p_referencia TEXT
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_liquidacion public.liquidacion%ROWTYPE;
    v_pago public.pago%ROWTYPE;
    v_referencia TEXT;
    v_fecha DATE;
    v_prefijo TEXT;
    v_ultimo TEXT;
    v_numero INT;
    v_folio TEXT;
    v_id INT;
    v_creado TIMESTAMP;
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Solo un administrador puede marcar liquidaciones como pagadas.'
            USING ERRCODE = '42501';
    END IF;

    v_referencia := left(coalesce(btrim(p_referencia), ''), 100);

    IF p_tipo IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.tipo_pago WHERE id_tipo_pago = p_tipo
    ) THEN
        RAISE EXCEPTION 'El método de pago no existe.' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_liquidacion
    FROM public.liquidacion WHERE id_liquidacion = p_liquidacion FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La liquidación no existe.' USING ERRCODE = 'P0002';
    END IF;

    IF v_liquidacion.estado = 'pagada'
       AND v_liquidacion.fk_pago_liquidacion IS NOT NULL THEN
        SELECT * INTO v_pago
        FROM public.pago WHERE id_pago = v_liquidacion.fk_pago_liquidacion;
        IF v_pago.fk_tipo = p_tipo
           AND coalesce(v_pago.referencia, '') = v_referencia THEN
            RETURN jsonb_build_object(
                'id_pago', v_pago.id_pago,
                'folio', v_pago.folio,
                'pedido', NULL,
                'monto', v_pago.monto,
                'referencia', v_pago.referencia,
                'creado_en', v_pago.creado_en,
                'reutilizado', true
            );
        END IF;
        RAISE EXCEPTION
            'La liquidación ya está marcada como pagada con otro método o referencia.'
            USING ERRCODE = '22023';
    END IF;

    IF v_liquidacion.monto_liquidar <= 0 THEN
        RAISE EXCEPTION 'La liquidación no tiene monto por pagar.'
            USING ERRCODE = '22023';
    END IF;

    v_fecha := (now() AT TIME ZONE 'America/Mexico_City')::date;
    v_prefijo := 'REC-' || to_char(v_fecha, 'YYYYMMDD') || '-';
    PERFORM pg_advisory_xact_lock(to_char(v_fecha, 'YYYYMMDD')::bigint);

    SELECT folio INTO v_ultimo
    FROM public.pago
    WHERE folio LIKE v_prefijo || '%'
    ORDER BY id_pago DESC
    LIMIT 1;
    v_numero := coalesce(substring(v_ultimo FROM '([0-9]+)$')::integer, 0) + 1;
    v_folio := v_prefijo || lpad(v_numero::text, 3, '0');

    INSERT INTO public.pago (fk_pedido, fk_tipo, monto, referencia, folio)
    VALUES (NULL, p_tipo, v_liquidacion.monto_liquidar, nullif(v_referencia, ''), v_folio)
    RETURNING id_pago, creado_en INTO v_id, v_creado;

    UPDATE public.liquidacion
    SET estado = 'pagada', fk_pago_liquidacion = v_id
    WHERE id_liquidacion = p_liquidacion;

    RETURN jsonb_build_object(
        'id_pago', v_id,
        'folio', v_folio,
        'pedido', NULL,
        'monto', v_liquidacion.monto_liquidar,
        'referencia', nullif(v_referencia, ''),
        'creado_en', v_creado,
        'reutilizado', false
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.registrar_corte(
    p_monto_real NUMERIC,
    p_fecha DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_auth INT := public.auth_usuario_id();
    v_fecha DATE;
    v_teorico NUMERIC(10,2);
    v_diferencia NUMERIC(10,2);
    v_id INT;
BEGIN
    IF NOT (public.auth_tiene_rol('Admin') OR public.auth_tiene_rol('Vendedor')) THEN
        RAISE EXCEPTION 'Solo un vendedor o administrador puede registrar un corte.'
            USING ERRCODE = '42501';
    END IF;

    IF p_monto_real IS NULL OR p_monto_real < 0 OR p_monto_real > 99999999.99 THEN
        RAISE EXCEPTION 'El monto contado no es válido.' USING ERRCODE = '22023';
    END IF;

    v_fecha := coalesce(
        p_fecha, (now() AT TIME ZONE 'America/Mexico_City')::date
    );

    PERFORM pg_advisory_xact_lock(
        hashtext('corte:' || v_auth::text || ':' || v_fecha::text)
    );

    IF EXISTS (
        SELECT 1 FROM public.corte
        WHERE fk_vendedor = v_auth AND fecha = v_fecha
    ) THEN
        RAISE EXCEPTION 'Ya existe un corte de caja para esta fecha.'
            USING ERRCODE = '23505';
    END IF;

    v_teorico := public.calcular_corte_teorico(v_auth, v_fecha);

    INSERT INTO public.corte
        (fk_vendedor, fecha, monto_real, monto_teorico, estado)
    VALUES (v_auth, v_fecha, p_monto_real, v_teorico, 'cerrado')
    RETURNING id_corte, diferencia INTO v_id, v_diferencia;

    RETURN jsonb_build_object(
        'id_corte', v_id,
        'fecha', v_fecha,
        'monto_real', p_monto_real,
        'monto_teorico', v_teorico,
        'diferencia', v_diferencia,
        'estado', 'cerrado'
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.corte_teorico(p_fecha DATE)
RETURNS NUMERIC(10,2)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT public.calcular_corte_teorico(
        public.auth_usuario_id(),
        coalesce(p_fecha, (now() AT TIME ZONE 'America/Mexico_City')::date)
    );
$$;

REVOKE ALL ON FUNCTION public.calcular_liquidacion(INT, INT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.marcar_liquidacion_pagada(INT, INT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.registrar_corte(NUMERIC, DATE) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.corte_teorico(DATE) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.calcular_liquidacion(INT, INT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.marcar_liquidacion_pagada(INT, INT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_corte(NUMERIC, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.corte_teorico(DATE) TO authenticated;

COMMIT;
