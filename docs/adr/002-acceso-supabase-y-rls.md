# ADR-002: Acceso a Supabase y seguridad por defecto

- Estado: aceptado
- Fecha: 2026-11-28
- Relación: complementa ADR-001 (vinculación de `usuario` con Supabase Auth y tabla `usuario_roles`)

## Contexto

La base de datos versionada en `supabase/migrations/000..002` reproduce el esquema
original de RASSA JALA y añade la identidad de Supabase Auth. El esquema original no
tenía RLS: cualquier cliente con la clave pública podía leer y escribir todas las
tablas. Además, la columna heredada `usuario.contrasenia` conserva el valor del
sistema anterior, aunque la autenticación ya no la usa.

La aplicación es Next.js App Router. Necesita tres modos de acceso:

1. componentes de cliente que leen con la sesión del navegador;
2. componentes de servidor y Server Actions que consultan con esa misma sesión;
3. operaciones privilegiadas (altas de usuario, escrituras de dinero, logs) que no
   deben depender de lo que envíe el navegador.

El proyecto no incluye `@supabase/ssr` y no se instalarán dependencias sin
autorización explícita.

## Decisión

1. **Tipos derivados del esquema real.** `src/lib/database.types.ts` describe las 33
   tablas de `000..002` y las nueve funciones auxiliares de `003`. Los tipos de
   dominio en `src/types/index.ts` son alias de esos tipos, no definiciones
   paralelas. Cuando se agregue una migración, se actualiza ese archivo.
2. **Tres clientes, uno por contexto.** `getBrowserClient()` usa la clave anónima en
   el navegador. `getServerClient()` usa la clave anónima con un adaptador de
   cookies en el servidor. `getAdminClient()` usa `SUPABASE_SERVICE_ROLE_KEY` y
   lanza un error si se invoca fuera del servidor. La clave de servicio no lleva
   prefijo `NEXT_PUBLIC_`, por lo que Next.js no la incluye en el bundle del cliente.
3. **RLS denegado por defecto.** La migración `003_enable_rls.sql` habilita RLS en
   las 33 tablas y crea 60 políticas explícitas por operación. Catálogos: lectura
   para autenticados. Datos de persona, familia, crédito, pedidos, pagos, recibos,
   mensajes y liquidaciones: lectura solo al propietario, al vendedor asignado o a
   administración, según corresponda. Auditoría: solo lectura de administración.
   El rol `service_role` omite RLS y concentra en el servidor la creación de
   pedidos, los cálculos de dinero y el alta de usuarios.
4. **Funciones auxiliares `SECURITY DEFINER`.** `auth_usuario_id`, `auth_tiene_rol`,
   `auth_es_integrante` y las demás consultan `usuario`, `usuario_roles` o las
   tablas padre desde una política. Al ejecutarse como propietario evitan
   recursionar sobre las políticas que ellas mismas protegen. Se revoca `EXECUTE`
   a `PUBLIC` y se concede solo a `authenticated`.
5. **Columna heredada.** La aplicación nunca selecciona `usuario.contrasenia`. No se
   elimina porque ADR-001 prohíbe romper el esquema sin migración explícita.

## Alternativas consideradas

- **Usar `@supabase/ssr`:** es la vía estándar para refrescar sesiones en servidor,
  pero añade una dependencia no instalada. El adaptador de cookies de
  `getServerClient()` cubre la lectura de sesión con lo ya presente. Si se autoriza
  instalar `@supabase/ssr`, conviene sustituir el adaptador.
- **Deshabilitar RLS y filtrar solo en la aplicación:** más corto, pero deja los
  datos expuestos a cualquier llamada directa con la clave pública. Descartado.
- **Políticas permisivas por tabla y filtro en el cliente:** replicaría en el
  navegador el defecto de IDOR que se está corrigiendo. Descartado.

## Consecuencias

- Toda consulta nueva debe pasar por un cliente tipado; las escrituras sensibles se
  hacen en servidor con `getAdminClient()` y se validan antes de escribir.
- A `authenticated` se le revoca `UPDATE` sobre `public.usuario` y solo se le
  concede sobre `telefono` y `correo`. Así un cliente no puede cambiar su rol,
  su `auth_user_id` ni su estado; esos cambios pasan por `service_role`.
- Un Server Component no puede refrescar ni escribir cookies: si el token expira,
  la sesión se recupera cuando el cliente la refresca. Las escrituras de sesión se
  hacen en Server Actions o Route Handlers.
- Hay que mantener sincronizados `database.types.ts` y `003_enable_rls.sql` con cada
  migración nueva; una tabla sin política queda inaccesible por diseño.
- La verificación con `npm run lint` y `npm run build` sigue pendiente hasta que se
  autorice instalar `node_modules`.
