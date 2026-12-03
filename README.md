# RIM — Sistema de Gestión y Control de la Red Interna

**Proyecto de Tesis · Dirección Territorial Pinar del Río**

Sistema web integral para inventariar, monitorear y controlar la infraestructura de red de los 11 municipios de la provincia: topología jerárquica georreferenciada, monitoreo de salud en tiempo real, notificaciones por prioridad, acceso remoto auditado, respaldos automáticos y analítica de disponibilidad. Opera **100 % offline** (librerías y cartografía locales, SMTP interno).

---

## 1. Características principales

- **Mapa provincial (GeoMapa):** vista de los 11 municipios sobre cartografía real offline, con enlaces inter-municipio y estado agregado por municipio.
- **Editor de topología por municipio:** lienzo jerárquico (Unidad › Edificio › Local › Sub-local) sobre el fondo geográfico del municipio; equipos de red, servicios y PCs; conexiones FO/Ethernet con puertos y curvas ajustables.
- **Monitoreo de salud:** ping/SSH con confirmación de caídas, supresión de alertas repetidas y reintentos; estados `online / offline / degradado / desconocido`.
- **Notificaciones por prioridad** (correo/SMS) con contactos configurables y registro de avisos.
- **Acceso remoto:** terminal SSH embebida (WebSocket → ssh2), Admin Web y Telnet, con auditoría de sesiones.
- **Respaldos:** configuraciones de switches por SSH (semanal) y `pg_dump` diario con rotación.
- **Oracle ASM:** monitoreo de diskgroups por SSH con umbral de alerta y anti-spam.
- **Analítica:** tendencia de disponibilidad, MTTR/MTBF, top de equipos problemáticos y heatmap de caídas (día × hora).
- **Exportación de inventario:** Excel (`.xlsx`), Oracle SQL*Loader (`.dat` + `.ctl`) y SQL (`INSERT`).
- **Roles:** `superadmin`, `admin`, `operador` (solo lectura), aplicados en backend y UI.

---

## 2. Arquitectura

```
┌────────────────────────────────────────────────────────────┐
│ FRONTEND (navegador, JS ES5 + CSS)                          │
│  Leaflet 1.9.4 + tiles offline · xterm.js · Chart.js       │
│  SheetJS (export) · Socket.IO client                       │
├────────────────────────────────────────────────────────────┤
│ BACKEND (Node.js + Express + TypeScript)                    │
│  API REST por sesiones · Socket.IO (proxy SSH) · ssh2      │
│  nodemailer (SMTP) · pg · compression                      │
├────────────────────────────────────────────────────────────┤
│ PostgreSQL                                                  │
│  topología · usuarios · historial · auditoría · configs    │
│  avisos · contactos · conexiones_globales · capa geo       │
└────────────────────────────────────────────────────────────┘
```

Patrón cliente-servidor de 3 capas. El frontend consume una API REST protegida por sesiones; el backend orquesta monitoreo, notificaciones, respaldos y persistencia.

---

## 3. Stack tecnológico

| Capa | Tecnología | Nota |
|---|---|---|
| Backend | Node.js + Express 5 + TypeScript (tsx) | I/O asíncrono, tipado |
| BD | PostgreSQL (`pg`) | Esquema jerárquico + transacciones |
| Mapa | Leaflet 1.9.4 local + tiles PNG offline | Sin CDN ni internet |
| Terminal | xterm.js + Socket.IO 2 + ssh2 | SSH en navegador |
| Gráficos | Chart.js | Dashboard y analítica |
| Export | SheetJS (xlsx) | + SQL*Loader / SQL plano |
| Correo | nodemailer (SMTP Zimbra) | Interno |
| Auth | express-session + bcrypt | Roles y anti fuerza bruta |
| Compresión | compression | Respuestas gzip |
| Compatibilidad | Chrome 109+ / Firefox 115 ESR+ | Frontend en estilo ES5 |

---

## 4. Vistas y navegación

| Vista | Ruta | Propósito |
|---|---|---|
| Login | `/` | Autenticación |
| GeoMapa provincial | `/private/geomapa.html` | Municipios + enlaces inter-municipio |
| Editor de municipio | `/private/topologia.html?municipio=…` | Topología interna con fondo geo |
| Panel administrativo | `/private/admin.html` | Equipos, dashboard, notificaciones, avisos, usuarios, auditoría, configs, ASM, backups, analítica |
| Mapa clásico | `/private/mapa.html` | *Legacy:* redirige al GeoMapa |

Flujo: login → GeoMapa → clic en municipio → editor de topología → (doble clic en contenedor) niveles internos. El panel admin es transversal.

---

## 5. Roles y permisos

| Capacidad | operador | admin | superadmin |
|---|:--:|:--:|:--:|
| Consultar mapa / topología / estados / panel | ✅ | ✅ | ✅ |
| Editar topología y conexiones | ❌ | ✅ | ✅ |
| Acceso remoto (SSH/Web/Telnet) | ❌ | ✅ | ✅ |
| Gestionar contactos / avisos | ❌ | ✅ | ✅ |
| Gestión de usuarios | ❌ | ❌ | ✅ |
| Backups de BD y configuración crítica | ❌ | ❌ | ✅ |

La autorización se aplica con middleware `requiereRol` en cada ruta sensible (no solo en la UI).

---

## 6. Estructura del repositorio

```
Backend/
  server.ts                  # Entry: rutas, sesiones, seguridad, arranque
  db/db.ts                   # Pool pg + esquema + topología + usuarios + configs
  db/geo.ts                  # Capa geográfica (geo_objetos / geo_enlaces)
  geoApi.ts                  # Rutas /api/geo/*
  healthTests/monitor.ts     # Ciclo de monitoreo y estados
  healthTests/notificador.ts # Enrutado de alertas por prioridad
  sshProxy.ts                # Proxy WebSocket → ssh2
  backupConfigs.ts           # Backup semanal de configs por SSH
  backupBD.ts                # pg_dump diario + rotación
  oracleAsm.ts               # Monitoreo de diskgroups ASM
  estadisticasAvanzadas.ts   # MTTR / MTBF / tendencia / heatmap
  historialBD.ts             # Lectura/escritura de historial_estados
  EmailService/email.ts      # SMTP Zimbra
Fronted/
  public/                    # Login (index.html, main.js, style.css)
  private/
    geomapa.html / topologia.html / admin.html / operador.html / superadmin.html
    Javascripts/
      geomapa.js             # Vista provincial
      topologia.js           # Cargador de módulos del editor
      topo/00-nucleo.js … 10-main.js   # Editor modular
      panel.js               # Panel administrativo
    Styles/                  # geomapa.css / topologia.css / admin.css …
    libs/                    # leaflet/, xterm*, chart.min.js, xlsx, socket.io.slim, polyfills
    tiles/                   # Cartografía offline (zooms 9–14)
    geo/municipios.geojson   # Polígonos municipales
descargar_tiles.js           # Descarga de tiles para uso offline
preparar-paquete.bat         # Empaqueta producción autocontenida
instalar-servidor.bat        # Instala en VM Windows (BD + servicio + firewall)
PAQUETE_RIM/                 # Artefactos de despliegue
```

---

## 7. Requisitos

- Node.js 18+ (recomendado 20 LTS).
- PostgreSQL 14+ (probado hasta 18).
- Navegador: Chrome 109+ o Firefox 115 ESR+.
- Red interna con alcance a los equipos monitoreados y al SMTP.

---

## 8. Instalación y configuración

```bash
npm install
```

Crea un `.env` en la raíz (no se versiona). Variables reconocidas:

```ini
# Servidor
PORT=2054
SESSION_SECRET=cambia-esto-por-un-secreto-largo

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_USER=rim
DB_PASS=rim123
DB_NAME=rim

# SMTP (Zimbra)
SMTP_HOST=mail.das.pdr
SMTP_PORT=465
SMTP_USER=no-reply@das.pdr
SMTP_PASS=tu_contraseña
ALERTAS_CORREO=admin@das.pdr

# Oracle ASM (opcional)
ASM_SERVIDORES=host1,host2
ASM_SSH_USER=oracle
ASM_SSH_PASS=tu_contraseña
ASM_SCRIPT_PATH=./asmfree
ASM_UMBRAL=80
ASM_INTERVALO_MIN=30
```

El esquema y los usuarios iniciales se crean solos al arrancar (`initDB` + `migrarUsuariosIniciales`).

**Usuarios iniciales (cámbialos en producción):**

| Usuario | Contraseña | Rol |
|---|---|---|
| `Tenebris` | `123456` | superadmin |
| `admin` | `admin123` | admin |
| `operador` | `op123` | operador |

---

## 9. Ejecución

**Desarrollo:**
```bash
npm run dev      # tsx Backend/server.ts
```

**Producción (VM Windows offline):**
1. `preparar-paquete.bat` → genera `PAQUETE_RIM` autocontenido (Node portable + proyecto + dependencias).
2. Copia el paquete a la VM y ejecuta `instalar-servidor.bat` (PostgreSQL silencioso, BD creada, servicio de arranque automático, regla de firewall).
3. Alternativa con pm2: `pm2 start "npm run dev" --name rim` + `pm2 save`.

El servicio escucha en `PORT` (por defecto **2054**).

---

## 10. Cartografía offline

Los tiles no se versionan completos en el repo. Para generarlos en un equipo con internet:

```bash
node descargar_tiles.js
```

Coloca el resultado en `Fronted/private/tiles/{z}/{x}/{y}.png` (zooms 9–14). Sin tiles, el mapa muestra fondo neutro pero la topología y los polígonos siguen funcionando.

---

## 11. Esquema de base de datos

| Tabla | Propósito |
|---|---|
| `usuarios` | Cuentas (bcrypt, roles, activo) |
| `municipios` | Los 11 municipios |
| `unidades` / `edificios` / `locales` | Jerarquía física (FK en cascada, sub-locales autoreferenciados) |
| `equipos` | Switches/modems/transceivers con ficha técnica y puertos |
| `servicios` / `pcs` | Servicios y equipos de usuario |
| `conexiones` | Enlaces internos FO/Ethernet con puertos |
| `conexiones_globales` | Enlaces inter-municipio |
| `historial_estados` | Eventos de estado para analítica |
| `contactos_notificacion` / `avisos_enviados` | Notificaciones |
| `auditoria_ssh` | Sesiones SSH |
| `configs_switch` | Respaldos de configuraciones |
| `geo_objetos` / `geo_enlaces` | Capa geográfica (posiciones, locks, curvas) |

**Índices recomendados** (analítica sobre historial grande):

```sql
CREATE INDEX IF NOT EXISTS idx_historial_t ON historial_estados (t);
CREATE INDEX IF NOT EXISTS idx_historial_equipo_t ON historial_estados (equipo_id, t);
ANALYZE historial_estados;
```

> `historial_estados` admite esquema legacy (`recurso_id`, `t`, `ok`, `ms`) y nuevo (`equipo_id`, `estado`, `latencia_ms`, `fecha`). `historialBD.ts` detecta las columnas en runtime y prefiere el tiempo real `t`; nunca estampes `fecha` con `now()` sobre datos legacy.

---

## 12. API REST (resumen)

- **Sesión:** `POST /api/login`, `POST /api/logout`, `GET /api/sesion`, `POST /api/cambiar-password`.
- **Topología:** `GET/PUT /api/topologia/db/:id`, `GET /api/municipios`, `POST /api/topologia` (monitor).
- **Conexiones globales:** `GET/POST /api/topologia/conexiones-globales`, `DELETE …/:id`, `GET /api/topologia/conexiones-equipo/:id`.
- **Capa geo:** `GET /api/geo/capa`, `PUT /api/geo/objeto/:id`, `PUT /api/geo/enlace/:id`, `POST /api/geo/migrar`, `GET /api/geo/estado`.
- **Monitor:** `GET /api/estados`.
- **Panel:** `/api/admin/equipos`, `/estadisticas`, `/estadisticas-avanzadas`, `/usuarios`, `/contactos`, `/avisos`, `/auditoria`, `/configs`, `/oracle-asm`, `/backups-bd`, `/backup-bd`, `/inventario-fisico`, `/probar-correo`.

Todas las rutas sensibles exigen sesión y rol; las consultas usan parámetros (`$1…`) contra inyección SQL.

---

## 13. Monitoreo y notificaciones

- Ciclo principal periódico; confirmación de caídas con reintentos y supresión de alertas repetidas.
- Detección indirecta: si todos los equipos tras un switch caen, se marca el switch.
- Prioridades y canales:

| Prioridad | Correo | SMS |
|---|:--:|:--:|
| alta | ✅ | ✅ |
| media | ✅ | ❌ |
| baja | ❌ | ❌ |

- `prioridad_minima` del contacto filtra qué alertas recibe (`baja` = todas, `media` = media+alta, `alta` = solo alta).
- Cada aviso queda en `avisos_enviados`.

---

## 14. Acceso remoto y auditoría

- Terminal SSH embebida vía proxy WebSocket → `ssh2`; copiar/pegar con fallback.
- Admin Web (HTTP/HTTPS, puerto opcional) y Telnet (comando copiable).
- Cada sesión SSH se registra en `auditoria_ssh` (usuario sistema, usuario SSH, equipo, IP, inicio, fin).

---

## 15. Respaldos y Oracle ASM

- **Configs:** backup semanal por SSH (`display current-configuration` / `show running-config`), visor y descarga en panel.
- **BD:** `pg_dump` diario (02:00) con rotación de 7 días; descarga desde panel.
- **ASM:** ejecuta `asmfree` por SSH en los servidores configurados; alerta si `pctUsado ≥ ASM_UMBRAL`, con anti-spam de 6 h por diskgroup.

---

## 16. Analítica

- Tendencia de disponibilidad por día/semana/mes, global y por municipio.
- MTTR (recuperación) y MTBF (entre fallos), global / por municipio / por equipo.
- Top de equipos con más caídas y heatmap día × hora.
- Selector de equipo específico para vista focalizada.

---

## 17. Exportación de inventario

Desde el panel (inventario físico) y desde el editor (desglose de un contenedor):
- **Excel** `.xlsx` (SheetJS).
- **Oracle SQL*Loader**: `.dat` (CSV `;` con comillas) + `.ctl`.
- **SQL**: `CREATE TABLE` + `INSERT` + `COMMIT`.

---

## 18. Seguridad

| Amenaza | Mitigación |
|---|---|
| Inyección SQL | Consultas parametrizadas |
| XSS | Escape de datos dinámicos + CSP |
| Fuerza bruta | Bloqueo por IP tras 5 intentos (5 min) |
| Clickjacking | `X-Frame-Options: SAMEORIGIN` |
| MIME sniffing | `X-Content-Type-Options: nosniff` |
| Credenciales | bcrypt (costo 10) |
| Autorización | `requiereRol` por ruta |
| Path traversal | Validación de nombres en descargas |
| Sesiones | Secret configurable, expiración 2 h |

---

## 19. Rendimiento

- `compression` (gzip) en respuestas.
- Caché agresiva de estáticos (`tiles`, `libs`).
- Middleware `[SLOW]` que loguea peticiones > 300 ms para diagnóstico.
- Índices en `historial_estados(t)` para la analítica.

---

## 20. Solución de problemas frecuentes

| Síntoma | Causa / arreglo |
|---|---|
| Analítica con un solo día y MTTR/MTBF en 0 | El historial legacy guarda el tiempo en `t`; no uses `fecha` estampada con `now()`. `historialBD.ts` ya prefiere `t`. |
| Analítica lenta (segundos) | Falta índice en `t`; crea los índices de la §11 y `ANALYZE`. |
| `column "equipo_id" … does not exist` | Tabla legacy sin `equipo_id`; `initHistorial` la añade y rellena desde `recurso_id`. Reinicia tras actualizar. |
| No deja conectar FO p1 y Ethernet p1 | La ocupación de puerto es por medio; ya corregido (`puertoUsadoEnEquipo(..., medio)`). |
| `[ASM] authentication methods failed` | Credenciales/método SSH al Oracle; revisa `ASM_SSH_USER/PASS`. |
| Mapa sin calles | Faltan tiles en `Fronted/private/tiles`; ejecuta `descargar_tiles.js`. |
| 4 s en navegador sin `[SLOW]` | Latencia/cola del navegador, no del servidor. |

---

## 21. Manual de usuario (resumen)

- **Operador:** consulta mapa, topología, estados y panel; sin edición ni acceso remoto.
- **Administrador:** edita topología y conexiones, abre SSH/Web/Telnet, gestiona contactos y avisos.
- **Superadmin:** además gestiona usuarios, backups de BD y configuración crítica.

---

## 22. Trabajo futuro / limitaciones conocidas


- Ampliar cobertura de pruebas automatizadas.
- Empaquetado de tiles como artefacto versionado aparte del repo.