# Gol de Barrio: gestión de un torneo de fútbol 7

Aplicación web para organizar un torneo de fútbol 7. Los capitanes inscriben su equipo y
administran su plantilla, y los administradores supervisan los equipos y generan el calendario de
partidos. La página de inicio muestra a cualquier visitante los próximos partidos, la tabla de
posiciones y los equipos inscritos.

- **Frontend:** React + Vite + Material UI (instalable como PWA)
- **Backend:** API REST con Node.js, Express y PostgreSQL
- **Autenticación:** JWT y contraseñas cifradas con bcrypt

## Demo

| Parte | Enlace |
|---|---|
| Frontend | https://t3reactkevinosorio.vercel.app/ |
| API | https://t3-react-kevin-osorio.vercel.app/ |

## Funcionalidades

### Visitantes (sin cuenta)
- Ven los próximos partidos por jornada, la tabla de posiciones (PJ, G, E, P, GF, GC, Pts) y los equipos inscritos.
- Inscriben un equipo desde el formulario de la página de inicio. Al registrarse quedan con la sesión iniciada como capitanes.

### Capitán
- Administra la plantilla de su equipo: crea, edita y activa o desactiva jugadores.
- Cada jugador tiene nombre, documento, dorsal (1 a 99), posición (portero, defensa, mediocampista o delantero), teléfono y fecha de nacimiento.
- No se repite documento ni dorsal dentro del mismo equipo, y no puede haber más de **12 jugadores activos**.
- El panel avisa si el equipo tiene menos de **7 jugadores activos**, el mínimo para jugar.

### Administrador
- **Resumen:** totales de equipos, jugadores y administradores.
- **Equipos:** lista los equipos con sus jugadores y permite activar o desactivar cada uno.
- **Partidos:** genera el calendario todos contra todos, con la opción de ida y vuelta y de fijar la fecha de la primera jornada. También permite borrarlo mientras no haya partidos jugados.
- **Administradores:** crea nuevos administradores y activa o desactiva cuentas. No puedes desactivar la tuya.

### Reglas del calendario
- Usa el método del círculo (*round-robin*). Con N equipos pares hay N-1 jornadas. Con impares, cada jornada descansa un equipo.
- El orden de los equipos se sortea y se alterna la localía.
- Solo participan los equipos activos. Si hay equipos con menos de 7 jugadores activos, avisa sin bloquear.
- No se puede regenerar ni borrar el calendario si ya hay partidos jugados. Si ya existe uno, pide confirmación para reemplazarlo.

## Estructura del proyecto

```
react/
├── backend/
│   ├── src/
│   │   ├── index.js          # Servidor Express, registro y login
│   │   ├── auth.js           # JWT y control de roles
│   │   ├── db.js             # Conexión a PostgreSQL
│   │   ├── fixture.js        # Generación del calendario
│   │   ├── crearAdmin.js     # Script para crear el primer administrador
│   │   └── rutas/            # publico.js, capitan.js y admin.js
│   ├── sql/migracion.sql     # Tablas jugadores y partidos, y ajustes a usuarios
│   └── package.json
└── frontend/
    ├── src/
    │   ├── App.jsx           # Rutas de la aplicación
    │   ├── feature/          # Pantallas: landing, login, paneles, partidos...
    │   └── shared/           # Cliente de la API, sesión y validaciones
    ├── vite.config.js        # Configuración de Vite y de la PWA
    ├── vercel.json
    └── package.json
```

## API

Las rutas de `/api/capitan` exigen el rol `capitan`, y las de `/api/admin` el rol `administrador`.
El token se envía en la cabecera `Authorization: Bearer <token>` y dura 8 horas. En cada petición
el servidor vuelve a comprobar que la cuenta exista y siga activa, así que desactivar una cuenta
cierra su sesión de inmediato.

### Públicas

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/` | Estado del servidor |
| `POST` | `/api/register` | Inscribe un equipo y crea al capitán. Devuelve usuario y token |
| `POST` | `/api/login` | Inicia sesión. Devuelve usuario y token |
| `GET` | `/api/equipos` | Equipos activos con su número de jugadores |
| `GET` | `/api/partidos` | Calendario y resultados |

La contraseña debe tener mínimo 8 caracteres, con letras y números.

### Capitán

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/capitan/jugadores` | Jugadores de mi equipo |
| `POST` | `/api/capitan/jugadores` | Agrega un jugador |
| `PUT` | `/api/capitan/jugadores/:id` | Edita un jugador |
| `PATCH` | `/api/capitan/jugadores/:id/activo` | Activa o desactiva un jugador |

### Administrador

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/admin/resumen` | Totales del panel |
| `GET` | `/api/admin/equipos` | Equipos con su capitán y conteo de jugadores |
| `GET` | `/api/admin/equipos/:id/jugadores` | Jugadores de un equipo |
| `PATCH` | `/api/admin/equipos/:id/activo` | Activa o desactiva un equipo |
| `GET` | `/api/admin/administradores` | Lista de administradores |
| `POST` | `/api/admin/administradores` | Crea un administrador |
| `PATCH` | `/api/admin/administradores/:id/activo` | Activa o desactiva un administrador |
| `GET` | `/api/admin/partidos` | Calendario completo |
| `POST` | `/api/admin/partidos/generar` | Genera el calendario (`idaYVuelta`, `reemplazar`, `fechaInicio`) |
| `DELETE` | `/api/admin/partidos` | Borra el calendario |

## Base de datos

Usa PostgreSQL con tres tablas.

| Tabla | Contenido |
|---|---|
| `usuarios` | Capitanes y administradores (`rol`, `nombre_equipo`, `nombre_capitan`, `email`, `password_hash`, `activo`) |
| `jugadores` | Plantilla de cada equipo, ligada a su capitán |
| `partidos` | Jornada, equipos local y visitante, fecha, estado (`programado` o `jugado`) y goles |

El archivo `backend/sql/migracion.sql` crea `jugadores` y `partidos` y ajusta `usuarios`, pero
**no crea la tabla `usuarios`**. Créala antes con una definición como esta:

```sql
CREATE TABLE usuarios (
  id             SERIAL PRIMARY KEY,
  rol            VARCHAR(15) NOT NULL CHECK (rol IN ('capitan', 'administrador')),
  nombre_equipo  VARCHAR(60),
  nombre_capitan VARCHAR(60) NOT NULL,
  email          VARCHAR(120) NOT NULL,
  password_hash  TEXT NOT NULL
);
```

La migración agrega después la columna `activo` y el índice único del correo. Es seguro ejecutarla más de una vez.

## Ejecutar en local

Necesitas Node.js 18 o superior y una base de datos PostgreSQL.

### 1. Base de datos

Crea una base de datos, ejecuta la definición de `usuarios` de arriba y luego la migración:

```bash
psql "$DATABASE_URL" -f backend/sql/migracion.sql
```

### 2. Backend

```bash
cd backend
npm install
```

Crea el archivo `backend/.env`:

```env
DATABASE_URL=postgresql://usuario:clave@host:5432/basedatos
JWT_SECRET=una_clave_larga_y_aleatoria
FRONTEND_URL=http://localhost:5173
PORT=4000
```

Crea el primer administrador y arranca el servidor:

```bash
node src/crearAdmin.js correo@ejemplo.com "TuClave123" "Tu nombre"
npm run dev
```

La API queda en http://localhost:4000.

> La conexión a PostgreSQL usa SSL (`db.js`), como piden la mayoría de bases de datos en la nube.
> Si usas un PostgreSQL local sin SSL, quita la opción `ssl` de `backend/src/db.js`.

### 3. Frontend

```bash
cd frontend
npm install
```

Crea el archivo `frontend/.env`:

```env
VITE_API_URL=http://localhost:4000
```

Inicia la aplicación:

```bash
npm run dev
```

Ábrela en http://localhost:5173. Para generar la versión de producción usa `npm run build`.

## Variables de entorno

| Variable | Dónde | Descripción |
|---|---|---|
| `DATABASE_URL` | Backend | Cadena de conexión a PostgreSQL |
| `JWT_SECRET` | Backend | Clave para firmar los tokens |
| `FRONTEND_URL` | Backend | Origen permitido por CORS (la URL del frontend) |
| `PORT` | Backend | Puerto del servidor. Por defecto, 4000 |
| `VITE_API_URL` | Frontend | URL base de la API. Por defecto, `http://localhost:4000` |

Los archivos `.env` están en `.gitignore`. No los subas al repositorio.

## Despliegue

- **Frontend:** `vercel.json` redirige todas las rutas a `index.html` para que funcione React Router. Define `VITE_API_URL` con la URL pública del backend.
- **Backend:** está desplegado en Vercel (carpeta `backend`). También puede desplegarse en cualquier servicio que ejecute Node.js (Railway, Render, etc.) con `npm start`. Define `DATABASE_URL`, `JWT_SECRET` y `FRONTEND_URL` (`https://t3reactkevinosorio.vercel.app`, sin barra final).

## Limitaciones

- **Recuperar contraseña** todavía no envía ningún correo: la pantalla existe, pero la función de envío es un marcador de posición.
- **Resultados de los partidos:** la tabla de posiciones se calcula con los partidos en estado `jugado`, pero la API no tiene aún un endpoint para registrar los goles. Por ahora hay que cargarlos directamente en la base de datos.
- Los jugadores se desactivan, no se eliminan.

## Tecnologías

React 19 · Vite · Material UI · React Router · vite-plugin-pwa · Node.js · Express · PostgreSQL · JSON Web Tokens · bcryptjs

## Autor

Kevin Alejandro Osorio Parra  
Tecnología en Análisis y Desarrollo de Software · Ficha 3494620
