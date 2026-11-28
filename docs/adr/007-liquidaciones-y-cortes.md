# ADR-007: Liquidaciones semanales y cortes de caja atómicos

## Contexto

El proyecto terminado calcula liquidaciones semanales por agricultor sobre los
pedidos entregados en la semana ISO, guarda un snapshot de las ventas que
intervinieron y marca la liquidación como pagada con un pago sin pedido. También
registra cortes de caja por vendedor y fecha con un monto esperado calculado a
partir de los pagos en efectivo del día local.

El esquema original de `rassa_jala` no tiene `liquidacion_venta`, `tasa_comision`,
unicidad por periodo, ni `fk_vendedor`/`fecha` en `corte`. Además `pago.fk_pedido`
es obligatorio, así que un pago de liquidación no cabe en el modelo actual, y la
política de RLS de `corte` sólo permite a Administradores.

## Decisión

1. La migración `007_liquidaciones_cortes_atomicos.sql` añade `tasa_comision`,
   la tabla `liquidacion_venta` con Llave foránea en cascada y unicidad por
   liquidación y pedido, el índice único por `(fk_agricultor, periodo_inicio,
   periodo_fin)`, y las columnas `fk_vendedor`/`fecha` en `corte` con unicidad
   por vendedor y fecha. No se modifica el SQL original importado.
2. Toda escritura pasa por RPC `SECURITY DEFINER`: `calcular_liquidacion`,
   `marcar_liquidacion_pagada`, `registrar_corte` y las lecturas de monto
   esperado. Las políticas de lectura conservan al propietario y al
   Administrador; las escrituras directas quedan cerradas con `WITH CHECK
   (false)` en el snapshot.
3. El periodo usa la semana ISO con su año ISO: lunes a domingo inclusive. La
   semana 53 pertenece a su propio año, y las fechas se evalúan en
   `America/Mexico_City`, no en el huso del servidor ni en el huso de Django.
4. El monto de ventas suma los renglones de ese agricultor en pedidos entregados
   creados dentro del periodo, excluyendo pedidos ya snapshotados para ese mismo
   agricultor. La comisión es `round(ventas * 0.1000, 2)` y lo a liquidar es
   `ventas - comision`. El cálculo y el snapshot se insertan en una transacción
   con bloqueo asesor por periodo.
5. `marcar_liquidacion_pagada` bloquea la fila de la liquidación, crea un pago
   con `fk_pedido = NULL` y folio `REC-AAAAAMMDD-NNN` bajo bloqueo asesor de la
   fecha, y actualiza estado y pago en la misma transacción. Un reintento con
   el mismo método y referencia devuelve el pago previo con `reutilizado: true`;
   con otro método o referencia falla.
6. `registrar_corte` bloquea por vendedor y fecha, calcula el efectivo de los
   pedidos entregados del vendedor en el día local, y guarda el corte en
   `cerrado` con `diferencia` como columna generada. El monto esperado se expone
   también como lectura para la pantalla.

## Alternativas consideradas

- Calcular y escribir desde el servidor Next.js sin RPC: descartado porque deja
  escrituras directas expuestas y no serializa periodos ni folios.
- Reutilizar `pago.fk_pedido` con un pedido ficticio: descartado porque falsea
  el recibo del pedido y rompe la unicidad de pago por pedido.
- Guardar la semana sin el año: descartado porque colisiona en los límites de
  año ISO, ya corregido en T5 para publicaciones.

## Consecuencias

- La liquidación es inmutable: no hay ruta de actualización para el snapshot y
  el índice único bloquea recalcular un periodo ya usado, incluso pagado.
- Las lecturas de pago por pedido no ven los pagos de liquidación; se añade una
  política específica para el agricultor y el Administrador.
- Sin instancia de Supabase disponible, migración, RLS, RPC y Auth quedan
  verificadas de forma estática y con el script determinista, sin ejecución real.
