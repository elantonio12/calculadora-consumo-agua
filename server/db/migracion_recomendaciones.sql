-- Migración: amplía "recomendaciones" para guardar el ahorro estimado (RF-03, RF-08).
-- Ejecutar UNA vez en Neon, ANTES de seed_recomendaciones.sql (la tabla debe estar vacía).
-- schema.sql ya trae estas columnas para instalaciones nuevas.
ALTER TABLE recomendaciones
  ADD COLUMN ahorro_min NUMERIC(8,2),
  ADD COLUMN ahorro_max NUMERIC(8,2),
  ADD COLUMN unidad     TEXT,
  ADD COLUMN formula    TEXT,
  ADD COLUMN tipo_dato  TEXT NOT NULL DEFAULT 'PENDIENTE'
        CHECK (tipo_dato IN ('CITADO','DERIVADO','SIN_CIFRA','PENDIENTE')),
  ADD COLUMN fuente     TEXT,
  ADD COLUMN nota       TEXT,
  ADD CONSTRAINT recomendaciones_ahorro_ck CHECK (
    ahorro_min IS NULL OR ahorro_max IS NULL OR (ahorro_min >= 0 AND ahorro_max >= ahorro_min)),
  ADD CONSTRAINT recomendaciones_actividad_ck CHECK (
    actividad IN ('ducha','lavado_ropa','lavado_trastes','sanitario','riego'));
