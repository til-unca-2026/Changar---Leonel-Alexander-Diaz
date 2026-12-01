# ChangAr

Plataforma web que conecta clientes con trabajadores independientes (plomeros,
electricistas, herreros y otros oficios), con perfiles, publicaciones de servicio y
un sistema de reputación basado en trabajos realizados y valoraciones.

## Documentación

- [`docs/01_Introduccion.md`](docs/01_Introduccion.md) — problema, contexto y motivación.
- [`docs/02_Objetivos.md`](docs/02_Objetivos.md) — objetivo general y objetivos específicos.
- [`docs/03_Alcance.md`](docs/03_Alcance.md) — qué incluye el MVP y qué queda afuera.
- [`docs/04_Metodologia.md`](docs/04_Metodologia.md) — arquitectura, stack y flujos.
- [`docs/05_Plan-Tecnico.md`](docs/05_Plan-Tecnico.md) — modelo de datos, RLS, RPCs y reglas de negocio.
- `docs/tf/TF-ChangAr.html` y `docs/TF-ChangAr.pdf` — Trabajo Final compilado.
- `mockups/` y `diagramas de flujo/` — diseños de pantallas y flujos del sistema.

## Estado actual

- **Identidad y perfiles en Supabase**: registro, login y cierre de sesión reales; perfil
  del trabajador (oficios, avatar, portfolio) y perfil del cliente (zona y descripción).
- **Solicitudes y propuestas en Supabase**: el cliente publica solicitudes con fotos, el
  trabajador explora el feed, se postula y el cliente ve las propuestas recibidas.
- **Contrataciones**: el cliente acepta una propuesta (se rechazan las demás), el servicio
  se cierra con **doble confirmación** de fin, se puede cancelar mientras está en curso y,
  ante un desacuerdo, se puede **reportar el contrato** (reporte + descargo, una vez cada
  parte) como antecedente público.
- **Perfiles públicos y advertencias**: cada usuario tiene un perfil público con su
  información, su **reputación** (promedio + distribución) y su **historial**: valoraciones
  recibidas, contratos cancelados y contratos reportados (con fotos). Un triángulo de
  advertencia ⚠ señala una valoración baja o un contrato reportado, y un "!" rojo cuando
  hay 2+ reportes. En las propuestas, el cliente ve además miniaturas de los trabajos
  previos del postulante.
- **Valoraciones y reputación**: valoración mutua (1-5 + comentario + fotos) al completar
  una contratación; promedio y distribución visibles en perfiles y listados.
- **Panel de administración**: métricas con filtro por período, moderación de oficios
  (aprobar, rechazar y fusionar duplicados), gestión de usuarios (marcas de advertencia
  privadas, ban temporal/permanente, cambio de rol) y reportes de perfiles y contratos
  reportados (con resolución a favor de una parte).
- **Bloqueo real de cuentas**: las sanciones se aplican en base de datos y se sincronizan
  con Supabase Auth mediante la Edge Function `admin-bloquear-usuario` (ban temporal o
  permanente). El login y la sesión activa rechazan cuentas inhabilitadas, y un trigger de
  guarda impide escrituras mientras el token siga vigente.
- **Dueño de la app y administradores**: una cuenta `es_superadmin` (el dueño) es la
  única que puede crear cuentas de administrador, mediante links de invitación de un solo
  uso. El dueño es intocable y los demás administradores no pueden generar administradores.
- **Notificaciones in-app y Realtime**: avisos por propuestas, contrataciones, valoraciones,
  oficios, subáreas, reportes y solicitudes personales, con centro de notificaciones, badge
  en el header, actualización en vivo por Supabase Realtime y fallback por polling cuando la
  conexión Realtime no está disponible.
- **Exploración de perfiles y solicitudes personales**: el cliente busca trabajadores con
  perfil completo (por texto, oficio, zona, reputación y radio de cobertura) y les envía una
  solicitud directa. El trabajador la acepta enviando su presupuesto o la rechaza; si la
  acepta, el cliente debe confirmar o rechazar ese presupuesto antes de que se cree la
  contratación.
- **Recuperación de contraseña**: flujo "olvidé mi contraseña" con email de recuperación y pantalla para definir una nueva contraseña.
- **Subáreas (especialidades)**: cada oficio puede tener subáreas; el trabajador las propone
  y el administrador las aprueba o rechaza. El trabajador solo puede asociarse a subáreas de
  oficios que ya declaró, y son opcionales para completar el perfil.
- **Geolocalización acotada**: mapa con Leaflet/OpenStreetMap, coordenadas aproximadas de la
  zona (redondeadas) y filtro de trabajadores por radio de cobertura (1-100 km). No se usa
  GPS preciso ni direcciones postales.
- **Auditoría de actividad**: se registra un evento por cada alta, cambio o baja en las
  tablas de negocio. Los administradores ven la actividad de clientes y trabajadores; el
  dueño (`es_superadmin`) ve además la de los administradores.
- **Próxima etapa**: despliegue y verificación en producción:
  - publicar el frontend (Vercel/Netlify) con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`;
  - `npx supabase db push` contra el proyecto alojado;
  - `npx supabase functions deploy admin-bloquear-usuario`;
  - configurar Auth (Site URL, redirect de `/restablecer`, SMTP y template de recuperación);
  - verificar Realtime y Storage, y promover a mano la cuenta dueño (`es_superadmin`).

## Configuración

1. Copiá `.env.example` a `.env.local` y completá:

   ```env
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```

2. Aplicá las migraciones de base:

   ```bash
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

Para levantar un entorno local con datos de arranque (catálogo de oficios y un
usuario dueño `owner@changar.local` / `changar1234`):

```bash
npx supabase start
npx supabase db reset
```

El seed es `supabase/seed.sql` (el que declara `config.toml` en `[db.seed]`).

### Operaciones de base de datos

El password de la base y el project ref viven en `.env.local` (gitignored), con
nombres sin prefijo `VITE_` para que Vite no los meta en el bundle del cliente.
Para aplicar migraciones contra el proyecto alojado:

```bash
$env:SUPABASE_DB_PASSWORD = (Get-Content .env.local | Where-Object { $_ -match '^SUPABASE_DB_PASSWORD=' }) -replace '^SUPABASE_DB_PASSWORD=', ''
npx supabase link --project-ref faoksfvrvbomttngwiqg
npx supabase db push
```

> Si usás el flag `--password`, escapá los caracteres especiales (`#`, `!`): en
> PowerShell se manglinguean y el login falla con `password authentication failed`.
> Pasarlo por variable de entorno es lo seguro.

### Edge Functions

El bloqueo real de cuentas usa la función `admin-bloquear-usuario`. Después de vincular
el proyecto, desplegala con:

```bash
npx supabase functions deploy admin-bloquear-usuario
```

La función usa `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`, que
Supabase inyecta automáticamente en el runtime.

### Recuperación de contraseña

El flujo usa `resetPasswordForEmail` de Supabase Auth y redirige a `/restablecer`.

**Local (`supabase start`):**

- `supabase/config.toml` ya apunta `site_url` a `http://localhost:5173` e incluye
  `http://localhost:5173/**` en `additional_redirect_urls`.
- El template del correo está en `supabase/templates/recovery.html`.
- Los correos no salen a internet: se ven en Inbucket, normalmente en
  `http://localhost:54324`.

**Proyecto alojado (Supabase Dashboard):**

1. Authentication → URL Configuration: configurar **Site URL** con la URL pública de la app
   y agregar `https://tu-dominio/restablecer` (o un wildcard del dominio) en **Redirect URLs**.
2. Authentication → Email Templates → Reset Password: pegar/adaptar el contenido de
   `supabase/templates/recovery.html` y revisar el asunto.
3. Authentication → SMTP Settings: configurar un SMTP propio (Resend, Brevo, etc.). El
   servicio integrado de Supabase es limitado y puede caer en spam.
4. Si usás previews de Vercel, agregá sus URLs a Redirect URLs o probá la recuperación
   sobre el dominio estable.

### Realtime

Las notificaciones se actualizan en vivo con Supabase Realtime (`postgres_changes`) y tienen
fallback por polling cada 60 s cuando la pestaña está visible.

- La migración `20261129130000_realtime_notificaciones.sql` agrega `notificaciones` a la
  publicación `supabase_realtime` y configura `REPLICA IDENTITY FULL`.
- En local, `supabase start` lo habilita con `[realtime] enabled = true`.
- En el proyecto alojado, después de `db push` verificá en Database → Replication que
  `notificaciones` esté en la publicación `supabase_realtime`.
- El plan gratuito de Supabase tiene límites de conexiones/mensajes Realtime; para el MVP
  el volumen esperado es bajo, pero conviene monitorearlo antes de escalar.

### Crear el primer administrador (dueño)

El registro público no permite los roles `admin` ni de dueño: el trigger de alta
rechaza esos valores y ninguna RPC acepta crear un dueño. La primera cuenta de
administración se promueve a mano desde el SQL Editor de Supabase.

1. Registrate en la app (`/registro`) con el email que vas a usar como dueño.
2. Promové la cuenta:

   ```sql
   update perfiles
      set rol = 'admin',
          es_superadmin = true
    where email = 'tu-email@ejemplo.com';
   ```

3. Recargá la app (o volvé a iniciar sesión) para que tome el rol nuevo.

`es_superadmin` marca al dueño de la app: es un administrador con la prerrogativa
extra de gestionar cuentas de administrador. La marca es un booleano y no un valor
del enum `rol_usuario` a propósito, así que **no existe ninguna RPC que pueda
asignarla**: crearla es una decisión manual del dueño.

### Gestionar administradores

Desde el panel de administración, la sección **Crear administrador** (solo visible
para el dueño) genera un link de invitación de un solo uso:

1. Completás email, nombre y apellido de la persona a invitar.
2. Copiás el link y se lo compartís por el canal que quieras.
3. La persona se registra con ese link, elige su propia contraseña y entra
   directo al panel.

El link vence a los 7 días y se invalida al usarse. La persona invitada **nunca ve
una contraseña que le haya generado el dueño**: cada administrador elige la suya.
Desde esa misma sección se cancelan las invitaciones pendientes.

Detalles de seguridad del diseño:

- El **token es el único factor**: la invitación se busca por token y nunca por
  email, porque el proyecto no exige confirmar el email y cualquiera puede
  registrarse con cualquier dirección.
- El dueño es **intocable**: ninguna RPC de administración lo marca, lo suspende
  ni lo degrada.
- **Solo el dueño da o quita el rol `admin`**. Los demás administradores
  moderan oficios, reportes y sanciones, pero no gestionan cuentas.
- La tabla de invitaciones queda como registro de qué administrador creó cada
  cuenta.

## Requisitos

- Node.js 20 o superior
- npm

## Puesta en marcha

```bash
npm install
npm run dev
```

La app queda disponible en `http://localhost:5173`.

### Otros comandos

```bash
npm run build     # build de producción en dist/
npm run preview   # sirve el build de producción
```

## Estructura

```
src/
├─ components/
│  ├─ ui/         # Button, Input, Select, Textarea, Card, Badge, Spinner, Toast,
│  │              #   FileDrop, Logo, Avatar, Modal, ConfirmarAccion
│  ├─ layout/     # AppLayout, RoleGuard, UserMenu
│  ├─ mapa/       # MapaUbicacion (Leaflet + OpenStreetMap)
│  └─ *.jsx       # InsigniaReputacion, PortfolioMini, ReputacionResumen, TelefonoContacto
├─ context/       # AuthContext, NotificacionesContext
├─ features/
│  ├─ auth/       # Login, Registro, Recuperar, Restablecer, OnboardingTrabajador,
│  │              #   Perfil (Mi cuenta)
│  ├─ cliente/    # Dashboard, MisSolicitudes, NuevaSolicitud, DetalleSolicitud,
│  │              #   Explorar, TarjetaSolicitud, TarjetaProfesional
│  ├─ trabajador/ # Dashboard, Explorar, DetalleSolicitud, MisPropuestas, TarjetaPropuesta,
│  │              #   Perfil, PerfilTrabajador, OficioSelector, AvatarUploader, Portfolio,
│  │              #   TarjetaOferta, SolicitudesPersonales, BannerCliente
│  ├─ contrataciones/ # ListaContrataciones, DetalleContratacion, TarjetaContratacion, Bitacora
│  ├─ notificaciones/ # CentroNotificaciones
│  ├─ oficios/        # OficioPicker (selector de oficios y subáreas)
│  ├─ perfiles/       # PublicProfile (perfil público con reputación y reportes)
│  └─ admin/          # Dashboard (métricas + filtro), Oficios, Usuarios, Reportes,
│                     #   Actividad, Explorar
├─ hooks/         # useSolicitudes, useReputacion
└─ lib/
   ├─ data/       # repositorios Supabase: auth, perfiles, perfilCliente, perfilTrabajador,
   │              #   oficios, subareas, solicitudes, propuestas, contrataciones,
   │              #   valoraciones, portfolio, notificaciones, auditoria, admin,
   │              #   invitaciones + almacenamiento (Storage)
   ├─ supabase.js # cliente de Supabase
   ├─ errores.js  # mapeo de códigos de error a mensajes
   ├─ format.js   # moneda ARS y fechas
   ├─ perfil.js   # regla de completitud del perfil
   ├─ reputacion.js # promedio, distribución e insignias
   ├─ geo.js      # redondeo de coordenadas y cálculo de distancias
   ├─ contacto.js # datos de contacto visibles según la contratación
   ├─ cuentas.js  # estado de cuenta (activa, suspendida, bloqueada)
   ├─ notificaciones.js # textos y destinos por tipo de notificación
   └─ texto.js    # normalización y similitud (oficios)
```

Los repositorios devuelven promesas y aíslan la UI del origen de los datos. Toda la
persistencia (incluidas las imágenes de avatar, portfolio y solicitudes) va contra Supabase.
