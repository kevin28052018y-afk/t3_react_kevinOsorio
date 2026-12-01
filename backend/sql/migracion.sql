-- Ejecutar UNA vez sobre tu base de datos (es seguro repetirlo).

-- 1) Cuentas activas / desactivadas (capitanes y administradores)
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;

-- 2) Correo único (crearAdmin.js usa ON CONFLICT (email), que lo necesita)
CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_unico ON usuarios (email);

-- 3) Jugadores de cada equipo (un equipo = un usuario capitán)
CREATE TABLE IF NOT EXISTS jugadores (
  id               SERIAL PRIMARY KEY,
  capitan_id       INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nombre           VARCHAR(40) NOT NULL,
  documento        VARCHAR(15) NOT NULL,
  dorsal           SMALLINT    NOT NULL CHECK (dorsal BETWEEN 1 AND 99),
  posicion         VARCHAR(15) NOT NULL
                   CHECK (posicion IN ('portero','defensa','mediocampista','delantero')),
  telefono         VARCHAR(15),
  fecha_nacimiento DATE,
  activo           BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- no se repite documento ni dorsal dentro del mismo equipo
  UNIQUE (capitan_id, documento),
  UNIQUE (capitan_id, dorsal)
);

CREATE INDEX IF NOT EXISTS jugadores_capitan_idx ON jugadores (capitan_id);

-- 4) Partidos (calendario generado por el administrador)
CREATE TABLE IF NOT EXISTS partidos (
  id             SERIAL PRIMARY KEY,
  jornada        SMALLINT NOT NULL CHECK (jornada >= 1),
  local_id       INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  visitante_id   INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  fecha          DATE,
  estado         VARCHAR(12) NOT NULL DEFAULT 'programado' CHECK (estado IN ('programado','jugado')),
  goles_local    SMALLINT CHECK (goles_local >= 0),
  goles_visitante SMALLINT CHECK (goles_visitante >= 0),
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (local_id <> visitante_id)
);

CREATE INDEX IF NOT EXISTS partidos_jornada_idx ON partidos (jornada);
