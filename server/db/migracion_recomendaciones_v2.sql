-- Migración v2 de recomendaciones: personalización (a quién aplica y cómo se multiplica el ahorro).
-- Ejecutar en Neon DESPUÉS de seed_recomendaciones.sql (también en instalaciones nuevas: llena aplica_ids y por_uso).
--
-- aplica_ids: ids de la opción del catálogo de SU actividad para las que la recomendación aplica
--             (tipo_regadera, tipo_lavadora, metodo_trastes, tipo_sanitario o metodo_riego).
--             NULL = aplica a cualquier opción.
-- por_uso:    a qué se refiere el ahorro, para multiplicarlo por las respuestas del usuario:
--             DUCHA, MINUTO_DUCHA, CICLO, DESCARGA, LAVADO, PCT_ACTIVIDAD. NULL = sin cifra.

BEGIN;

ALTER TABLE recomendaciones
  ADD COLUMN IF NOT EXISTS aplica_ids INT[],
  ADD COLUMN IF NOT EXISTS por_uso TEXT CHECK (por_uso IN ('DUCHA','MINUTO_DUCHA','CICLO','DESCARGA','LAVADO','PCT_ACTIVIDAD'));

-- ===== Ducha =====
UPDATE recomendaciones SET por_uso = 'DUCHA',
  aplica_ids = ARRAY(SELECT id_tipo_regadera FROM tipo_regadera WHERE nombre = 'Regadera certificada NOM-008: de 4 a 10 L/min')
 WHERE actividad = 'ducha' AND texto = 'Acorta tu ducha 5 minutos.' AND condicion LIKE 'Regadera certificada NOM-008%';
UPDATE recomendaciones SET por_uso = 'DUCHA',
  aplica_ids = ARRAY(SELECT id_tipo_regadera FROM tipo_regadera WHERE nombre = 'Regadera de bajo consumo (PROFECO)')
 WHERE actividad = 'ducha' AND texto = 'Acorta tu ducha 5 minutos.' AND condicion LIKE 'Regadera de bajo consumo%';
UPDATE recomendaciones SET por_uso = 'DUCHA',
  aplica_ids = ARRAY(SELECT id_tipo_regadera FROM tipo_regadera WHERE nombre = 'Regadera convencional / antigua sin limitador (PROFECO)')
 WHERE actividad = 'ducha' AND texto = 'Acorta tu ducha 5 minutos.' AND condicion LIKE 'Regadera convencional%';
UPDATE recomendaciones SET por_uso = 'PCT_ACTIVIDAD',
  aplica_ids = ARRAY(SELECT id_tipo_regadera FROM tipo_regadera WHERE nombre = 'Regadera convencional / antigua sin limitador (PROFECO)')
 WHERE actividad = 'ducha' AND texto = 'Cambia a una regadera de bajo consumo.';
-- Antes: 20 L por cada 10 min. Se expresa por minuto (misma aritmética: 10 - 8 L/min) para multiplicarlo.
UPDATE recomendaciones SET por_uso = 'MINUTO_DUCHA', ahorro_min = 2, ahorro_max = 2,
  unidad = 'L por minuto de ducha', formula = '10 L/min - 8 L/min',
  aplica_ids = ARRAY(SELECT id_tipo_regadera FROM tipo_regadera WHERE nombre = 'Regadera certificada NOM-008: de 4 a 10 L/min')
 WHERE actividad = 'ducha' AND texto = 'Cambia a una regadera ahorradora de 8 L/min.';
-- 'Cierra la llave mientras te enjabonas.' queda sin cifra y aplica a todos.

-- ===== Lavadora =====
UPDATE recomendaciones SET por_uso = 'CICLO',
  aplica_ids = ARRAY(SELECT id_tipo_lavadora FROM tipo_lavadora WHERE nombre = 'Lavadora estándar (comparación ENERGY STAR)')
 WHERE actividad = 'lavado_ropa' AND texto LIKE 'Cambia a un modelo con certificación ENERGY STAR%';
UPDATE recomendaciones SET por_uso = 'CICLO',
  aplica_ids = ARRAY(SELECT id_tipo_lavadora FROM tipo_lavadora WHERE nombre = 'Carga superior con agitador')
 WHERE actividad = 'lavado_ropa' AND texto IN ('Cambia a una lavadora de carga frontal.', 'Cambia a una lavadora de carga superior de alta eficiencia.');
-- 'Usa la lavadora solo con carga completa.' queda pendiente y aplica a todos.

-- ===== Sanitario =====
UPDATE recomendaciones SET por_uso = 'DESCARGA',
  aplica_ids = ARRAY(SELECT id_tipo_sanitario FROM tipo_sanitario WHERE nombre = 'Tanque convencional antiguo (referencia CONAGUA)')
 WHERE actividad = 'sanitario' AND condicion LIKE 'Tanque convencional antiguo (16 L)%';
UPDATE recomendaciones SET por_uso = 'DESCARGA',
  aplica_ids = ARRAY(SELECT id_tipo_sanitario FROM tipo_sanitario WHERE nombre = 'Doble descarga (definición normativa)')
 WHERE actividad = 'sanitario' AND condicion LIKE 'Inodoro de doble descarga normativo%';
UPDATE recomendaciones SET por_uso = 'DESCARGA',
  aplica_ids = ARRAY(SELECT id_tipo_sanitario FROM tipo_sanitario WHERE nombre LIKE 'Doble descarga comercial%')
 WHERE actividad = 'sanitario' AND condicion LIKE 'Doble descarga comercial%';
UPDATE recomendaciones SET por_uso = 'DESCARGA',
  aplica_ids = ARRAY(SELECT id_tipo_sanitario FROM tipo_sanitario WHERE nombre = 'Inodoro nuevo, máximo normativo vigente')
 WHERE actividad = 'sanitario' AND texto = 'Cambia a un inodoro ahorrador de 2.5 L.';

-- ===== Trastes =====
UPDATE recomendaciones SET por_uso = 'LAVADO',
  aplica_ids = ARRAY(SELECT id_metodo_trastes FROM metodo_trastes WHERE nombre = 'A mano, llave abierta')
 WHERE actividad = 'lavado_trastes' AND condicion LIKE 'Lavas a mano con la llave abierta%';
UPDATE recomendaciones SET por_uso = 'LAVADO',
  aplica_ids = ARRAY(SELECT id_metodo_trastes FROM metodo_trastes WHERE nombre LIKE 'A mano%' ORDER BY id_metodo_trastes)
 WHERE actividad = 'lavado_trastes' AND texto LIKE 'Enjabona todos los trastes%';

-- ===== Riego =====
UPDATE recomendaciones SET
  aplica_ids = ARRAY(SELECT id_metodo_riego FROM metodo_riego WHERE uso = 'jardin' AND nombre LIKE 'Manguera%' ORDER BY id_metodo_riego)
 WHERE actividad = 'riego' AND texto = 'Riega con cubeta en vez de manguera.';

-- Comprobación: toda recomendación con cifra debe tener por_uso.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM recomendaciones WHERE ahorro_max IS NOT NULL AND por_uso IS NULL) THEN
    RAISE EXCEPTION 'Hay recomendaciones con cifra sin por_uso';
  END IF;
  IF EXISTS (SELECT 1 FROM recomendaciones WHERE aplica_ids = '{}') THEN
    RAISE EXCEPTION 'Hay recomendaciones con aplica_ids vacío (no coincidió el nombre del catálogo)';
  END IF;
END $$;

COMMIT;
