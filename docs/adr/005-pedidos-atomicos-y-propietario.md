# ADR-005: Pedidos atómicos y acceso por propietario

## Contexto

El proyecto terminado calculaba pedidos en Django con `transaction.atomic()`,
bloqueos `SELECT FOR UPDATE`, IVA de `0.21`, límite de crédito familiar y una
secuencia estricta de estados. Su endpoint de historial consultaba
`PedidoCabecera.objects.all()` y sólo filtraba por vendedor, así que cualquier
cliente autenticado podía leer el historial de otro pedido (IDOR).

En `rassa_jala` los helper de RLS `auth_puede_ver_pedido` y
`auth_puede_editar_pedido` daban acceso a **cualquier** Vendedor o Admin, sin
comparar `fk_vendedor`. Además, `total` e `importe` son columnas generadas, por
lo que un INSERT no puede proporcionarlas.

## Decisión

1. Toda creación pasa por el RPC `crear_pedido(cliente, items)` en
   `supabase/migrations/005_pedidos_atomicos.sql`. La función valida que el
   cliente sea el autenticado, bloquea las filas de `producto_semanal` en orden
   de llave primaria, recalcula precios e IVA con `NUMERIC(12,2)`, valida el
   límite de crédito del cliente y sus familiares activos, descuenta stock,
   inserta cabecera, detalle e historial, y omite las columnas generadas.
2. Todo cambio de estado pasa por `cambiar_estado_pedido(pedido, estado)`. Bloquea
   la cabecera, verifica permiso (dueño asignado, Admin o reclamo de pendiente sin
   asignar), expiración, estado terminal y secuencia, escribe el historial y asigna
   el pedido al primer Vendedor que lo gestiona.
3. Los helper de RLS se reducen a: cliente dueño, Admin, y Vendedor con pedido
   asignado o pendiente sin asignar. Un Vendedor puede **ver** los pedientes sin
   asignar y reclamarlos sólo a través del RPC; no los edita directamente. El historial y el detalle quedan detrás del
   mismo helper; la inserción directa de pedidos se cierra con `WITH CHECK (false)`.
4. Las reglas puras de dinero, estados, expiración y propiedad viven en
   `src/lib/orders/rules.ts` y se comprueban con aserciones deterministas. La
   base de datos sigue siendo la autoridad: el RPC repite las reglas porque SQL
   no puede importar TypeScript.

## Alternativas consideradas

- Calcular y validar en Server Actions con el cliente de Supabase: no proporciona
  bloqueo de fila ni transacción atómica entre stock, cabecera, detalle e historial.
- Confiar sólo en RLS con los helper originales: cualquier Vendedor podía ver y
  cambiar pedidos ajenos, y el historial seguía expuesto por IDOR.
- Agregar un carrito persistente: no existe en el esquema actual y no es necesario
  para el flujo mínimo de compra desde el detalle de producto.

## Consecuencias

- La creación de pedidos es de un solo producto por envío; el carrito múltiple
  queda fuera de este cambio. El RPC sí acepta varios items y ya valida duplicados.
- Los Vendedores reclaman pedidos al avanzarlos; un Admin puede gestionarlos sin
  asignación previa.
- La expiración no cambia estados por sí sola: bloquea transiciones de pedidos
  `pendientes` con fecha vencida, igual que el proyecto de origen.
- No hay instancia Supabase configurada ni `node_modules`; el SQL y las consultas
  se verificaron de forma estática y las reglas puras con 9 aserciones. La
  ejecución real de la migración y de RLS sigue pendiente.
