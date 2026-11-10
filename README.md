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

Los roles se derivan del esquema existente (tabla `roles` y relaciones asociadas). La
definición final de permisos deberá validarse contra el esquema antes de implementarse.

| Tipo de usuario | Funciones previstas |
| --- | --- |
| **Administrador** | Gestiona catálogos (categorías, unidades, municipios, localidades), usuarios, roles y estados del pedido. Supervisa publicaciones, cortes y liquidaciones. |
| **Productor / Agricultor** | Registra y mantiene sus productos, participa en la publicación semanal, consulta pedidos que le corresponden, registra recolecciones y consulta sus liquidaciones. |
| **Vendedor** | Atiende pedidos, da seguimiento a su estado, coordina la entrega y funge como enlace con los clientes. |
| **Cliente** | Consulta la publicación semanal, realiza pedidos dentro de los límites que le correspondan, registra pagos y consulta su historial. Puede formar parte de una familia o grupo con límites compartidos. |
| **Usuario de familia / grupo** | Integrante de una familia o grupo con límites de compra asociados, según las tablas `familia`, `familia_usuario` y `limite_cliente`. |

> Los permisos concretos por rol se documentarán como decisiones de arquitectura antes de
> implementar la autorización.

## Tecnologías previstas

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js (App Router) |
| Lenguaje | TypeScript |
| Estilos | Tailwind CSS |
| Componentes | shadcn/ui |
| Base de datos | PostgreSQL en Supabase |
| Autenticación | Supabase Auth |
| Almacenamiento de archivos | Supabase Storage |
| Seguridad de datos | Row Level Security (RLS) |
| Persistencia offline | IndexedDB |
| Distribución | PWA (escritorio y móvil) |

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

## Estructura inicial del repositorio

Estado actual:

```
rassa_jala/
├── .git/
├── db/
│   └── archive/
│       └── rassa_jala.sql   # SQL original (solo lectura, no modificar)
├── public/
├── src/
│   └── app/
│       ├── favicon.ico
│       ├── globals.css
│       ├── layout.tsx
│       └── page.tsx
├── .gitignore
├── AGENTS.md
├── eslint.config.mjs
├── next-env.d.ts
├── next.config.ts
├── package.json
├── package-lock.json
├── README.md
└── tsconfig.json
```

Estructura prevista (carpetas aún no creadas):

```
rassa_jala/
├── src/
│   ├── app/                  # Rutas y layouts del App Router
│   ├── components/           # Componentes reutilizables (UI y dominio)
│   ├── lib/                  # Utilidades, clientes de Supabase, validaciones
│   └── types/                # Tipos TypeScript del dominio
├── supabase/
│   └── migrations/           # Migraciones incrementales
└── docs/                     # Decisiones de arquitectura y documentación
```

## Estado actual del desarrollo

- Repositorio creado y conectado a `origin` (`Joldi234/rassa_jala`).
- **Sin commits todavía**.
- Documentación base creada: `README.md`, `AGENTS.md`, `.gitignore`.
- Copia del esquema PostgreSQL en `db/archive/rassa_jala.sql` (idéntica al original,
  SHA-256 `EC07D89B…12AC13`, 1,118 líneas, 50,390 bytes).
- **Next.js inicializado** (App Router, TypeScript, Tailwind CSS, ESLint, `src/`,
  alias `@/*`, gestor npm).
- Compilación de producción (`npm run build`) correcta.
- Supabase no está configurado; no existen migraciones.

## Próximas fases de implementación

1. **Fase 0 — Base documental y control de versiones**
   - Conservar el SQL original en `db/` sin modificarlo.
   - Primer commit y configuración de credenciales de Git.
2. **Fase 1 — Andamiaje de la aplicación**
   - Inicializar Next.js (App Router, TypeScript, Tailwind) y shadcn/ui.
   - Definir estructura de carpetas, convenciones y linting.
3. **Fase 2 — Base de datos en Supabase**
   - Importar el esquema existente sin rediseñarlo.
   - Auditar compatibilidad (usuarios, claves, secuencias, extensiones).
   - Documentar cada ajuste como migración incremental.
4. **Fase 3 — Autenticación y seguridad**
   - Integrar Supabase Auth y vincular usuarios con la tabla `usuario`.
   - Diseñar y aplicar políticas RLS por rol.
5. **Fase 4 — Módulos de negocio**
   - Catálogos, productos y publicación semanal.
   - Pedidos, pagos, mermas, recolección, cortes y liquidaciones.
   - Mensajería y documentos.
6. **Fase 5 — Offline y PWA**
   - Persistencia en IndexedDB, cola de sincronización y resolución de conflictos.
   - Manifiesto, service worker e instalación en escritorio y móvil.
7. **Fase 6 — Calidad y despliegue**
   - Pruebas, accesibilidad, rendimiento y despliegue.

---

**Nota:** el archivo `rassa_jala.sql` es de solo lectura. Cualquier cambio en la base de
datos debe registrarse como migración incremental, nunca editando el SQL original.
