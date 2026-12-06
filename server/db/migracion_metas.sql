-- Meta personal de consumo (litros por persona al día). NULL = sin meta.
-- Ejecutar UNA vez en Neon. schema.sql ya la incluye para instalaciones nuevas.
ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS meta_litros_pp NUMERIC(8,2)
  CHECK (meta_litros_pp IS NULL OR (meta_litros_pp >= 10 AND meta_litros_pp <= 1000));
