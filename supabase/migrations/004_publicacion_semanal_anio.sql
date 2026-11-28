-- Publicación semanal: identificar la semana ISO con su año.
--
-- El esquema original guarda sólo `semana`, así que la semana 1 de dos años
-- distintos es indistinguible. Además, una fecha como el 1 de enero puede
-- pertenecer a la semana ISO 53 del año anterior, que el CHECK original
-- rechazaba. Se agrega `anio` (año ISO de `fecha_publicacion`), se permite
-- la semana 53 y se habilita el estado `cancelado` usado al descartar borradores.
--
-- No se crea un índice único porque las filas históricas podrían repetir
-- agricultor/año/semana y reescribirlas destruiría datos. La unicidad de las
-- publicaciones nuevas se comprueba en la acción de creación.
--
-- Reversión:
--   ALTER TABLE public.publicacion_semanal DROP COLUMN anio;
--   ALTER TABLE public.publicacion_semanal DROP CONSTRAINT
--       publicacion_semanal_semana_check;
--   ALTER TABLE public.publicacion_semanal ADD CONSTRAINT
--       publicacion_semanal_semana_check CHECK (semana BETWEEN 1 AND 52);
--   ALTER TABLE public.publicacion_semanal DROP CONSTRAINT
--       publicacion_semanal_estado_check;
--   ALTER TABLE public.publicacion_semanal ADD CONSTRAINT
--       publicacion_semanal_estado_check
--       CHECK (estado IN ('borrador', 'publicado', 'cerrado'));
--   DROP INDEX IF EXISTS public.publicacion_semanal_semana_idx;

ALTER TABLE public.publicacion_semanal
    ADD COLUMN anio INTEGER;

UPDATE public.publicacion_semanal
SET anio = EXTRACT(ISOYEAR FROM fecha_publicacion)::integer;

ALTER TABLE public.publicacion_semanal
    ALTER COLUMN anio SET NOT NULL,
    ALTER COLUMN anio SET DEFAULT EXTRACT(ISOYEAR FROM CURRENT_DATE)::integer;

ALTER TABLE public.publicacion_semanal
    DROP CONSTRAINT publicacion_semanal_semana_check,
    ADD CONSTRAINT publicacion_semanal_semana_check
        CHECK (semana BETWEEN 1 AND 53);

ALTER TABLE public.publicacion_semanal
    DROP CONSTRAINT publicacion_semanal_estado_check,
    ADD CONSTRAINT publicacion_semanal_estado_check
        CHECK (estado IN ('borrador', 'publicado', 'cerrado', 'cancelado'));

CREATE INDEX publicacion_semanal_semana_idx
    ON public.publicacion_semanal (fk_agricultor, anio, semana);
