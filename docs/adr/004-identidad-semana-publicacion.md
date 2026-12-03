# ADR-004: Identidad de la publicación semanal

- Estado: aceptado
- Fecha: 2026-11-28
- Relación: desarrolla ADR-002

## Contexto

`publicacion_semanal` guarda `semana` sin año y con `CHECK (semana BETWEEN 1 AND 52)`.
El backend terminado calcula la semana con `isocalendar()[1]`, que devuelve el
número de semana ISO: según el año, el 1 de enero puede pertenecer a la semana 53
del año anterior. Eso produce dos defectos: la semana 1 de años distintos es
indistinguible y la semana 53 no cabe en la restricción. El asistente del
frontend crea y edita borradores sin restricción de día; publicar y cerrar son
acciones separadas, y descartar un borrador lo marca como `cancelado` en lugar
de borrarlo. Una versión anterior exigía lunes; la restricción se retiró el
2026-12-03 para permitir publicar cualquier día de la semana.

## Decisión

1. **Migración `004_publicacion_semanal_anio.sql`.** Agrega `anio` con el año ISO
   de `fecha_publicacion`, backfilla las filas existentes, amplía el CHECK a
   semanas 1..53 y añade el estado `cancelado`. La migración es reversible y no
   modifica el SQL original.
2. **Unicidad en la aplicación, índice simple en la base.** Se comprueba que no
   exista otra publicación activa del mismo agricultor, año y semana antes de
   insertar. No se crea un índice único porque las filas históricas podrían
   repetir la combinación y cancelarlas o reescribirlas destruiría datos.
3. **Reglas de edición en el servidor.** Crear y modificar artículos exige estado
   `borrador`; no hay restricción de día. Publicar valida que haya artículos
   activos con stock, precio, unidad y foto; cerrar exige estado `publicado`.
   Todas las escrituras filtran por `fk_agricultor` del perfil de la sesión,
   además de la política RLS `publicacion_owner_write`.
4. **Lecturas con RLS.** El asistente usa `getServerClient()`, nunca
   `getAdminClient()`. Así se evita repetir el atajo de `getCurrentPublication`
   que quedó registrado como `R1-RLS-BYPASS`.

## Alternativas consideradas

- **Guardar `DATE` de inicio de semana como clave:** habría requerido cambiar
  el significado de `semana` y migrar todas las lecturas existentes.
- **Índice único con borrado de duplicados históricos:** corrige la carrera de
  inserciones pero destruye filas antiguas; ADR-001 prohíbe reescribir el
  esquema heredado sin una migración reversible.
- **Confiar sólo en RLS para la propiedad:** las políticas permiten leer todas
  las publicaciones a usuarios autenticados; el filtro explícito por agricultor
  es la segunda barrera para el asistente.

## Consecuencias

- `anio` es obligatorio y tiene valor por defecto; los tipos de `database.types.ts`
  se actualizan en el mismo cambio.
- Crear una publicación sigue apuntando al lunes de la semana siguiente; lo que
  se retiró fue el requisito de ejecutar la acción en lunes. La edición y la
  publicación del borrador funcionan cualquier día.
- La competencia entre dos creaciones simultáneas de la misma semana puede
  generar dos borradores; se registró como riesgo conocido y se puede cerrar con
  un índice único cuando se auditen los datos históricos.
- La comprobación determinista de semanas ISO (incluido el paso de 2026 a 2027)
  se ejecuta con `node --experimental-strip-types` porque el proyecto aún no
  tiene un corredor de pruebas instalado.
