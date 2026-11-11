-- ============================================================
-- Migración 001: Vinculación de identidad Supabase Auth
-- y soporte de múltiples roles (usuario_roles)
-- ADR-001 aprobado — RASSA JALA
-- ============================================================

-- 1. Vincular el perfil con Supabase Auth
ALTER TABLE public.usuario
ADD COLUMN auth_user_id UUID UNIQUE
    REFERENCES auth.users(id);

-- 2. Crear tabla puente para múltiples roles
CREATE TABLE public.usuario_roles (
    fk_usuario INT NOT NULL,
    fk_rol INT NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT NOW(),
    estado BOOLEAN NOT NULL DEFAULT TRUE,

    PRIMARY KEY (fk_usuario, fk_rol),

    CONSTRAINT fk_usuario_roles_usuario
        FOREIGN KEY (fk_usuario)
        REFERENCES public.usuario (id_usuario)
        ON DELETE CASCADE,

    CONSTRAINT fk_usuario_roles_rol
        FOREIGN KEY (fk_rol)
        REFERENCES public.roles (id_rol)
        ON DELETE RESTRICT
);

-- 3. Índice para consultar usuarios por rol
CREATE INDEX idx_usuario_roles_fk_rol
ON public.usuario_roles (fk_rol);
