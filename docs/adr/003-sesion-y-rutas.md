# ADR-003: Sesión de autenticación y compuertas por rol

- Estado: aceptado
- Fecha: 2026-11-28
- Relación: desarrolla ADR-001 y ADR-002

## Contexto

El proyecto heredó grupos de rutas sin segmento (`(dashboard)`, `(market)`,
`(agricultor)`) que colisionaban en `/` con `app/page.tsx`, y enlaces de
navegación a `/dashboard` y `/market` que no existían. Las pantallas de acceso
eran formularios sin acción. El frontend terminado define las rutas por rol
(administrador, vendedor, agricultor, comprador) y los mensajes de validación
en es-MX.

## Decisión

1. **Rutas con segmento real.** `app/dashboard`, `app/market` y
   `app/agricultor`. `app/page.tsx` sigue redirigiendo a `/login`. Cada grupo
   aplica su compuerta en el layout: panel para Admin/Vendedor/Agricultor,
   mercado para cualquier usuario autenticado, publicación solo para
   Agricultor.
2. **Una sola autoridad de sesión.** El inicio de sesión ocurre en una Server
   Action con `getServerClient()`. Esa acción escribe las cookies httpOnly de
   Supabase con `secure` en producción y `sameSite: lax`. `getBrowserClient()`
   queda reservado a lecturas anónimas: no se inicia sesión desde el navegador,
   así que no hay dos sesiones que puedan divergir (`R3-SESSION`). Las acciones
   de cliente pasan por Server Actions.
3. **Sin cierre automático.** `signOut` solo se invoca desde el botón explícito
   de "Cerrar sesión". Un error de red nunca cierra la sesión.
4. **Registro restringido.** El registro público solo puede crear `Cliente` o
   `Vendedor`; los roles se resuelven por nombre desde `roles`, nunca por un ID
   fijo. La creación usa `service_role` porque RLS reserva los catálogos a
   usuarios autenticados. Si falla el perfil, se revierte el usuario de Auth.
5. **Contraseñas.** Supabase Auth es la única autoridad. La columna heredada
   `usuario.contrasenia` se escribe vacía y nunca se lee. El cambio exige la
   contraseña actual; la recuperación usa `token_hash` con `type=recovery` y
   `NEXT_PUBLIC_APP_URL` como destino, sin URLs fijas.
6. **Redirección por rol.** Admin → `/dashboard/usuarios`, Vendedor →
   `/dashboard/pedidos`, Agricultor → `/agricultor/publicar`, Cliente →
   `/market`. Los roles se leen de `usuario_roles` y, si no hay asignaciones,
   de `usuario.fk_rol` para no dejar cuentas migradas sin acceso.

## Alternativas consideradas

- **Instalar `@supabase/ssr`:** es el adaptador estándar, pero requiere una
  dependencia no autorizada. El adaptador propio cubre lectura y escritura de
  cookies dentro de Server Actions.
- **Sesión en `localStorage` del navegador:** la sesión no llegaría al servidor
  y dejaría las compuertas sin usuario. Además expondría el token a XSS.
- **Indices de roles fijos:** `000` ya siembra los roles en orden, pero depender
  del número es frágil ante migraciones.

## Consecuencias

- Todo formulario de autenticación valida en cliente y vuelve a validar en
  servidor; los mensajes de error son es-MX.
- Las lecturas autenticadas se hacen en servidor. Si se necesita Realtime en el
  chat, se pasará un token de sesión explícito al cliente en ese momento.
- La verificación con `npm run lint` y `npm run build` sigue bloqueada mientras
  `node_modules` no esté autorizado; la comprobación actual es estática.
