# AGENTS.md — Reglas para agentes de programación

Este documento establece las reglas obligatorias para cualquier agente (humano o IA) que
trabaje en el repositorio **RASSA JALA**. Su incumplimiento se considera un defecto del
cambio.

## 1. Idioma e interfaz

- **Toda la interfaz de usuario debe estar en español de México (es-MX).**
- Textos, etiquetas, mensajes de error, validaciones, notificaciones, correos y contenido de
  ayuda deben redactarse en es-MX, con ortografía y acentuación correctas.
- Los idxentificadores del código (variables, funciones, tipos) se mantienen en inglés.
- La documentación del proyecto se escribe en español.

## 2. Lenguaje y tipado

- **Utilizar TypeScript** en todo el código de la aplicación.
- Evitar `any`; preferir tipos explícitos, uniones discriminadas y tipos derivados del esquema.
- Mantener el modo estricto de TypeScript habilitado.

## 3. Arquitectura Next.js

- **Respetar la arquitectura de Next.js App Router** (`app/`, layouts, rutas anidadas,
  Server Components, Server Actions y Route Handlers).
- No introducir patrones del Pages Router.
- Mantener los componentes de servidor como opción por defecto y usar `"use client"` solo
  cuando sea estrictamente necesario.

## 4. Componentes y responsabilidades

- **Utilizar componentes reutilizables**, pequeños y con una única responsabilidad.
- Priorizar componentes de shadcn/ui antes de crear primitivas nuevas.
- **Mantener separación de responsabilidades:** interfaz, lógica de negocio, acceso a datos y
  validación no deben mezclarse en un mismo módulo.
- No duplicar lógica: extraer utilidades y componentes compartidos.

## 5. Seguridad

- **Aplicar buenas prácticas de seguridad** en todo el código.
- Validar y sanear todas las entradas, tanto en cliente como en servidor.
- No confiar en datos provenientes del navegador.
- **No exponer claves privadas ni credenciales.**
  - Las claves secretas (`service_role`, secretos de servidor) solo pueden usarse en el servidor.
  - Nunca incluir secretos en el repositorio, en el cliente ni en variables públicas.
  - Usar `.env.local` para desarrollo y gestores de secretos en producción.
  - Versionar únicamente archivos de ejemplo (`.env.example`) sin valores reales.
- **Utilizar Supabase desde el servidor cuando corresponda:** operaciones privilegiadas,
  acceso con `service_role`, lógica sensible y tareas administrativas.
- **Aplicar RLS para proteger los datos:**
  - RLS habilitado en todas las tablas expuestas.
  - Políticas explícitas por operación y por rol; nunca políticas permisivas por defecto.
  - Denegar por defecto y conceder lo mínimo necesario.

## 6. Funcionamiento offline

- **Mantener compatibilidad con funcionamiento offline** en todas las funcionalidades que lo
  requieran.
- Las operaciones deben poder encolarse localmente (IndexedDB) y sincronizarse al recuperar
  la conexión.
- Diseñar para idempotencia y resolución de conflictos; documentar la estrategia elegida.
- La PWA debe degradar de forma controlada cuando no haya red.

## 7. Base de datos

- **No modificar el SQL original** (`rassa_jala.sql` ni sus copias). Es de solo lectura.
- **Toda modificación futura de la base de datos debe documentarse mediante migraciones
  incrementales** en `supabase/migrations/`, con nombre ordenado y descripción clara.
- **No inventar tablas, columnas ni relaciones sin revisar primero el esquema existente.**
  Antes de proponer un cambio, verificar el esquema real y justificarlo.
- No eliminar ni renombrar elementos del esquema existente sin una migración explícita,
  reversible y documentada.
- Mantener la compatibilidad con los datos y procesos ya existentes.

## 8. Documentación

- **Documentar las decisiones arquitectónicas importantes** (ADR o documento equivalente en
  `docs/`), incluyendo contexto, decisión, alternativas y consecuencias.
- Actualizar `README.md` cuando cambien la estructura, el estado o los procesos del proyecto.
- Los cambios que afecten el esquema deben quedar reflejados en la documentación y en las
  migraciones.

## 9. Control de versiones

- **Los mensajes de commit deben estar en español.**
- Usar mensajes claros y descriptivos, preferentemente con formato convencional
  (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
- No incluir secretos, credenciales ni archivos generados en los commits.
- No reescribir el historial compartido sin coordinación.

## 10. Restricciones operativas

- No ejecutar acciones destructivas sobre el repositorio, la base de datos o archivos
  existentes sin confirmación.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
