-- Ejecutar después de migracion_recomendaciones_v2, migracion_motor_v3 y migracion_metas.
BEGIN;

ALTER TABLE tipo_lavadora
  ADD COLUMN IF NOT EXISTS unidad TEXT NOT NULL DEFAULT 'L/ciclo' CHECK (unidad IN ('L/ciclo', 'L/kg')),
  ADD COLUMN IF NOT EXISTS medicion BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS modelo_publicado BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE lavado_ropa
  ADD COLUMN IF NOT EXISTS litros_ciclo_usuario NUMERIC(8,2) CHECK (litros_ciclo_usuario > 0),
  ADD COLUMN IF NOT EXISTS kg_por_ciclo NUMERIC(6,2) CHECK (kg_por_ciclo > 0);

ALTER TABLE metodo_riego
  DROP CONSTRAINT IF EXISTS metodo_riego_unidad_check,
  ADD CONSTRAINT metodo_riego_unidad_check CHECK (unidad IN ('L/min','L/h','L/uso')),
  ADD COLUMN IF NOT EXISTS medicion BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS modelo_publicado BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS alcance TEXT NOT NULL DEFAULT 'TOTAL' CHECK (alcance IN ('TOTAL','ASPERSOR','EMISOR','MIXTO')),
  ADD COLUMN IF NOT EXISTS aspersion_convencional BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE riego
  ADD COLUMN IF NOT EXISTS caudal_min_usuario NUMERIC(8,2) CHECK (caudal_min_usuario > 0),
  ADD COLUMN IF NOT EXISTS caudal_max_usuario NUMERIC(8,2) CHECK (caudal_max_usuario >= caudal_min_usuario),
  ADD COLUMN IF NOT EXISTS cantidad_dispositivos INT CHECK (cantidad_dispositivos BETWEEN 1 AND 1000),
  ADD COLUMN IF NOT EXISTS grupos_emisores JSONB CHECK (jsonb_typeof(grupos_emisores) = 'array');

-- Se conservan los identificadores de las opciones que ya representan mediciones.
UPDATE tipo_lavadora SET medicion = true, fuente = 'Medición declarada por el usuario',
  nota = 'Suma el agua nueva del lavado y cada enjuague. Cuenta el agua reutilizada una sola vez.'
 WHERE nombre = 'Semiautomática / doble tina' AND litros_min IS NULL;

INSERT INTO tipo_lavadora (nombre, litros_min, litros_max, unidad, fuente, anio, origen, nota, modelo_publicado) VALUES
('Euromaid ETTW800 (8 kg, programa Normal)', 111, 111, 'L/ciclo', 'Ficha Euromaid ETTW800, versión 20221118, p. 3', '2022', 'FABRICANTE',
 'Modelo concreto, lavado H y enjuague L. Si repites enjuagues, mide el ciclo real.', true),
('Semiautomáticas de impulsor, muestra histórica PROFECO', 10.23, 21.9, 'L/kg', 'PROFECO, Revista del Consumidor núm. 254, suplemento', '1998', 'OFICIAL_MX',
 'Extremos de nueve equipos de la muestra. Extrapolación orientativa según los kg ingresados para esa carga.', false)
ON CONFLICT (nombre) DO NOTHING;

-- Opción explícita para equipos desconocidos, incluso si el catálogo base usa otro nombre.
INSERT INTO tipo_lavadora (nombre, fuente, nota, medicion)
SELECT 'Semiautomática con volumen medido por ciclo', 'Medición declarada por el usuario',
 'Suma el agua nueva del lavado, enjuagues y otros llenados. Cuenta una sola vez el agua reutilizada.', true
WHERE NOT EXISTS (SELECT 1 FROM tipo_lavadora WHERE medicion)
ON CONFLICT (nombre) DO NOTHING;

UPDATE metodo_riego SET medicion = true, fuente = 'Medición declarada por el usuario',
  nota = CASE unidad WHEN 'L/uso' THEN 'Suma el volumen vertido en llenados completos y parciales.'
    ELSE 'Mide el caudal con la apertura habitual. El máximo de 16 L/min a 4 bar de EWU-Aqua 72027 y CL90860000 no es una medición de tu equipo.' END
 WHERE uso = 'jardin' AND litros_min IS NULL
   AND nombre IN ('Regadera de mano para jardín', 'Cubeta para riego de jardín');

INSERT INTO metodo_riego (nombre, uso, unidad, litros_min, litros_max, fuente, anio, origen, nota,
                          modelo_publicado, medicion, alcance, aspersion_convencional) VALUES
('GEKA 51.5300, presión desconocida (1–3 bar)', 'jardin', 'L/min', 17, 30, 'GEKA Main Catalogue, p. 235', '2026', 'FABRICANTE', 'Válvula abierta. El punto medio aritmético es 23.5 L/min.', true, false, 'TOTAL', false),
('GEKA 51.5300 a 1 bar', 'jardin', 'L/min', 17, 17, 'GEKA Main Catalogue, p. 235', '2026', 'FABRICANTE', 'Válvula abierta.', true, false, 'TOTAL', false),
('GEKA 51.5300 a 2 bar', 'jardin', 'L/min', 24, 24, 'GEKA Main Catalogue, p. 235', '2026', 'FABRICANTE', 'Válvula abierta.', true, false, 'TOTAL', false),
('GEKA 51.5300 a 3 bar', 'jardin', 'L/min', 30, 30, 'GEKA Main Catalogue, p. 235', '2026', 'FABRICANTE', 'Válvula abierta.', true, false, 'TOTAL', false),
('Aspersor Hunter SRM (familia, según boquilla y presión)', 'jardin', 'L/min', 1.4, 16.7, 'Hunter Product Catalog vol. 41, tabla Rotor Comparison Chart', '2026', 'FABRICANTE', 'Caudal por aspersor. Usa caudal total medido si ya mediste la zona completa.', true, false, 'ASPERSOR', true),
('Aspersor Hunter SRM, boquilla 0.50 (1.7–3.8 bar)', 'jardin', 'L/min', 1.4, 2.3, 'Hunter SRM Nozzle Performance Data', NULL, 'FABRICANTE', 'Caudal por aspersor para la boquilla y presión indicadas.', true, false, 'ASPERSOR', true),
('Aspersión con caudal medido por cabezal', 'jardin', 'L/min', NULL, NULL, 'Medición declarada por el usuario', NULL, NULL, 'Indica caudal por cabezal y número de cabezales equivalentes.', false, true, 'ASPERSOR', true),
('Aspersión con caudal total medido de la zona', 'jardin', 'L/min', NULL, NULL, 'Medición declarada por el usuario', NULL, NULL, 'El caudal ya engloba todos los cabezales. No se multiplica por su número.', false, true, 'TOTAL', true),
('Rain Bird Xeri-Bug XB-05PC', 'jardin', 'L/h', 2, 2, 'Rain Bird International Turf Catalog, p. 96', '2019', 'FABRICANTE', 'Caudal por emisor con presión de 1 a 3.5 bar.', true, false, 'EMISOR', false),
('Rain Bird Xeri-Bug XB-10PC', 'jardin', 'L/h', 4, 4, 'Rain Bird International Turf Catalog, p. 96', '2019', 'FABRICANTE', 'Caudal por emisor con presión de 1 a 3.5 bar.', true, false, 'EMISOR', false),
('Rain Bird Xeri-Bug XB-20PC', 'jardin', 'L/h', 8, 8, 'Rain Bird International Turf Catalog, p. 96', '2019', 'FABRICANTE', 'Caudal por emisor con presión de 1 a 3.5 bar.', true, false, 'EMISOR', false),
('Goteo con caudal medido por emisor', 'jardin', 'L/h', NULL, NULL, 'Medición declarada por el usuario', NULL, NULL, 'Indica el caudal y cuántos emisores equivalentes hay.', false, true, 'EMISOR', false),
('Goteo con emisores de caudales distintos', 'jardin', 'L/h', NULL, NULL, 'Caudales declarados por el usuario', NULL, NULL, 'Agrupa emisores por caudal. Se suman los caudales de todos los grupos.', false, true, 'MIXTO', false),
('Goteo con caudal total medido de la zona', 'jardin', 'L/h', NULL, NULL, 'Medición declarada por el usuario', NULL, NULL, 'El caudal ya incluye todos los emisores.', false, true, 'TOTAL', false),
('Regadera manual con depósito', 'jardin', 'L/uso', NULL, NULL, 'Medición declarada por el usuario', NULL, NULL, 'Indica el volumen vertido por sesión, incluidos llenados completos y fracciones.', false, true, 'TOTAL', false)
ON CONFLICT (nombre) DO NOTHING;

ALTER TABLE referencias_consumo
  DROP CONSTRAINT IF EXISTS referencias_consumo_esquema_check,
  ADD CONSTRAINT referencias_consumo_esquema_check CHECK (esquema IN ('OMS_2003','OMS_2020','PROPUESTA_PROYECTO','COMPARATIVO'));
INSERT INTO referencias_consumo (esquema, nivel, litros_pp_dia_min, litros_pp_dia_max, fuente, anio, nota) VALUES
('OMS_2020', 'Acceso insuficiente', NULL, 5.3, 'OMS, Domestic water quantity, service level and health, 2.ª ed., tabla S1', '2020', 'Puede ser menor a 5.3 L/persona/día. La cifra de hidratación incluye alimentos y corresponde a condiciones específicas.'),
('OMS_2020', 'Acceso básico', NULL, 20, 'OMS, Domestic water quantity, service level and health, 2.ª ed., tabla S1', '2020', 'El promedio difícilmente supera 20 L/persona/día.'),
('OMS_2020', 'Acceso intermedio', 50, 50, 'OMS, Domestic water quantity, service level and health, 2.ª ed., tabla S1', '2020', 'Aproximadamente 50 L/persona/día.'),
('OMS_2020', 'Acceso óptimo', 100, NULL, 'OMS, Domestic water quantity, service level and health, 2.ª ed., tabla S1', '2020', 'Promedio superior a 100 L/persona/día.')
ON CONFLICT (esquema, nivel) DO NOTHING;

ALTER TABLE recomendaciones ADD COLUMN IF NOT EXISTS escenario TEXT
  CHECK (escenario IN ('ENJABONAR','CARGA_COMPLETA','CUBETA','MICROIRRIGACION'));
UPDATE recomendaciones SET escenario = 'ENJABONAR', formula = 'Caudal × minutos evitados × duchas por semana × habitantes ÷ 7'
 WHERE actividad = 'ducha' AND texto = 'Cierra la llave mientras te enjabonas.';
UPDATE recomendaciones SET escenario = 'CARGA_COMPLETA', formula = 'máx(0, ciclos base × L/ciclo base − ciclos nuevos × L/ciclo nuevo) ÷ 7',
  fuente = 'EPA WaterSense, Start Saving'
 WHERE actividad = 'lavado_ropa' AND texto = 'Usa la lavadora solo con carga completa.';
UPDATE recomendaciones SET escenario = 'CUBETA',
  formula = 'máx(0, L por sesión base − L por sesión alternativos) × sesiones semanales ÷ 7',
  aplica_ids = ARRAY(SELECT id_metodo_riego FROM metodo_riego WHERE uso = 'jardin'
    AND (nombre LIKE 'Manguera%' OR nombre LIKE 'GEKA 51.5300%' OR nombre = 'Regadera de mano para jardín') ORDER BY id_metodo_riego)
 WHERE actividad = 'riego' AND texto = 'Riega con cubeta en vez de manguera.';
INSERT INTO recomendaciones (actividad, texto, condicion, ahorro_min, ahorro_max, unidad, formula,
                             tipo_dato, fuente, aplica_ids, por_uso, escenario)
SELECT 'riego', 'Compara la aspersión convencional con microirrigación.',
  'La alternativa debe cubrir la misma zona y demanda de agua.', 20, 50, '% del consumo de riego por aspersión',
  '20–50% del consumo base de riego por aspersión convencional', 'CITADO',
  'EPA WaterSense, Microirrigation (EPA-832-F-23-016, 2023)', ARRAY(SELECT id_metodo_riego FROM metodo_riego
  WHERE aspersion_convencional ORDER BY id_metodo_riego), 'PCT_ACTIVIDAD', 'MICROIRRIGACION'
WHERE NOT EXISTS (SELECT 1 FROM recomendaciones WHERE escenario = 'MICROIRRIGACION');

COMMIT;
