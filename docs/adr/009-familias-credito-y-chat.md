# ADR-009: familias, crédito y chat sobre Supabase

## Contexto

`rassa_back-main` gestiona familias desde el panel con operaciones Admin, sincroniza cada
familia con una conversación grupal y calcula el crédito disponible sumando los pedidos
pendientes del cliente y de sus compañeros de familia. `rassa_front-main/web` expone el
alta, el detalle y la membresía de familias, además de listas y detalle de chat. El esquema
importado en `rassa_jala` tiene las tablas `familia`, `familia_usuario`, `limite_cliente`,
`conversacion`, `integrantes` y `mensaje`, pero no los campos con los que Django vincula
una familia a su chat (`fk_familia`, `nombre_override`, `rol`), ni la edición de mensajes.
La política `conversacion_insert` de la migración 003 permitía inserciones sin ser
integrante (`WITH CHECK (true)`), y no había forma de crear una conversación para un
usuario normal sin violar la política de `integrantes`. El límite de crédito ya se valida
dentro del RPC de pedidos de la migración 005 y la interfaz de perfil ya lo muestra.

## Decisión

La migración `009_familias_chat.sql` agrega las columnas que faltan, corrige la política de
inserción de conversaciones para que sólo Admin pueda insertar directamente, y expone RPC
`SECURITY DEFINER` para todas las escrituras: crear/editar/eliminar/restaurar familia,
asignar jefe, agregar/remover miembros, crear chats privados y grupales, enviar, editar y
marcar mensajes como leídos, y administrar integrantes y nombre del grupo. El alta de
familia crea su chat y al jefe como administrador del grupo en la misma transacción; los
cambios de jefe y de miembros sincronizan los roles del chat. Un miembro sin jefe activo
no puede quedar como familia huérfana: remover al jefe exige otro miembro activo.

`mensaje.clave_cliente` con índice único por emisor hace idempotente el reenvío offline:
la cola local genera un UUID por mensaje y el RPC devuelve el mensaje existente si el
mismo emisor reintenta la misma clave. El límite de crédito no se duplica en TypeScript:
la regla sigue viviendo en el RPC atómico de pedidos y la interfaz lo muestra tal cual.

## Alternativas

1. **Permitir inserción libre de conversaciones y confiar en el cliente.** Descartada:
   permite conversaciones sin integrantes y vulnera el principio de denegar por defecto.
2. **Sincronizar chat desde Server Actions con el cliente service_role.** Descartada:
   multiplicaría las escrituras fuera de una transacción y repetiría la lógica de roles.
3. **Crear una tabla nueva para el chat de familia.** Descartada: el esquema original ya
   prevé `conversacion.tipo` y la relación se resuelve con una columna opcional única.

## Consecuencias

- Las escrituras de familias y chat pasan por RPC; el cliente autenticado no escribe
  directamente esas tablas.
- La creación privada es idempotente para el par de usuarios; la grupal exige al menos un
  integrante adicional, como en Django.
- `nombre_override` preserva el nombre original del chat de familia cuando se renombra.
- La cola offline necesita conservar la clave UUID del mensaje hasta que el RPC confirme.
- Sin instancia de Supabase autorizada, la migración, las políticas y los RPC no han sido
  ejecutados contra una base real; la verificación es estructural y determinista.
