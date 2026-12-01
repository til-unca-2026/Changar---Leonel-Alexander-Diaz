# Introducción
ChangAr se organiza en una arquitectura web cliente-servidor apoyada en un backend como servicio. El frontend, desarrollado con React, Vite y Javascript, presenta las interfaces para clientes, trabajadores y administradores. Desde la interfaz, el SDK de Supabase permite interactuar con los servicios de autenticación, base de datos y almacenamiento.

PostgreSQL conserva la información relacional de la plataforma, mientras que las políticas RLS controlan el acceso a los registros. Supabase Storage administra las fotografías asociadas a solicitudes, portfolios y valoraciones. Finalmente, Supabase Realtime permite actualizar determinadas interfaces cuando se producen cambios relevantes en los datos.

Esta arquitectura reduce la infraestructura que debe desarrollar y mantener una sola persona, lo que resulta adecuado para el plazo de seis semanas. Al mismo tiempo, conserva la separación de responsabilidades entre presentación, datos, autenticación, autorización y archivos.



## Elección del Stack Tecnológico
Frontend: React.js + Vite.
Lenguaje: Javascript.
Backend y base de datos: Supabase + PostgreSQL.
Autenticación: Supabase Auth (incluye recuperación de contraseña por email).
Autorización: roles y políticas RLS, con distinción entre administrador y dueño (`es_superadmin`).
Archivos: Supabase Storage para fotos de perfiles, portfolio, solicitudes y evidencias.
Mapas: Leaflet + OpenStreetMap para la ubicación aproximada y el filtro por radio.
Actualizaciones en tiempo real: Supabase Realtime para notificaciones, con fallback por polling.
Despliegue: hosting web gratuito (Vercel/Netlify) con verificación de límites.


## Componentes del sistema
![Componentes](componentes.png)

## Diagrama de Arquitectura del Sistema
![Diagrama general](../diagramas%20de%20flujo/diagrama%20general%20v2.png)



# ESTRUCTURA DE LAS TABLAS

El modelo completo (DDL, tipos enumerados, índices, políticas RLS y RPCs) está en
[`05_Plan-Tecnico.md`](05_Plan-Tecnico.md). A continuación se resume el conjunto de tablas
por dominio:

- **Identidad y perfiles:** `perfiles` (incluye `rol`, `activo` y `es_superadmin`),
  `perfiles_trabajador`, `perfiles_cliente`, `perfil_contacto`, `marcas_advertencia` y
  `sanciones`.
- **Oficios y especialidades:** `oficios`, `trabajador_oficios`, `oficio_subareas` y
  `trabajador_subareas`.
- **Solicitudes y propuestas:** `solicitudes` (con `trabajador_destino_id` para las
  personales y coordenadas aproximadas), `solicitud_fotos` y `propuestas`.
- **Contrataciones:** `contrataciones`, `contratacion_evidencias` y
  `contratacion_evidencia_fotos`.
- **Reputación:** `valoraciones`, `valoracion_fotos` y `portfolio_fotos`.
- **Moderación y administración:** `reportes`, `notificaciones`, `invitaciones_admin` y
  `auditoria`.
- **Almacenamiento:** los archivos viven en Supabase Storage y las tablas guardan la ruta
  (`storage_path`); nunca se almacenan binarios en PostgreSQL.

Reglas generales:

- Cada perfil se vincula a una identidad de Supabase Auth mediante el mismo UUID.
- Cada usuario tiene un único rol en el MVP: cliente, trabajador o admin. El dueño de la
  app se marca con `es_superadmin`, no con un valor del enum.
- Un trabajador puede ofrecer varios oficios y subáreas; un oficio puede estar asociado a
  muchos trabajadores.
- El rol administrador no se asigna desde el registro público: se crea por invitación de un
  solo uso o por promoción manual del dueño.
- La separación entre `perfiles` y `perfiles_trabajador` permite agregar un rol dual en el
  futuro sin duplicar la identidad de la persona.

# MEJORAS INCORPORADAS AL MVP

Además del flujo original de publicación y postulación, se incorporaron mejoras acotadas
durante el desarrollo:

- **Solicitudes personales:** el cliente busca trabajadores y les envía una solicitud
  directa; el trabajador responde con su presupuesto y el cliente lo confirma o rechaza.
- **Subáreas (especialidades):** el trabajador propone especialidades dentro de sus oficios
  y el administrador las aprueba o rechaza.
- **Geolocalización acotada:** mapa con Leaflet/OpenStreetMap, coordenadas aproximadas y
  filtro por radio de cobertura, sin GPS preciso ni dirección postal.
- **Auditoría de actividad:** registro de altas, cambios y bajas; los administradores ven la
  actividad de clientes y trabajadores, y el dueño ve también la de los administradores.
- **Recuperación de contraseña:** email de recuperación y pantalla para definir una nueva
  contraseña.
- **Notificaciones en vivo:** centro de notificaciones con Realtime y fallback por polling.
- **Reputación bilateral y perfiles públicos:** valoraciones mutuas, advertencias por
  contratos reportados y visibilidad de antecedentes.






# DIAGRAMAS DE FLUJO
## Flujo 1: Registro, Selección de Rol y Configuración de Perfil

```mermaid
flowchart TD
    A([Inicio: Registro]) --> B[Ingresar Datos: Nombre y Teléfono]
    B --> C{Seleccionar Rol}
    
    C -->|Cliente| D[Crear Perfil de Cliente]
    D --> E([Pantalla Inicio / Publicar Solicitud])
    
    C -->|Trabajador| F[Crear Perfil de Trabajador]
    F --> G[Cargar Oficios, Experiencia y Fotos de Trabajos]
    G --> H([Pantalla Explorar Solicitudes])
```


## Flujo 2: Publicación, Postulación y Selección de Trabajo

```mermaid
flowchart TD
    subgraph Cliente
        A1([Crear Solicitud]) --> A2[Seleccionar Categoría, Detalle, Presupuesto Máx. y Foto]
        A2 --> A3[Publicar Solicitud]
        A3 --> A4[Recibir Propuestas de Trabajadores]
        A4 --> A5{Evaluar Propuestas y Perfiles}
        A5 --> A6[Aceptar Propuesta Seleccionada]
    end

    subgraph Trabajador
        B1([Explorar Solicitudes]) --> B2[Seleccionar Solicitud de Interés]
        B2 --> B3[Redactar Mensaje y Enviar Presupuesto Estimado]
        B3 --> B4[Aguardar Selección del Cliente]
    end

    A3 -. Aparece en feed .-> B1
    B3 -. Notifica / Envía propuesta .-> A4
    A6 --> C([Trabajo Contratado en Curso])
```


## Flujo 3: Finalización y Reputación Mutua

```mermaid
flowchart TD
    A([Trabajo Finalizado]) --> B[Notificar Fin del Servicio]
    
    B --> C1[Cliente Califica: Estrellas + Reseña]
    B --> C2[Trabajador Califica: Estrellas + Reseña]
    
    C1 --> D[Enviar Calificaciones]
    C2 --> D
    
    D --> E[Actualizar Promedio de Estrellas y Perfiles]
    E --> F([Fin del Proceso])
```


## Flujo 4: Panel del Administrador

```mermaid
flowchart TD
    A([Login Admin]) --> B[Dashboard Principal]
    
    B --> C{Seleccionar Acción}
    
    C -->|Métricas| D[Visualizar Estadísticas: Registros, Solicitudes, Contrataciones]
    C -->|Gestionar Usuarios| E[Listar Usuarios / Bloquear o Desbloquear]
    C -->|Reportes| F[Revisar Denuncias / Moderar Contenido o Reseñas]
    C -->|Oficios y subáreas| G[Aprobar, Rechazar o Fusionar]
    C -->|Actividad| H[Consultar Auditoría de Usuarios]
```


## Flujo 5: Contratación Directa (Solicitud Personal)

```mermaid
flowchart TD
    A([Cliente explora trabajadores]) --> B[Filtrar por oficio, zona, reputación y radio]
    B --> C[Enviar solicitud personal al trabajador]
    C --> D{El trabajador responde}
    D -->|Rechaza| E([Solicitud rechazada])
    D -->|Acepta con presupuesto| F[Propuesta enviada al cliente]
    F --> G{El cliente decide}
    G -->|Rechaza| E
    G -->|Confirma| H([Contratación creada])
```

Los diagramas también están disponibles como imágenes en `../diagramas de flujo/`, incluido
`Flujo 5  Contratación Directa.png`.
