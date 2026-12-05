-- Recomendaciones y ahorros (RF-03, RF-08) desde la sección 3 de "Investigación con fuentes" (5 dic 2026).
-- tipo_dato: CITADO = cifra textual de la fuente; DERIVADO = aritmética entre valores citados
-- (la app debe mostrar la fórmula); SIN_CIFRA = la fuente solo da la recomendación;
-- PENDIENTE = sin fuente para cuantificarla.
-- Ejecutar DESPUÉS de migracion_recomendaciones.sql (o de schema.sql v2 actualizado).

BEGIN;

-- ===== Ducha =====
INSERT INTO recomendaciones (actividad, texto, condicion, ahorro_min, ahorro_max, unidad, formula, tipo_dato, fuente, nota) VALUES
('ducha', 'Acorta tu ducha 5 minutos.',
 'Regadera certificada NOM-008 en su máximo (10 L/min)', 50, 50, 'L/ducha',
 '5 min x 10 L/min', 'DERIVADO', 'NOM-008-CONAGUA-1998 (mod. 2009)', NULL),
('ducha', 'Acorta tu ducha 5 minutos.',
 'Regadera de bajo consumo (9-15 L/min)', 45, 75, 'L/ducha',
 '5 min x 9-15 L/min', 'DERIVADO', 'PROFECO, gob.mx', NULL),
('ducha', 'Acorta tu ducha 5 minutos.',
 'Regadera convencional / antigua (26-30 L/min)', 130, 150, 'L/ducha',
 '5 min x 26-30 L/min', 'DERIVADO', 'PROFECO, gob.mx', NULL),
('ducha', 'Cambia a una regadera de bajo consumo.',
 'Regadera convencional / antigua', 60, 60, '% del consumo de la ducha',
 '9-15 L/min frente a 26-30 L/min', 'CITADO', 'PROFECO, gob.mx',
 'Aproximadamente 60% del consumo; es una cifra porcentual, no litros.'),
('ducha', 'Cambia a una regadera ahorradora de 8 L/min.',
 'Regadera en el máximo normativo de 10 L/min', 20, 20, 'L por cada 10 min de ducha',
 '(10 - 8) L/min x 10 min', 'DERIVADO', 'Helvex frente a NOM-008-CONAGUA',
 'El 8 L/min es de una ficha comercial (Helvex H-3003-8).'),
('ducha', 'Cierra la llave mientras te enjabonas.',
 'Cualquier regadera', NULL, NULL, NULL,
 NULL, 'SIN_CIFRA', 'CONAGUA, tips 2025', 'Recomendación sin litros cuantificados en la fuente.');

-- ===== Lavadora =====
INSERT INTO recomendaciones (actividad, texto, condicion, ahorro_min, ahorro_max, unidad, formula, tipo_dato, fuente, nota) VALUES
('lavado_ropa', 'Cambia a un modelo con certificación ENERGY STAR.',
 'Lavadora estándar (~76 L/ciclo)', 23, 23, 'L/ciclo',
 '~76 L - ~53 L (aprox. 30%)', 'DERIVADO', 'EPA ENERGY STAR, 2018',
 'Pruebas de EE. UU.; el consumo real depende del ciclo, el nivel de agua y la carga.'),
('lavado_ropa', 'Cambia a una lavadora de carga frontal.',
 'Lavadora de carga superior con agitador (72-98 L/ciclo)', 46, 72, 'L/ciclo',
 '72-98 L - ~26 L', 'DERIVADO', 'Consumer Reports, vía AguaEnCasa MX',
 'El ~26 L sale de un solo modelo probado.'),
('lavado_ropa', 'Cambia a una lavadora de carga superior de alta eficiencia.',
 'Lavadora de carga superior con agitador (72-98 L/ciclo)', 8, 53, 'L/ciclo',
 '72-98 L - 45-64 L (por rangos)', 'DERIVADO', 'Consumer Reports, vía AguaEnCasa MX', NULL),
('lavado_ropa', 'Usa la lavadora solo con carga completa.',
 'Cualquier lavadora', NULL, NULL, NULL,
 NULL, 'PENDIENTE', 'CONAGUA y PROFECO (solo recomendación cualitativa)',
 'Pendiente en litros: no hay cifra en las fuentes.');

-- ===== Sanitario =====
INSERT INTO recomendaciones (actividad, texto, condicion, ahorro_min, ahorro_max, unidad, formula, tipo_dato, fuente, nota) VALUES
('sanitario', 'Cambia tu inodoro de tanque antiguo por uno nuevo de 6 L.',
 'Tanque convencional antiguo (16 L)', 10, 10, 'L/descarga',
 '16 L - 6 L', 'CITADO', 'CONAGUA, tips, vía PROFECO',
 'El documento no lo marca como cálculo derivado.'),
('sanitario', 'Usa la descarga reducida de tu doble descarga.',
 'Inodoro de doble descarga normativo (4.2 / 6.0 L)', 1.8, 1.8, 'L/descarga',
 '6.0 L - 4.2 L', 'DERIVADO', 'NOM-002-CONAGUA-2021, 4.30.4', NULL),
('sanitario', 'Usa la descarga reducida de tu doble descarga.',
 'Doble descarga comercial (3.5 / 6.0 L)', 2.5, 2.5, 'L/descarga',
 '6.0 L - 3.5 L', 'DERIVADO', 'Ficha FONCER, 2024', NULL),
('sanitario', 'Cambia a un inodoro de doble descarga y usa la reducida.',
 'Tanque convencional antiguo (16 L)', 12.5, 12.5, 'L/descarga',
 '16 L - 3.5 L', 'DERIVADO', 'Ficha FONCER (2024) y CONAGUA', NULL),
('sanitario', 'Cambia a un inodoro ahorrador de 2.5 L.',
 'Inodoro de 6 L', 3.5, 3.5, 'L/descarga',
 '6 L - 2.5 L', 'DERIVADO', 'Helvex Sustenta 2.5, 2023', NULL);

-- ===== Trastes =====
INSERT INTO recomendaciones (actividad, texto, condicion, ahorro_min, ahorro_max, unidad, formula, tipo_dato, fuente, nota) VALUES
('lavado_trastes', 'Lava en tarja llena o con el método de dos cubetas, no con la llave abierta.',
 'Lavas a mano con la llave abierta (~100 L)', 81, 81, 'L/lavado',
 '~100 L - ~19 L', 'DERIVADO', 'Univ. de Bonn y método de dos cubetas',
 'El gasto a mano varía de 33 a 440 L, así que el rango real es amplio.'),
('lavado_trastes', 'Usa el lavavajillas, siempre lleno, en vez de lavar a mano.',
 'Lavas a mano con la llave abierta (~100 L)', 87, 87, 'L/lavado',
 '~100 L - ~13 L', 'DERIVADO', 'Univ. de Bonn y ENERGY STAR', NULL),
('lavado_trastes', 'Enjabona todos los trastes en una sola tanda y luego enjuaga.',
 'Lavas a mano', NULL, 25, 'L/enjuague',
 NULL, 'CITADO', 'PROFECO/CONAGUA, gob.mx', 'La fuente dice "hasta 25 L": solo hay máximo.');

-- ===== Riego =====
INSERT INTO recomendaciones (actividad, texto, condicion, ahorro_min, ahorro_max, unidad, formula, tipo_dato, fuente, nota) VALUES
('riego', 'Riega con cubeta en vez de manguera.',
 'Riego de jardín con manguera', NULL, NULL, NULL,
 NULL, 'PENDIENTE', 'Sin fuente localizada para jardín',
 'La cubeta se mide por uso (litros por cubeta), no por minuto; falta una cifra de jardín.');

COMMIT;
