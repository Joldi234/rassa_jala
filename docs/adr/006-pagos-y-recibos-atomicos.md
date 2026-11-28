# ADR-006: Pagos atómicos, folio secuencial y recibos

## Contexto

El proyecto terminado registraba pagos en Django dentro de `transaction.atomic()`:
bloqueaba el pedido, exigía estado `listo_para_retirar`, monto igual al total,
un pago por pedido y avanzaba el pedido a `entregado` con historial. El folio se
generaba en `Pago.save()` con `pg_advisory_xact_lock` sobre la fecha local.
El cliente web guardaba una clave de idempotencia en `localStorage` y, antes de
mostrar un error, volvía a consultar el pago para no cobrar dos veces.

En el esquema original de `rassa_jala`, `pago` no tiene columna `folio` y las
políticas de RLS permiten a un Vendedor insertar o actualizar pagos y recibos
directamente. La tabla `recibo` existe, pero el contrato del proyecto terminado
expone el recibo como el pago enriquecido con el pedido y sus productos.

## Decisión

1. La migración `006_pagos_recibos_atomicos.sql` agrega `pago.folio`, lo
   rellena para filas existentes y lo declara único; agrega un índice único por
   `fk_pedido` y cierra la escritura directa de `pago` y `recibo` con políticas
   `WITH CHECK (false)`. Las lecturas conservan el helper por propietario.
2. Todo registro pasa por `registrar_pago(pedido, tipo, monto, referencia)`:
   valida rol, propiedad del vendedor, estado, tipo y monto bajo `FOR UPDATE`;
   genera el folio `REC-AAAAAMMDD-NNN` con bloqueo asesor sobre la fecha de
   México; inserta el pago, avanza a `entregado` y escribe el historial.
3. La idempotencia se resuelve por pedido, no por clave de navegador: un
   reintento devuelve el pago existente con `reutilizado: true` y no crea un
   cobro nuevo. Esto cubre también la pérdida de la respuesta entre el servidor
   y el navegador, sin depender de `localStorage`.
4. El recibo se deriva de `pago`, `pedido_cabecera` y `detalle_pedido`; no se
   crean filas nuevas en `recibo`. Las vistas de comprador filtran además por
   `fk_cliente` para no mostrar un recibo ajeno aunque RLS lo permita al
   vendedor.

## Alternativas consideradas

- Copiar la clave de idempotencia del cliente web a `localStorage`: no
  sobrevive a otro dispositivo y no protege contra un reintento del servidor.
- Insertar `recibo` en cada pago: duplica el folio y el monto sin información
  nueva, y contradice el contrato de salida del proyecto terminado.

## Consecuencias

- El monto se compara en centavos en TypeScript y con tolerancia de `0.001` en
  SQL; el total siempre se relee de la base de datos antes de validar.
- La secuencia de folios está protegida por el bloqueo asesor, pero la función
  sólo se ha verificado estáticamente: no hay instancia de Supabase para
  ejecutar la migración ni las políticas en este entorno.
- La transición a `entregado` y el historial quedan en la misma transacción que
  el pago; un error deja el pedido sin pago y sin cambios de estado.
