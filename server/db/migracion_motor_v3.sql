-- Aplicar después de migracion_recomendaciones_v2.sql.
BEGIN;

ALTER TABLE tipo_sanitario
  ADD COLUMN IF NOT EXISTS litros_reducida NUMERIC(8,2),
  ADD COLUMN IF NOT EXISTS litros_completa NUMERIC(8,2) CHECK (
    (litros_reducida IS NULL AND litros_completa IS NULL) OR
    (litros_reducida IS NOT NULL AND litros_completa IS NOT NULL AND litros_reducida >= 0 AND litros_completa >= litros_reducida)
  );

-- Los extremos de estas dos filas representan descargas distintas según el catálogo original.
UPDATE tipo_sanitario
   SET litros_reducida = litros_min, litros_completa = litros_max
 WHERE nombre IN ('Doble descarga (definición normativa)', 'Doble descarga comercial (ej. FONCER Atenea/Thor)')
   AND litros_reducida IS NULL AND litros_completa IS NULL;

ALTER TABLE descarga_sanitario
  ADD COLUMN IF NOT EXISTS descargas_reducidas_dia NUMERIC(6,2) CHECK (descargas_reducidas_dia >= 0),
  ADD COLUMN IF NOT EXISTS descargas_completas_dia NUMERIC(6,2) CHECK (
    (descargas_reducidas_dia IS NULL AND descargas_completas_dia IS NULL) OR
    (descargas_reducidas_dia IS NOT NULL AND descargas_completas_dia IS NOT NULL AND descargas_completas_dia >= 0
      AND descargas_dia = descargas_reducidas_dia + descargas_completas_dia)
  );

-- Las filas anteriores conservan sus totales y quedan con criterio y resultado nulos.
ALTER TABLE estimaciones
  ALTER COLUMN litros_dia TYPE NUMERIC(14,2),
  ALTER COLUMN litros_semana TYPE NUMERIC(14,2),
  ALTER COLUMN litros_mes TYPE NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS criterio TEXT CHECK (criterio IN ('minimo', 'medio', 'maximo')),
  ADD COLUMN IF NOT EXISTS resultado JSONB,
  ADD COLUMN IF NOT EXISTS clave_guardado UUID;

CREATE UNIQUE INDEX IF NOT EXISTS estimaciones_clave_guardado_idx
  ON estimaciones (id_usuario, clave_guardado);

COMMIT;
