-- Esquema v2 (basado en el Diagrama Entidad-Relación del Segundo Milestone
-- y en el documento "Investigación con fuentes", 5 dic 2026).
-- PostgreSQL / Neon. Ejecutar una sola vez sobre una base vacía.
-- Para una base existente, seguir la ruta incremental del manual técnico.
-- Para instalación nueva completar los catálogos y migraciones v2, v3 y v4 en el orden documentado.
--
-- Convenciones de los catálogos de coeficientes:
--   * litros_min / litros_max guardan el rango TAL COMO lo da el documento.
--     Un valor puntual lleva litros_min = litros_max.
--   * Un coeficiente PENDIENTE (sin fuente) lleva litros_min y litros_max en NULL y su nota.
--     La aplicación solo debe ofrecer opciones con litros_min IS NOT NULL.
--   * fuente / anio / origen / nota guardan de dónde sale cada valor y sus advertencias.

BEGIN;

-- ===== Cuenta =====
CREATE TABLE usuarios (
  id_usuario       SERIAL PRIMARY KEY,
  nombre           TEXT        NOT NULL,
  correo           TEXT        NOT NULL,
  contrasena_hash  TEXT        NOT NULL,              -- bcrypt, nunca texto plano (RNF-02)
  fecha_registro   TIMESTAMPTZ NOT NULL DEFAULT now(),
  meta_litros_pp   NUMERIC(8,2) CHECK (meta_litros_pp IS NULL OR (meta_litros_pp >= 10 AND meta_litros_pp <= 1000))  -- meta personal, L/persona/día
);
CREATE UNIQUE INDEX usuarios_correo_uq ON usuarios (lower(correo));

CREATE TABLE sesiones (
  token_hash   TEXT PRIMARY KEY,                      -- hash del token, no el token
  id_usuario   INT         NOT NULL REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
  creada_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_en    TIMESTAMPTZ NOT NULL
);
CREATE INDEX sesiones_usuario_idx ON sesiones (id_usuario);

-- ===== Catálogos de coeficientes (RF-05) =====
-- origen: NORMA_MX (norma oficial), OFICIAL_MX (dependencia federal), OPERADOR_MX (organismo
-- operador de agua), EEUU (medición de EE. UU.), FABRICANTE (ficha comercial), ESTUDIO, OTRA.

CREATE TABLE tipo_regadera (                          -- litros por minuto
  id_tipo_regadera SERIAL PRIMARY KEY,
  nombre     TEXT NOT NULL UNIQUE,
  litros_min NUMERIC(8,2),
  litros_max NUMERIC(8,2),
  fuente     TEXT NOT NULL,
  anio       TEXT,
  origen     TEXT CHECK (origen IN ('NORMA_MX','OFICIAL_MX','OPERADOR_MX','EEUU','FABRICANTE','ESTUDIO','OTRA')),
  nota       TEXT,
  CHECK ((litros_min IS NULL) = (litros_max IS NULL)),
  CHECK (litros_min IS NULL OR (litros_min >= 0 AND litros_max >= litros_min))
);

CREATE TABLE tipo_lavadora (                          -- litros por ciclo
  id_tipo_lavadora SERIAL PRIMARY KEY,
  nombre     TEXT NOT NULL UNIQUE,
  litros_min NUMERIC(8,2),
  litros_max NUMERIC(8,2),
  fuente     TEXT NOT NULL,
  anio       TEXT,
  origen     TEXT CHECK (origen IN ('NORMA_MX','OFICIAL_MX','OPERADOR_MX','EEUU','FABRICANTE','ESTUDIO','OTRA')),
  nota       TEXT,
  CHECK ((litros_min IS NULL) = (litros_max IS NULL)),
  CHECK (litros_min IS NULL OR (litros_min >= 0 AND litros_max >= litros_min))
);

CREATE TABLE metodo_trastes (                         -- litros por lavado
  id_metodo_trastes SERIAL PRIMARY KEY,
  nombre     TEXT NOT NULL UNIQUE,
  litros_min NUMERIC(8,2),
  litros_max NUMERIC(8,2),
  fuente     TEXT NOT NULL,
  anio       TEXT,
  origen     TEXT CHECK (origen IN ('NORMA_MX','OFICIAL_MX','OPERADOR_MX','EEUU','FABRICANTE','ESTUDIO','OTRA')),
  nota       TEXT,
  CHECK ((litros_min IS NULL) = (litros_max IS NULL)),
  CHECK (litros_min IS NULL OR (litros_min >= 0 AND litros_max >= litros_min))
);

CREATE TABLE tipo_sanitario (                         -- litros por descarga
  id_tipo_sanitario SERIAL PRIMARY KEY,
  nombre     TEXT NOT NULL UNIQUE,
  litros_min NUMERIC(8,2),
  litros_max NUMERIC(8,2),
  fuente     TEXT NOT NULL,
  anio       TEXT,
  origen     TEXT CHECK (origen IN ('NORMA_MX','OFICIAL_MX','OPERADOR_MX','EEUU','FABRICANTE','ESTUDIO','OTRA')),
  nota       TEXT,
  CHECK ((litros_min IS NULL) = (litros_max IS NULL)),
  CHECK (litros_min IS NULL OR (litros_min >= 0 AND litros_max >= litros_min))
);

CREATE TABLE metodo_riego (                           -- litros por minuto o litros por uso
  id_metodo_riego SERIAL PRIMARY KEY,
  nombre     TEXT NOT NULL UNIQUE,
  uso        TEXT NOT NULL CHECK (uso IN ('jardin','auto')),   -- el riego de la calculadora usa 'jardin'
  unidad     TEXT NOT NULL CHECK (unidad IN ('L/min','L/uso')),
  litros_min NUMERIC(8,2),
  litros_max NUMERIC(8,2),
  fuente     TEXT NOT NULL,
  anio       TEXT,
  origen     TEXT CHECK (origen IN ('NORMA_MX','OFICIAL_MX','OPERADOR_MX','EEUU','FABRICANTE','ESTUDIO','OTRA')),
  nota       TEXT,
  CHECK ((litros_min IS NULL) = (litros_max IS NULL)),
  CHECK (litros_min IS NULL OR (litros_min >= 0 AND litros_max >= litros_min))
);

-- ===== Referencias para clasificar el consumo (RF-07) =====
-- esquema: OMS_2003 (niveles de servicio), PROPUESTA_PROYECTO (bajo/moderado/alto, NO es norma),
--          COMPARATIVO (cifras oficiales para comparar; ojo: suministro/dotación no es consumo en el hogar).
-- litros_pp_dia_min / max = litros por persona al día; max NULL = sin límite superior.
CREATE TABLE referencias_consumo (
  id_referencia     SERIAL PRIMARY KEY,
  esquema           TEXT NOT NULL CHECK (esquema IN ('OMS_2003','PROPUESTA_PROYECTO','COMPARATIVO')),
  nivel             TEXT NOT NULL,
  litros_pp_dia_min NUMERIC(8,2),
  litros_pp_dia_max NUMERIC(8,2),
  fuente            TEXT NOT NULL,
  anio              TEXT,
  nota              TEXT,
  UNIQUE (esquema, nivel)
);

-- ===== Estimación e historial (RF-06, RF-09, RF-12) =====
CREATE TABLE estimaciones (
  id_estimacion   SERIAL PRIMARY KEY,
  id_usuario      INT         NOT NULL REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  num_personas    INT         NOT NULL CHECK (num_personas > 0),
  litros_dia      NUMERIC(10,2) NOT NULL CHECK (litros_dia >= 0),
  litros_semana   NUMERIC(10,2) NOT NULL CHECK (litros_semana >= 0),
  litros_mes      NUMERIC(10,2) NOT NULL CHECK (litros_mes >= 0),
  actividad_mayor TEXT,
  nivel           TEXT CHECK (nivel IN ('BAJO','MODERADO','ALTO'))
);
CREATE INDEX estimaciones_usuario_fecha_idx ON estimaciones (id_usuario, fecha DESC);

-- ===== Respuestas del cuestionario: una fila por actividad y estimación (RF-02) =====
CREATE TABLE ducha (
  id_ducha           SERIAL PRIMARY KEY,
  id_estimacion      INT NOT NULL UNIQUE REFERENCES estimaciones(id_estimacion) ON DELETE CASCADE,
  id_tipo_regadera   INT NOT NULL REFERENCES tipo_regadera(id_tipo_regadera),
  frecuencia_semanal NUMERIC(6,2) NOT NULL CHECK (frecuencia_semanal >= 0),  -- por persona
  duracion_min       NUMERIC(6,2) NOT NULL CHECK (duracion_min >= 0)
);
CREATE TABLE lavado_ropa (
  id_lavado_ropa   SERIAL PRIMARY KEY,
  id_estimacion    INT NOT NULL UNIQUE REFERENCES estimaciones(id_estimacion) ON DELETE CASCADE,
  id_tipo_lavadora INT NOT NULL REFERENCES tipo_lavadora(id_tipo_lavadora),
  cargas_semana    NUMERIC(6,2) NOT NULL CHECK (cargas_semana >= 0)
);
CREATE TABLE lavado_trastes (
  id_lavado_trastes SERIAL PRIMARY KEY,
  id_estimacion     INT NOT NULL UNIQUE REFERENCES estimaciones(id_estimacion) ON DELETE CASCADE,
  id_metodo_trastes INT NOT NULL REFERENCES metodo_trastes(id_metodo_trastes),
  frecuencia_diaria NUMERIC(6,2) NOT NULL CHECK (frecuencia_diaria >= 0),
  volumen_usuario_l NUMERIC(8,2) CHECK (volumen_usuario_l IS NULL OR volumen_usuario_l > 0)  -- tarja llena: lo captura el usuario
);
CREATE TABLE descarga_sanitario (
  id_descarga       SERIAL PRIMARY KEY,
  id_estimacion     INT NOT NULL UNIQUE REFERENCES estimaciones(id_estimacion) ON DELETE CASCADE,
  id_tipo_sanitario INT NOT NULL REFERENCES tipo_sanitario(id_tipo_sanitario),
  descargas_dia     NUMERIC(6,2) NOT NULL CHECK (descargas_dia >= 0)         -- por persona
);
CREATE TABLE riego (
  id_riego           SERIAL PRIMARY KEY,
  id_estimacion      INT NOT NULL UNIQUE REFERENCES estimaciones(id_estimacion) ON DELETE CASCADE,
  id_metodo_riego    INT NOT NULL REFERENCES metodo_riego(id_metodo_riego),
  frecuencia_semanal NUMERIC(6,2) NOT NULL CHECK (frecuencia_semanal >= 0),
  duracion_min       NUMERIC(6,2) NOT NULL CHECK (duracion_min >= 0),
  volumen_usuario_l  NUMERIC(8,2) CHECK (volumen_usuario_l IS NULL OR volumen_usuario_l > 0)  -- cubeta: litros por uso, lo captura el usuario
);

-- ===== Recomendaciones (RF-03, RF-08) =====
CREATE TABLE recomendaciones (
  id_recomendacion SERIAL PRIMARY KEY,
  actividad        TEXT NOT NULL CHECK (actividad IN ('ducha','lavado_ropa','lavado_trastes','sanitario','riego')),
  texto            TEXT NOT NULL,
  condicion        TEXT,                              -- cuándo aplica (lo interpreta la app)
  ahorro_min       NUMERIC(8,2),                      -- NULL en ambos = sin cifra
  ahorro_max       NUMERIC(8,2),                      -- "hasta X": solo ahorro_max
  unidad           TEXT,                              -- p. ej. 'L/ducha', 'L/ciclo', 'L/descarga'
  formula          TEXT,                              -- la app muestra la fórmula, no solo el resultado
  tipo_dato        TEXT NOT NULL DEFAULT 'PENDIENTE' CHECK (tipo_dato IN ('CITADO','DERIVADO','SIN_CIFRA','PENDIENTE')),
  fuente           TEXT,
  nota             TEXT,
  aplica_ids       INT[],                             -- opciones del catálogo de su actividad; NULL = todas
  por_uso          TEXT CHECK (por_uso IN ('DUCHA','MINUTO_DUCHA','CICLO','DESCARGA','LAVADO','PCT_ACTIVIDAD')),
  CHECK (ahorro_min IS NULL OR ahorro_max IS NULL OR (ahorro_min >= 0 AND ahorro_max >= ahorro_min))
);
CREATE TABLE estimacion_recomendacion (
  id_estimacion    INT NOT NULL REFERENCES estimaciones(id_estimacion) ON DELETE CASCADE,
  id_recomendacion INT NOT NULL REFERENCES recomendaciones(id_recomendacion),
  PRIMARY KEY (id_estimacion, id_recomendacion)
);

COMMIT;
