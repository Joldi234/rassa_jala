-- ============================================================
-- Migración 002: Traslado de roles de usuario.fk_rol
-- a usuario_roles
-- ADR-001 aprobado — RASSA JALA
-- ============================================================

-- Trasladar las asignaciones actuales de usuario.fk_rol
-- a la tabla puente usuario_roles.
--
-- ON CONFLICT evita duplicar asignaciones existentes
-- y permite repetir la operación sin duplicados.

INSERT INTO public.usuario_roles (fk_usuario, fk_rol)
SELECT
    u.id_usuario,
    u.fk_rol
FROM public.usuario u
ON CONFLICT (fk_usuario, fk_rol) DO NOTHING;
