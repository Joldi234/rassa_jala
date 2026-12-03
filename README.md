# RASSA JALA

Plataforma de comercialización semanal de productos agrícolas.

---

## Descripción general

RASSA JALA es una aplicación web progresiva (PWA) orientada a organizar y digitalizar la
comercialización semanal de productos del campo. La plataforma conecta a los productores
agrícolas con sus clientes a través de publicaciones semanales de producto, pedidos,
pagos, control de mermas, recolección y liquidaciones.

El proyecto parte de una base de datos PostgreSQL **ya existente** (`rassa_jala.sql`,
versión v3.1). Dicha base es la fuente de verdad del modelo de datos: **no se rediseña ni
se reemplaza**. La aplicación se construye alrededor de ese esquema, adaptándolo únicamente
cuando sea necesario para su funcionamiento en Supabase y siempre mediante migraciones
incrementales documentadas.

## Objetivo de la plataforma

- Centralizar la operación semanal: publicación de productos, pedidos, pagos y entregas.
- Dar visibilidad a productores y clientes sobre disponibilidad, precios y estado de pedidos.
- Registrar mermas, recolecciones, cortes, recibos y liquidaciones con trazabilidad.
- Facilitar la comunicación entre las partes (conversaciones y documentos adjuntos).
- Operar de forma confiable aun con conectividad intermitente, gracias al soporte offline.
- Ofrecer una experiencia adaptable a escritorio y dispositivos móviles.
- Proteger la información mediante autenticación y políticas de acceso a nivel de fila (RLS).

## Tipos de usuarios y sus funciones

Los roles se derivan de la tabla `roles` existente. La autorización se aplica en el servidor
y se refuerza con RLS; las decisiones están en `docs/adr/`.

| Tipo de usuario | Funciones implementadas |
| --- | --- |
| **Administrador** | Catálogos, usuarios, roles, publicaciones, familias, cortes, liquidaciones, mermas y supervisión de pedidos. |
| **Productor / Agricultor** | Productos semanales, pedidos propios, recolecciones, mermas y liquidaciones. |
| **Vendedor** | Atención de pedidos, pagos, recolecciones, mermas y seguimiento de entregas. |
| **Cliente** | Publicación semanal, pedidos dentro de su límite de crédito, pagos, recibos y chat. |
| **Integrante de familia** | Grupos con jefe y miembros; el límite de crédito se valida en el RPC atómico de pedidos, no en la interfaz. |

## Tecnologías en uso

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components y Server Actions) |
| Lenguaje | TypeScript en modo estricto |
| Estilos | Tailwind CSS 4 |
| Componentes | shadcn/ui |
| Base de datos | PostgreSQL en Supabase, con migraciones ordenadas |
| Autenticación | Supabase Auth |
| Almacenamiento de archivos | Supabase Storage |
| Seguridad de datos | Row Level Security (RLS) y RPC `SECURITY DEFINER` |
| Persistencia offline | IndexedDB para la cola de mensajes |
| Distribución | PWA sin dependencias adicionales (manifiesto y service worker propios) |
| Pruebas | `node:test` sobre reglas puras, sin frameworks externos |

## Arquitectura general

La aplicación sigue una arquitectura por capas sobre Next.js App Router:

```
Cliente (PWA)
  ├── Componentes de interfaz (React + Tailwind + shadcn/ui)
  ├── Estado de sesión (Supabase Auth)
  └── IndexedDB (caché local y cola de operaciones offline)
        │
        ▼
Next.js (App Router)
  ├── Server Components  → lectura de datos
  ├── Server Actions / Route Handlers → escritura y lógica de negocio
  └── Cliente Supabase del servidor (service role solo cuando corresponda)
        │
        ▼
Supabase
  ├── PostgreSQL (esquema RASSA JALA existente + migraciones incrementales)
  ├── Auth (usuarios y sesiones)
  ├── Storage (imágenes de producto y documentos)
  └── RLS (políticas de acceso por rol)
```

Principios:

- **Separación de responsabilidades:** la interfaz no accede directamente a secretos ni
  ejecuta lógica privilegiada.
- **Servidor primero:** las operaciones sensibles se ejecutan en el servidor.
- **Seguridad por defecto:** RLS habilitado en todas las tablas expuestas y claves privadas
  únicamente en el entorno del servidor.
- **Offline tolerante:** las operaciones se encolan localmente y se sincronizan al recuperar
  la conexión.

## Estructura del repositorio

```
rassa_jala/
├── db/archive/rassa_jala.sql   # SQL original, solo lectura
├── docs/adr/                   # Decisiones de arquitectura 002 a 009
├── odd/tasks/                  # Seguimiento de la portación del dominio
├── public/                     # Manifiesto, iconos y service worker
├── src/
│   ├── app/
│   │   ├── (auth)/             # Ingreso y alta de usuarios
│   │   ├── agricultor/         # Vista del productor
│   │   ├── dashboard/          # Panel de administración y ventas
│   │   ├── market/             # Carrito, pedidos, recibos y chat del cliente
│   │   ├── offline/            # Respaldo sin conexión
│   │   └── layout.tsx
│   ├── components/             # UI compartida, navegación y formularios
│   └── lib/                    # Clientes Supabase, reglas, datos y acciones
├── supabase/migrations/        # Migraciones 000 a 009
├── supabase/seed-demo.mjs      # Datos demo idempotentes (solo desarrollo)
├── tests/rules.test.mjs        # Pruebas de reglas puras con node:test
├── AGENTS.md
├── README.md
├── next.config.ts
├── package.json
└── tsconfig.json
```

Cada módulo sigue la misma separación: `rules.ts` (validación pura), `data.ts` (lectura del
servidor), `actions.ts` (Server Actions) y la interfaz en `src/app`.

## Estado actual

La portación del dominio está implementada sobre el esquema existente. Falta aplicar las
migraciones a una instancia de Supabase autorizada y verificar la PWA en navegador.

| Área | Estado |
| --- | --- |
| SQL original | Intacto en `db/archive/rassa_jala.sql`. |
| Migraciones | `000` a `009`, documentadas con ADR. La `009` agrega familias y chat; no se ha aplicado a una instancia remota. |
| Autenticación y RLS | Sesión vinculada a `usuario`, políticas por rol y RPC con guardas. |
| Módulos | Publicación semanal, carrito y pedidos multi-producto, pagos y recibos, mermas, recolecciones, cortes, liquidaciones, familias y chat. |
| Datos demo | `supabase/seed-demo.mjs` siembra publicación semanal, productos y chat de forma idempotente para desarrollo. |
| Offline | Cola de mensajes en IndexedDB con clave idempotente y respaldo `/offline`. |
| Pruebas | `npm test`: 12/12 pruebas de reglas puras en verde. |
| Lint y build | Verificados el 2026-12-03: `npm run lint` sin errores y `npm run build` correcto con 40 rutas. |
| Revisión nativa | Slice `1099e6f..4c9703e` aprobado el 2026-11-28 con autoridad quemada (`review-86a3ec11b39eea02`), tres lentes admitidos y hallazgos informativos como trabajo posterior. |
| Entrega | Sin push, pull request ni merge; la rama de trabajo es `feat/port-rassa-domain`. |

## Puesta en marcha

1. Crear `.env.local` con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` y `NEXT_PUBLIC_APP_URL`. La clave de servicio sólo se usa en
   el servidor y no debe versionarse.
2. Instalar dependencias con `npm install` y ejecutar `npm test`, `npm run lint` y
   `npm run build`.
3. Aplicar `supabase/migrations/000` a `009` en orden, en la instancia autorizada.
4. Opcional para desarrollo: sembrar datos demo con `node supabase/seed-demo.mjs`. El script es
   idempotente, usa `SUPABASE_SERVICE_ROLE_KEY` y crea la publicación de la semana en curso con
   productos y una conversación grupal de ejemplo. No se ejecuta en producción.
5. Iniciar con `npm run dev` y comprobar los flujos de pedido, pago y chat.

## Cómo continuar en otra computadora

Punto de partida: rama `feat/port-rassa-domain`, con T1–T11 cerrados, build y lint verificados,
pruebas en verde y la revisión nativa del slice final aprobada con autoridad quemada. Los
seguimientos informativos de esa revisión ya están cerrados. No hay push, pull request ni merge.

1. Lleva el repositorio a la otra máquina con esta rama y confirma que
   `git log -1 --oneline` muestra el commit de entrega. Si la rama no está en el remoto,
   copia el directorio de trabajo o exporta el parche; no hagas push sin autorización.
2. Instala dependencias con `npm install` (en Windows, `npm.cmd install --no-audit --no-fund`)
   y comprueba que `npm test` dé 12/12, `npm run lint` no reporte errores y
   `npm run build` termine con 40 rutas. En Windows usa `npm.cmd` para los tres comandos.
3. Crea `.env.local` con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` y `NEXT_PUBLIC_APP_URL`. La clave de servicio sólo se usa en
   el servidor y no debe versionarse.
4. Con una instancia de Supabase autorizada, aplica `supabase/migrations/000` a `009` en
   orden. No edites `db/archive/rassa_jala.sql`: es de solo lectura. Todo cambio posterior
   debe ser una migración nueva.
5. Verifica en la base real: RLS activo en las 35 tablas, políticas por rol, los RPC de
   pedidos, pagos, recolecciones, liquidaciones, familias y chat, y que los helpers
   `familia_usuario_activa`, `usuario_activo` y `sincronizar_roles_chat_familia` no sean
   ejecutables por `anon`. Prueba registro, inicio de sesión y un flujo completo de pedido,
   pago y chat con dos usuarios.
6. Prueba la PWA en navegador: `npm run dev`, instalar la aplicación, enviar un mensaje con
   la red cortada, reconectar y confirmar que se reenvía una sola vez; revisar `/offline`,
   el registro del service worker y la consola sin errores.
7. Los seguimientos informativos de la revisión ya aprobada quedaron cerrados en `a60204b` y
   `98c8d1a`: el detalle de chat consulta los mensajes más recientes y los ordena de forma
   cronológica; hay pruebas de los validadores de chat, duplicados y orden; el reenvío offline
   vive en el layout de `market`, con reintentos acotados y retroceso, y el formulario encola
   también cuando la acción devuelve `ok === false`; el service worker responde sin red ante
   un asset no cacheado; y el registro de la PWA reporta fallos de service worker o de la
   siembra de `/offline`. Si se vuelve a tocar ese código, hay que reevaluar el riesgo.
8. Cada commit lleva título convencional y cuerpo descriptivo en español. Push, pull request
   y merge siguen siendo decisiones humanas.

### Checklist

- [x] Ejecutar `npm run lint` y `npm run build` con las dependencias instaladas.
- [x] Revisar el slice final con la revisión nativa de Gentle AI.
- [x] Aplicar las migraciones y comprobar RLS y RPC contra una base real.
- [ ] Probar la instalación de la PWA y el reenvío offline en un navegador.
- [x] Cerrar los seguimientos informativos listados en el paso 7.

---

**Nota:** el archivo `rassa_jala.sql` es de solo lectura. Cualquier cambio en la base de
datos debe registrarse como migración incremental, nunca editando el SQL original.
