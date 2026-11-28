-- T10: familias con chat sincronizado, conversaciones con permisos de integrante
-- y mensajes idempotentes para la cola offline. Todas las escrituras pasan por RPC.

BEGIN;

-- El chat de familia se vincula de uno a uno; el nombre puede sobreescribirse
-- sin alterar el nombre del grupo original.
ALTER TABLE public.conversacion
    ADD COLUMN IF NOT EXISTS fk_familia INT UNIQUE
        REFERENCES public.familia (id_familia),
    ADD COLUMN IF NOT EXISTS nombre_override VARCHAR(100),
    ADD COLUMN IF NOT EXISTS creado_por INT
        REFERENCES public.usuario (id_usuario);

ALTER TABLE public.integrantes
    ADD COLUMN IF NOT EXISTS rol VARCHAR(20) NOT NULL DEFAULT 'miembro'
        CHECK (rol IN ('miembro', 'admin'));

-- clave_cliente hace idempotente el reintento offline de un mensaje.
ALTER TABLE public.mensaje
    ADD COLUMN IF NOT EXISTS editado_en TIMESTAMP,
    ADD COLUMN IF NOT EXISTS clave_cliente UUID;

CREATE UNIQUE INDEX IF NOT EXISTS mensaje_emisor_clave_uniq
    ON public.mensaje (fk_emisor, clave_cliente)
    WHERE clave_cliente IS NOT NULL;

-- R3-CHAT-RLS: la inserción abierta permitía crear conversaciones sin ser
-- integrante. La creación de usuarios normales pasa por los RPC de abajo.
DROP POLICY IF EXISTS conversacion_insert ON public.conversacion;
CREATE POLICY conversacion_insert ON public.conversacion
    FOR INSERT TO authenticated
    WITH CHECK (public.auth_tiene_rol('Admin'));

CREATE OR REPLACE FUNCTION public.familia_usuario_activa(p_familia INT, p_usuario INT)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.familia_usuario fu
        WHERE fu.fk_familia = p_familia
          AND fu.fk_usuario = p_usuario
          AND fu.estado IS TRUE
    );
$$;

CREATE OR REPLACE FUNCTION public.usuario_activo(p_usuario INT)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.usuario u
        WHERE u.id_usuario = p_usuario AND u.estado IS TRUE
    );
$$;

CREATE OR REPLACE FUNCTION public.sincronizar_roles_chat_familia(p_familia INT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_jefe INT;
BEGIN
    SELECT f.fk_jefe_familia INTO v_jefe
    FROM public.familia f WHERE f.id_familia = p_familia;

    UPDATE public.integrantes i
    SET rol = CASE WHEN i.fk_usuario = v_jefe THEN 'admin' ELSE 'miembro' END
    FROM public.conversacion c
    WHERE c.fk_familia = p_familia
      AND i.fk_conversacion = c.id_conversacion
      AND i.estado IS TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.crear_familia(p_nombre TEXT, p_detalle TEXT, p_jefe INT)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_nombre TEXT := btrim(coalesce(p_nombre, ''));
    v_familia INT;
    v_chat INT;
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador puede crear familias.' USING ERRCODE = '42501';
    END IF;
    IF length(v_nombre) < 3 OR length(v_nombre) > 100 THEN
        RAISE EXCEPTION 'El nombre de la familia debe tener entre 3 y 100 caracteres.' USING ERRCODE = '22023';
    END IF;
    IF length(btrim(coalesce(p_detalle, ''))) > 300 THEN
        RAISE EXCEPTION 'El detalle no puede superar 300 caracteres.' USING ERRCODE = '22023';
    END IF;
    IF NOT public.usuario_activo(p_jefe) THEN
        RAISE EXCEPTION 'El jefe de familia debe ser un usuario activo.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.familia_usuario fu
        WHERE fu.fk_usuario = p_jefe AND fu.estado IS TRUE
    ) THEN
        RAISE EXCEPTION 'El usuario ya pertenece a otra familia activa.' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.familia (fk_jefe_familia, nombre_familia, detalle_familia)
    VALUES (p_jefe, v_nombre, nullif(btrim(coalesce(p_detalle, '')), ''))
    RETURNING id_familia INTO v_familia;

    INSERT INTO public.familia_usuario (fk_usuario, fk_familia)
    VALUES (p_jefe, v_familia);

    INSERT INTO public.conversacion (nombre, tipo, fk_familia, creado_por)
    VALUES (v_nombre, TRUE, v_familia, public.auth_usuario_id())
    RETURNING id_conversacion INTO v_chat;

    INSERT INTO public.integrantes (fk_usuario, fk_conversacion, rol)
    VALUES (p_jefe, v_chat, 'admin');

    RETURN v_familia;
END;
$$;

CREATE OR REPLACE FUNCTION public.actualizar_familia(p_id INT, p_nombre TEXT, p_detalle TEXT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_nombre TEXT := btrim(coalesce(p_nombre, ''));
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador puede editar familias.' USING ERRCODE = '42501';
    END IF;
    IF length(v_nombre) < 3 OR length(v_nombre) > 100 THEN
        RAISE EXCEPTION 'El nombre de la familia debe tener entre 3 y 100 caracteres.' USING ERRCODE = '22023';
    END IF;
    IF length(btrim(coalesce(p_detalle, ''))) > 300 THEN
        RAISE EXCEPTION 'El detalle no puede superar 300 caracteres.' USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.familia WHERE id_familia = p_id AND estado IS TRUE
    ) THEN
        RAISE EXCEPTION 'Familia no encontrada.' USING ERRCODE = 'P0002';
    END IF;

    UPDATE public.familia
    SET nombre_familia = v_nombre,
        detalle_familia = nullif(btrim(coalesce(p_detalle, '')), '')
    WHERE id_familia = p_id;

    UPDATE public.conversacion
    SET nombre = v_nombre
    WHERE fk_familia = p_id AND nombre_override IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.cambiar_jefe_familia(p_id INT, p_usuario INT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador puede asignar jefes.' USING ERRCODE = '42501';
    END IF;
    IF NOT public.familia_usuario_activa(p_id, p_usuario) THEN
        RAISE EXCEPTION 'El nuevo jefe debe ser miembro activo de la familia.' USING ERRCODE = '22023';
    END IF;

    UPDATE public.familia SET fk_jefe_familia = p_usuario WHERE id_familia = p_id;
    PERFORM public.sincronizar_roles_chat_familia(p_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.agregar_miembro_familia(p_id INT, p_usuario INT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_chat INT;
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador puede agregar miembros.' USING ERRCODE = '42501';
    END IF;
    IF NOT public.usuario_activo(p_usuario) THEN
        RAISE EXCEPTION 'El usuario debe estar activo.' USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.familia WHERE id_familia = p_id AND estado IS TRUE) THEN
        RAISE EXCEPTION 'Familia no encontrada.' USING ERRCODE = 'P0002';
    END IF;
    IF EXISTS (
        SELECT 1 FROM public.familia_usuario fu
        WHERE fu.fk_usuario = p_usuario
          AND fu.estado IS TRUE
          AND fu.fk_familia <> p_id
    ) THEN
        RAISE EXCEPTION 'El usuario ya pertenece a otra familia activa.' USING ERRCODE = '23505';
    END IF;

    SELECT id_conversacion INTO v_chat FROM public.conversacion WHERE fk_familia = p_id;

    INSERT INTO public.familia_usuario (fk_usuario, fk_familia)
    VALUES (p_usuario, p_id)
    ON CONFLICT (fk_usuario) DO UPDATE
    SET fk_familia = excluded.fk_familia, estado = TRUE;

    IF v_chat IS NOT NULL THEN
        INSERT INTO public.integrantes (fk_usuario, fk_conversacion, estado)
        VALUES (p_usuario, v_chat, TRUE)
        ON CONFLICT (fk_usuario, fk_conversacion) DO UPDATE SET estado = TRUE;
    END IF;
    PERFORM public.sincronizar_roles_chat_familia(p_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.remover_miembro_familia(p_id INT, p_usuario INT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_resto INT;
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador puede remover miembros.' USING ERRCODE = '42501';
    END IF;
    IF NOT public.familia_usuario_activa(p_id, p_usuario) THEN
        RAISE EXCEPTION 'El usuario no es miembro activo de la familia.' USING ERRCODE = '22023';
    END IF;
    IF (SELECT fk_jefe_familia FROM public.familia WHERE id_familia = p_id) = p_usuario THEN
        SELECT fk_usuario INTO v_resto
        FROM public.familia_usuario
        WHERE fk_familia = p_id AND fk_usuario <> p_usuario AND estado IS TRUE
        LIMIT 1;
        IF v_resto IS NULL THEN
            RAISE EXCEPTION 'La familia debe conservar un jefe activo.' USING ERRCODE = '22023';
        END IF;
        UPDATE public.familia SET fk_jefe_familia = v_resto WHERE id_familia = p_id;
    END IF;

    UPDATE public.familia_usuario SET estado = FALSE WHERE fk_familia = p_id AND fk_usuario = p_usuario;
    UPDATE public.integrantes i
    SET estado = FALSE
    FROM public.conversacion c
    WHERE c.fk_familia = p_id
      AND i.fk_conversacion = c.id_conversacion
      AND i.fk_usuario = p_usuario;
    PERFORM public.sincronizar_roles_chat_familia(p_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.eliminar_familia(p_id INT, p_permanente BOOLEAN DEFAULT FALSE)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_chat INT;
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador puede eliminar familias.' USING ERRCODE = '42501';
    END IF;
    SELECT id_conversacion INTO v_chat FROM public.conversacion WHERE fk_familia = p_id;

    IF coalesce(p_permanente, FALSE) THEN
        DELETE FROM public.mensaje WHERE fk_conversacion = v_chat;
        DELETE FROM public.integrantes WHERE fk_conversacion = v_chat;
        DELETE FROM public.conversacion WHERE id_conversacion = v_chat;
        DELETE FROM public.familia_usuario WHERE fk_familia = p_id;
        DELETE FROM public.familia WHERE id_familia = p_id;
    ELSE
        UPDATE public.familia SET estado = FALSE WHERE id_familia = p_id;
        UPDATE public.familia_usuario SET estado = FALSE WHERE fk_familia = p_id;
        UPDATE public.conversacion SET estado = FALSE WHERE fk_familia = p_id;
        UPDATE public.integrantes i
        SET estado = FALSE
        WHERE i.fk_conversacion = v_chat;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.restaurar_familia(p_id INT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_chat INT;
BEGIN
    IF NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador puede restaurar familias.' USING ERRCODE = '42501';
    END IF;
    SELECT id_conversacion INTO v_chat FROM public.conversacion WHERE fk_familia = p_id;

    UPDATE public.familia SET estado = TRUE WHERE id_familia = p_id;
    UPDATE public.familia_usuario SET estado = TRUE WHERE fk_familia = p_id;
    IF v_chat IS NOT NULL THEN
        UPDATE public.conversacion SET estado = TRUE WHERE id_conversacion = v_chat;
        UPDATE public.integrantes SET estado = TRUE WHERE fk_conversacion = v_chat;
        PERFORM public.sincronizar_roles_chat_familia(p_id);
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.crear_conversacion_privada(p_otro INT)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_yo INT := public.auth_usuario_id();
    v_chat INT;
BEGIN
    IF NOT public.usuario_activo(v_yo) OR NOT public.usuario_activo(p_otro) OR p_otro = v_yo THEN
        RAISE EXCEPTION 'La conversación privada requiere otro usuario activo.' USING ERRCODE = '22023';
    END IF;

    SELECT c.id_conversacion INTO v_chat
    FROM public.conversacion c
    WHERE c.tipo IS FALSE
      AND c.fk_familia IS NULL
      AND c.estado IS TRUE
      AND (SELECT count(*) FROM public.integrantes i
           WHERE i.fk_conversacion = c.id_conversacion
             AND i.fk_usuario IN (v_yo, p_otro)
             AND i.estado IS TRUE) = 2
    ORDER BY c.id_conversacion
    LIMIT 1;

    IF v_chat IS NOT NULL THEN
        RETURN v_chat;
    END IF;

    INSERT INTO public.conversacion (nombre, tipo, creado_por)
    VALUES (NULL, FALSE, v_yo)
    RETURNING id_conversacion INTO v_chat;

    INSERT INTO public.integrantes (fk_usuario, fk_conversacion, rol)
    VALUES (v_yo, v_chat, 'admin'), (p_otro, v_chat, 'miembro');

    RETURN v_chat;
END;
$$;

CREATE OR REPLACE FUNCTION public.crear_conversacion_grupal(p_nombre TEXT, p_usuarios INT[])
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_nombre TEXT := btrim(coalesce(p_nombre, ''));
    v_yo INT := public.auth_usuario_id();
    v_otros INT[];
    v_chat INT;
    v_usuario INT;
BEGIN
    IF length(v_nombre) < 3 OR length(v_nombre) > 100 THEN
        RAISE EXCEPTION 'El nombre del grupo debe tener entre 3 y 100 caracteres.' USING ERRCODE = '22023';
    END IF;
    SELECT DISTINCT unnest(coalesce(p_usuarios, '{}'::INT[])) INTO v_otros
    WHERE unnest <> v_yo;

    IF coalesce(array_length(v_otros, 1), 0) < 1 OR NOT public.usuario_activo(v_yo) THEN
        RAISE EXCEPTION 'El grupo requiere al menos otro usuario activo.' USING ERRCODE = '22023';
    END IF;
    FOREACH v_usuario IN ARRAY v_otros LOOP
        IF NOT public.usuario_activo(v_usuario) THEN
            RAISE EXCEPTION 'Todos los integrantes deben estar activos.' USING ERRCODE = '22023';
        END IF;
    END LOOP;

    INSERT INTO public.conversacion (nombre, tipo, creado_por)
    VALUES (v_nombre, TRUE, v_yo)
    RETURNING id_conversacion INTO v_chat;

    INSERT INTO public.integrantes (fk_usuario, fk_conversacion, rol)
    VALUES (v_yo, v_chat, 'admin');
    FOREACH v_usuario IN ARRAY v_otros LOOP
        INSERT INTO public.integrantes (fk_usuario, fk_conversacion, rol)
        VALUES (v_usuario, v_chat, 'miembro');
    END LOOP;

    RETURN v_chat;
END;
$$;

CREATE OR REPLACE FUNCTION public.enviar_mensaje(
    p_conversacion INT,
    p_contenido TEXT,
    p_clave_cliente UUID DEFAULT NULL
)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_contenido TEXT := btrim(coalesce(p_contenido, ''));
    v_yo INT := public.auth_usuario_id();
    v_mensaje INT;
BEGIN
    IF NOT public.auth_es_integrante(p_conversacion) THEN
        RAISE EXCEPTION 'No eres integrante de esta conversación.' USING ERRCODE = '42501';
    END IF;
    IF length(v_contenido) < 1 OR length(v_contenido) > 2000 THEN
        RAISE EXCEPTION 'El mensaje debe tener entre 1 y 2000 caracteres.' USING ERRCODE = '22023';
    END IF;

    IF p_clave_cliente IS NOT NULL THEN
        SELECT id_mensaje INTO v_mensaje
        FROM public.mensaje
        WHERE fk_emisor = v_yo AND clave_cliente = p_clave_cliente;
        IF v_mensaje IS NOT NULL THEN
            RETURN v_mensaje;
        END IF;
    END IF;

    INSERT INTO public.mensaje (fk_emisor, fk_conversacion, contenido, clave_cliente)
    VALUES (v_yo, p_conversacion, v_contenido, p_clave_cliente)
    RETURNING id_mensaje INTO v_mensaje;

    RETURN v_mensaje;
END;
$$;

CREATE OR REPLACE FUNCTION public.editar_mensaje(p_mensaje INT, p_contenido TEXT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_contenido TEXT := btrim(coalesce(p_contenido, ''));
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.mensaje m
        WHERE m.id_mensaje = p_mensaje
          AND m.fk_emisor = public.auth_usuario_id()
          AND m.estado IS TRUE
    ) THEN
        RAISE EXCEPTION 'Sólo el autor puede editar el mensaje.' USING ERRCODE = '42501';
    END IF;
    IF length(v_contenido) < 1 OR length(v_contenido) > 2000 THEN
        RAISE EXCEPTION 'El mensaje debe tener entre 1 y 2000 caracteres.' USING ERRCODE = '22023';
    END IF;

    UPDATE public.mensaje
    SET contenido = v_contenido, editado_en = NOW()
    WHERE id_mensaje = p_mensaje;
END;
$$;

CREATE OR REPLACE FUNCTION public.marcar_mensajes_leidos(p_conversacion INT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.auth_es_integrante(p_conversacion) THEN
        RAISE EXCEPTION 'No eres integrante de esta conversación.' USING ERRCODE = '42501';
    END IF;
    UPDATE public.mensaje m
    SET leido = TRUE
    WHERE m.fk_conversacion = p_conversacion
      AND m.fk_emisor <> public.auth_usuario_id()
      AND m.leido IS NOT TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.renombrar_conversacion(p_conversacion INT, p_nombre TEXT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_nombre TEXT := btrim(coalesce(p_nombre, ''));
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.integrantes i
        WHERE i.fk_conversacion = p_conversacion
          AND i.fk_usuario = public.auth_usuario_id()
          AND i.rol = 'admin'
          AND i.estado IS TRUE
    ) AND NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador del grupo puede renombrarlo.' USING ERRCODE = '42501';
    END IF;
    IF length(v_nombre) < 3 OR length(v_nombre) > 100 THEN
        RAISE EXCEPTION 'El nombre del grupo debe tener entre 3 y 100 caracteres.' USING ERRCODE = '22023';
    END IF;

    UPDATE public.conversacion
    SET nombre_override = v_nombre
    WHERE id_conversacion = p_conversacion AND tipo IS TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.agregar_integrante_conversacion(p_conversacion INT, p_usuario INT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.integrantes i
        WHERE i.fk_conversacion = p_conversacion
          AND i.fk_usuario = public.auth_usuario_id()
          AND i.rol = 'admin'
          AND i.estado IS TRUE
    ) AND NOT public.auth_tiene_rol('Admin') THEN
        RAISE EXCEPTION 'Sólo un administrador del grupo puede agregar integrantes.' USING ERRCODE = '42501';
    END IF;
    IF NOT public.usuario_activo(p_usuario) THEN
        RAISE EXCEPTION 'El usuario debe estar activo.' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.integrantes (fk_usuario, fk_conversacion)
    VALUES (p_usuario, p_conversacion)
    ON CONFLICT (fk_usuario, fk_conversacion) DO UPDATE SET estado = TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.remover_integrante_conversacion(p_conversacion INT, p_usuario INT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF p_usuario <> public.auth_usuario_id()
       AND NOT public.auth_tiene_rol('Admin')
       AND NOT EXISTS (
            SELECT 1 FROM public.integrantes i
            WHERE i.fk_conversacion = p_conversacion
              AND i.fk_usuario = public.auth_usuario_id()
              AND i.rol = 'admin'
              AND i.estado IS TRUE
       ) THEN
        RAISE EXCEPTION 'No puedes remover a este integrante.' USING ERRCODE = '42501';
    END IF;

    UPDATE public.integrantes
    SET estado = FALSE
    WHERE fk_conversacion = p_conversacion AND fk_usuario = p_usuario;
END;
$$;

REVOKE ALL ON FUNCTION public.familia_usuario_activa(INT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.usuario_activo(INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.sincronizar_roles_chat_familia(INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.crear_familia(TEXT, TEXT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.actualizar_familia(INT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cambiar_jefe_familia(INT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.agregar_miembro_familia(INT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.remover_miembro_familia(INT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.eliminar_familia(INT, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.restaurar_familia(INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.crear_conversacion_privada(INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.crear_conversacion_grupal(TEXT, INT[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.enviar_mensaje(INT, TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.editar_mensaje(INT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.marcar_mensajes_leidos(INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.renombrar_conversacion(INT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.agregar_integrante_conversacion(INT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.remover_integrante_conversacion(INT, INT) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.familia_usuario_activa(INT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.usuario_activo(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sincronizar_roles_chat_familia(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.crear_familia(TEXT, TEXT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.actualizar_familia(INT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cambiar_jefe_familia(INT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.agregar_miembro_familia(INT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remover_miembro_familia(INT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.eliminar_familia(INT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.restaurar_familia(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.crear_conversacion_privada(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.crear_conversacion_grupal(TEXT, INT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.enviar_mensaje(INT, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.editar_mensaje(INT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.marcar_mensajes_leidos(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.renombrar_conversacion(INT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.agregar_integrante_conversacion(INT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remover_integrante_conversacion(INT, INT) TO authenticated;

COMMIT;
