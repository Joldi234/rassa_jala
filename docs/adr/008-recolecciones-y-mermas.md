# ADR-008: Recolecciones con historial y mermas con stock bloqueado

## Contexto

El proyecto terminado programa recolecciones por agricultor y fecha, con estados
`pendiente`, `en_ruta`, `recolectado` y `cancelado`. El slot de un par
agricultor/fecha sigue ocupado mientras exista una fila no cancelada, incluso
después de marcarla recolectada. Las transiciones se validan en el servidor, se
registran en una tabla de historial y la cancelación es idempotente: cancelar dos
veces no escribe un segundo movimiento.

Las mermas descuentan el stock de `producto_semanal` bajo bloqueo de fila,
exigen que el producto pertenezca al pedido, que la decisión esté activa y que
el vendedor sea dueño del pedido. El resumen agrupa por producto, decisión y
periodo (mes o semana ISO) y es exclusivo de Administradores.

El esquema importado tiene `recoleccion` y `merma`, pero no el historial de
estados, ni el índice único parcial del slot, ni `merma.fk_pedido`. Las políticas
de RLS permitían al agricultor escribir recolecciones y a cualquier vendedor o
agricultor propietario del producto escribir mermas, más amplio que el backend
de referencia.

## Decisión

1. La migración `008_recolecciones_mermas.sql` crea
   `historial_estado_recoleccion` con llave foránea en cascada, agrega el índice
   único parcial `(fk_agricultor, fecha_recoleccion) WHERE estado <> 'cancelado'`
   y agrega `merma.fk_pedido` como columna nullable con un backfill desde
   `detalle_pedido`. La columna queda nullable para no descartar filas
   históricas cuyo pedido no se pueda identificar; el RPC de registro sí la exige.
   No se modifica el SQL original importado.
2. Toda escritura pasa por RPC `SECURITY DEFINER`: `programar_recoleccion`,
   `editar_recoleccion`, `cambiar_estado_recoleccion`, `cancelar_recoleccion` y
   `registrar_merma`. Se eliminan las políticas de escritura directa de
   `recoleccion` y `merma`; los agricultores conservan la lectura de sus propias
   recolecciones y las mermas sólo se leen desde el panel.
3. El orden de bloqueo es agricultor y después recolección, igual que en el
   backend de referencia, para serializar altas y ediciones del mismo slot sin
   interbloqueos. Una violación del índice único se traduce al mensaje es-MX
   «Este agricultor ya tiene una recolección activa para esta fecha».
4. Las transiciones son `pendiente → en_ruta` sólo en fecha presente o futura,
   `pendiente → recolectado` sólo en fecha pasada, `en_ruta → recolectado |
   cancelado`, y `pendiente → cancelado`. Un estado igual al actual se rechaza.
   La cancelación de una fila ya cancelada devuelve `ya_cancelada: true` sin
   escribir historial; no se puede cancelar una recolección ya recolectada.
5. Toda transición real y toda alta escriben historial con el estado anterior,
   el nuevo y el usuario que lo cambia. Las fechas se comparan en
   `America/Mexico_City`, no en el huso del servidor.
6. `registrar_merma` valida cantidad positiva, motivo de hasta 300 caracteres,
   decisión activa, pertenencia del producto al pedido y propiedad del pedido
   para vendedores. Bloquea `producto_semanal` con `FOR UPDATE`, rechaza stock
   insuficiente y descuenta el stock en la misma transacción en que inserta la
   merma.
7. `resumen_mermas` filtra mermas activas por fecha y producto, agrupa con semana
   ISO `IYYY-IW` o mes `YYYY-MM`, calcula el total general y el producto más
   afectado, y limita el detalle a 100 filas. Sólo lo puede ejecutar un
   Administrador; la guarda también vive en el RPC, no sólo en la pantalla.

## Alternativas consideradas

- Confiar sólo en las reglas de los Server Actions y mantener las políticas de
  escritura anteriores: descartado porque una política permisiva no es una
  frontera de seguridad y dejaría escrituras directas sin las reglas de stock ni
  de transición.
- Reproducir el lock del backend sobre `usuario` con
  `SET LOCAL statement_timeout = '30s'`: descartado porque el índice parcial de
  Postgres ya resuelve la unicidad y añadir un timeout local no aporta a la
  corrección del dominio.
- Descontar `producto.stock` en lugar de `producto_semanal.stock`: descartado
  porque el stock semanal es el que se publica y vende; el campo genérico no
  interviene en el ciclo semanal.
- Hacer `fk_pedido` obligatorio de inmediato: descartado porque una migración
  con datos históricos sin pedido identificable fallaría sin una política de
  backfill explícita. Se prefiere backfill y nullable, con el RPC exigiendo el valor.

## Consecuencias

- El slot sigue ocupado después de `recolectado`; para liberarlo hay que cancelar
  la fila, igual que en el backend de referencia.
- No hay ruta para editar una recolección en `en_ruta`, `recolectado` ni
  `cancelado`, y no se puede reabrir una cancelada.
- El backfill de `fk_pedido` elige el primer detalle que coincide por producto
  semanal; si una fila histórica tiene varios pedidos posibles, queda la primera
  opción y se puede corregir con una migración futura.
- El resumen usa `IYYY-IW`, así que el periodo semanal incluye su año ISO y no
  colisiona en el límite de año, igual que el resto del proyecto.
- Sin una instancia de Supabase disponible, la migración, las políticas y los
  RPC quedan verificados de forma estática y determinista, sin ejecución real.
