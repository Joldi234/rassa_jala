-- ============================================================
-- Migración 006: pagos atómicos, folio secuencial y recibos
-- RASSA JALA. No modifica el esquema original: agrega una columna
-- y funciones, y cierra la escritura directa de pago y recibo.
-- ============================================================

-- El proyecto terminado genera el folio en el modelo Pago; aquí se
-- persiste en la tabla para que el recibo y el pago compartan folio.
ALTER TABLE public.pago ADD COLUMN IF NOT EXISTS folio varchar(50);

UPDATE public.pago
SET folio = 'PAG-' || lpad(id_pago::text, 6, '0')
WHERE folio IS NULL;

ALTER TABLE public.pago ALTER COLUMN folio SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS pago_folio_uniq ON public.pago (folio);
-- Un solo pago por pedido: reintentar el registro devuelve el pago
-- existente en lugar de cobrar dos veces.
CREATE UNIQUE INDEX IF NOT EXISTS pago_pedido_uniq ON public.pago (fk_pedido);

-- La escritura pasa siempre por registrar_pago. Las lecturas conservan
-- las políticas por propietario definidas en 003 y 005.
DROP POLICY IF EXISTS pago_write ON public.pago;
CREATE POLICY pago_write ON public.pago
    FOR ALL TO authenticated
    USING (false)
    WITH CHECK (false);

DROP POLICY IF EXISTS recibo_write ON public.recibo;
CREATE POLICY recibo_write ON public.recibo
    FOR ALL TO authenticated
    USING (false)
    WITH CHECK (false);

-- ------------------------------------------------------------
-- Registro atómico: bloquea el pedido, valida vendedor, estado,
-- monto y tipo, genera el folio bajo bloqueo asesor, escribe el
-- pago, avanza a entregado y registra el historial.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.registrar_pago(
    p_pedido integer,
    p_tipo integer,
    p_monto numeric,
    p_referencia text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_auth integer := public.auth_usuario_id();
    v_es_admin boolean := public.auth_tiene_rol('Admin');
    v_es_vendedor boolean := public.auth_tiene_rol('Vendedor');
    v_cliente integer;
    v_vendedor integer;
    v_total numeric(10,2);
    v_estado_id integer;
    v_estado_actual text;
    v_entregado_id integer;
    v_tipo_nombre text;
    v_referencia text := left(coalesce(p_referencia, ''), 100);
    v_existente jsonb;
    v_fecha date;
    v_prefijo text;
    v_ultimo text;
    v_folio text;
    v_numero integer;
    v_pago_id integer;
    v_creado_en timestamp;
BEGIN
    IF v_auth IS NULL OR NOT (v_es_admin OR v_es_vendedor) THEN
        RAISE EXCEPTION 'Solo vendedores o administradores pueden registrar pagos.'
            USING ERRCODE = '42501';
    END IF;
    IF p_pedido IS NULL OR p_pedido <= 0 THEN
        RAISE EXCEPTION 'El pedido no es válido.' USING ERRCODE = '22023';
    END IF;
    IF p_tipo IS NULL OR p_tipo <= 0 THEN
        RAISE EXCEPTION 'Selecciona un método de pago.' USING ERRCODE = '22023';
    END IF;
    IF p_monto IS NULL OR p_monto <= 0 THEN
        RAISE EXCEPTION 'El monto debe ser mayor a cero.' USING ERRCODE = '22023';
    END IF;

    SELECT pc.fk_cliente, pc.fk_vendedor, pc.total, pc.fk_estado, ep.tipo_estado
    INTO v_cliente, v_vendedor, v_total, v_estado_id, v_estado_actual
    FROM public.pedido_cabecera pc
    JOIN public.estado_pedido ep ON ep.id_estado = pc.fk_estado
    WHERE pc.id_pedido = p_pedido
    FOR UPDATE OF pc;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'El pedido no existe.' USING ERRCODE = 'P0002';
    END IF;

    IF v_es_vendedor AND NOT v_es_admin AND v_vendedor IS DISTINCT FROM v_auth THEN
        RAISE EXCEPTION 'No tienes permiso para registrar el pago de un pedido asignado a otro vendedor.'
            USING ERRCODE = '42501';
    END IF;

    IF v_estado_actual <> 'listo_para_retirar' THEN
        RAISE EXCEPTION 'Solo se puede registrar el pago cuando el pedido está listo para retirar (estado actual: %).',
            v_estado_actual USING ERRCODE = '22023';
    END IF;

    IF abs(p_monto - v_total) > 0.001 THEN
        RAISE EXCEPTION 'El monto del pago ($%) no coincide con el total del pedido ($%).',
            p_monto, v_total USING ERRCODE = '22023';
    END IF;

    SELECT nombre INTO v_tipo_nombre
    FROM public.tipo_pago
    WHERE id_tipo_pago = p_tipo;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'El tipo de pago no existe.' USING ERRCODE = '22023';
    END IF;

    -- Idempotencia bajo bloqueo de fila: un reintento devuelve el pago previo.
    SELECT jsonb_build_object(
        'id_pago', id_pago,
        'folio', folio,
        'pedido', fk_pedido,
        'monto', monto,
        'referencia', referencia,
        'creado_en', creado_en,
        'reutilizado', true
    )
    INTO v_existente
    FROM public.pago
    WHERE fk_pedido = p_pedido;
    IF v_existente IS NOT NULL THEN
        RETURN v_existente;
    END IF;

    SELECT id_estado INTO v_entregado_id
    FROM public.estado_pedido
    WHERE tipo_estado = 'entregado';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'El estado ''entregado'' no está configurado.'
            USING ERRCODE = 'P0002';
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
    VALUES (p_pedido, p_tipo, p_monto, nullif(v_referencia, ''), v_folio)
    RETURNING id_pago, creado_en INTO v_pago_id, v_creado_en;

    UPDATE public.pedido_cabecera
    SET fk_estado = v_entregado_id
    WHERE id_pedido = p_pedido;

    INSERT INTO public.historial_estado_pedido
        (fk_pedido, fk_estado_anterior, fk_estado_nuevo, fk_cambiado_por)
    VALUES (p_pedido, v_estado_id, v_entregado_id, v_auth);

    RETURN jsonb_build_object(
        'id_pago', v_pago_id,
        'folio', v_folio,
        'pedido', p_pedido,
        'monto', p_monto,
        'referencia', v_referencia,
        'creado_en', v_creado_en,
        'reutilizado', false
    );
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_pago(integer, integer, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_pago(integer, integer, numeric, text) TO authenticated;
