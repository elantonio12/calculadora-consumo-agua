-- Carga de catálogos (RF-05, RF-07) desde "Investigación con fuentes" (5 dic 2026).
-- Cada fila conserva su fuente y año. Lo PENDIENTE del documento se carga con
-- litros_min = litros_max = NULL: la app solo debe ofrecer opciones con litros_min IS NOT NULL
-- (salvo que pida el volumen al usuario). Conversión del documento: 1 galón = 3.785 L.
-- Ejecutar DESPUÉS de schema.sql. Es de una sola corrida (no es idempotente).

BEGIN;

-- ===== 1.1 Duchas (L/min) =====
INSERT INTO tipo_regadera (nombre, litros_min, litros_max, fuente, anio, origen, nota) VALUES
('Regadera certificada NOM-008: de 4 a 10 L/min', 4, 10,
 'NOM-008-CONAGUA-1998, mod. DOF 21 jul 2009, Tabla 2', '1998 / mod. 2009', 'NORMA_MX',
 'Gasto mínimo 4 y máximo 10 L/min a cualquier presión. Etiqueta sugerida en la app: "certificada NOM-008: hasta 10 L/min".'),
('Regadera ecológica (menos de 3.8 L/min)', 3.8, 3.8,
 'NOM-008-CONAGUA-1998, mod. 2009, nota de la Tabla 2', '2009', 'NORMA_MX',
 'El documento da "< 3.8 L/min": 3.8 es una COTA SUPERIOR, no un valor medido.'),
('Regadera de bajo consumo (PROFECO)', 9, 15,
 'PROFECO, "Aprovecha el agua de lluvia y ahorra" (gob.mx, reproduce tips de CONAGUA)', 's.f.', 'OFICIAL_MX',
 'Conflicto con la NOM: el máximo normativo es 10 L/min y aquí el rango llega a 15 (el documento no lo reconcilia).'),
('Regadera convencional / antigua sin limitador (PROFECO)', 26, 30,
 'PROFECO, "Aprovecha el agua de lluvia y ahorra" (gob.mx)', 's.f.', 'OFICIAL_MX',
 'Conflicto con la NOM-008 (máx. 10 L/min): PROFECO describe el parque instalado antiguo, la NOM fija el límite de productos certificados. Mostrar ambas opciones etiquetadas.'),
('Regadera ahorradora de 8 L/min (ej. Helvex H-3003-8)', 8, 8,
 'Ficha técnica Helvex, vía "Muebles ahorradores en viviendas"', 's.f.', 'FABRICANTE',
 'Ejemplo comercial; no ofrecer como opción genérica.'),
('Regadera de mano de ducha (ej. Urrea 2024.2)', 2.97, 6.56,
 'Ficha técnica Urrea 2024.2 (presión de 0.2 a 3.0 kg/cm2)', '2024', 'FABRICANTE',
 'Ejemplo comercial. No confundir con la regadera de mano de JARDÍN (pendiente en riego): son actividades distintas.');

-- ===== 1.2 Lavadora (L/ciclo, carga completa, ciclo normal) =====
INSERT INTO tipo_lavadora (nombre, litros_min, litros_max, fuente, anio, origen, nota) VALUES
('Carga superior con agitador', 72, 98,
 'Consumer Reports, vía AguaEnCasa MX', 's.f. (actualizado 2026)', 'EEUU',
 'Pruebas de EE. UU. con carga media de unos 3.6 kg; el consumo real depende del ciclo, nivel de agua y carga.'),
('Carga superior de alta eficiencia / impulsor', 45, 64,
 'Consumer Reports, vía AguaEnCasa MX', 's.f.', 'EEUU', NULL),
('Carga frontal', 26, 26,
 'Consumer Reports, vía AguaEnCasa MX', 's.f.', 'EEUU',
 'Valor aproximado (~26 L) a partir de UN solo modelo probado.'),
('Lavadora antigua (hace ~20 años), carga superior', 150, 150,
 'Consumer Reports, vía AguaEnCasa MX', 's.f.', 'EEUU',
 'El documento da "> 150 L/ciclo": 150 es una COTA INFERIOR.'),
('Tamaño completo con certificación ENERGY STAR', 53, 53,
 'EPA ENERGY STAR, "Clothes Washers"', '2018', 'EEUU', 'Valor aproximado (~53 L).'),
('Lavadora estándar (comparación ENERGY STAR)', 76, 76,
 'EPA ENERGY STAR, "Clothes Washers"', '2018', 'EEUU', 'Valor aproximado (~76 L).'),
('Semiautomática / doble tina', NULL, NULL,
 'Pendiente: sin mediciones fiables publicadas', NULL, NULL,
 'PENDIENTE. Muy común en México. NOM-005-ENER-2016 regula energía y etiqueta el FCA, pero no fija litros por ciclo por tipo.');

-- ===== 1.3 Lavado de trastes (L/lavado) =====
INSERT INTO metodo_trastes (nombre, litros_min, litros_max, fuente, anio, origen, nota) VALUES
('A mano, llave abierta', 100, 100,
 'Univ. de Bonn, estudio Stamminger, vía Choice / ENERGY STAR', 'desde ~2000s', 'ESTUDIO',
 'Media de ~100 L para la misma vajilla que un lavavajillas lleno (144 piezas); el rango según la técnica es 33-440 L.'),
('A mano, en tarja llena (método de dos cubetas)', 19, 19,
 'Estimación del método de dos cubetas, fuentes secundarias de EE. UU. (5 gal)', 's.f.', 'OTRA',
 'Valor aproximado (~19 L). Fuente secundaria.'),
('A mano, en tarja llena (volumen de la tarja del usuario)', NULL, NULL,
 'Pendiente: coeficiente oficial mexicano no localizado en CONAGUA ni PROFECO', NULL, NULL,
 'PENDIENTE. No llenar con el 20-40 L de blogs. Pedir al usuario el volumen de su tarja (volumen_usuario_l).'),
('Lavavajillas certificado ENERGY STAR', 13.2, 13.2,
 'ENERGY STAR (3.5 gal)', 'antes de 2023', 'EEUU',
 'El documento da "hasta 13.2 L/ciclo": 13.2 es una COTA SUPERIOR. Criterio anterior a jul 2023.'),
('Lavavajillas moderno (144 piezas)', 13, 13,
 'Univ. de Bonn, vía Choice', 's.f.', 'ESTUDIO', 'Valor aproximado (~13 L).'),
('Lavavajillas, rango general moderno', 10, 15,
 'Varias fuentes secundarias', 's.f.', 'OTRA', NULL),
('Lavavajillas compacto (ej. AVERA DW01, 4 servicios)', 5, 5,
 'Ficha comercial AVERA, vía El Universal', '2025', 'FABRICANTE', 'Ejemplo comercial; no ofrecer como opción genérica.');

-- ===== 1.4 Sanitario (L/descarga) =====
INSERT INTO tipo_sanitario (nombre, litros_min, litros_max, fuente, anio, origen, nota) VALUES
('Tanque convencional antiguo (referencia CONAGUA)', 16, 16,
 'CONAGUA, tips para el cuidado del agua, vía PROFECO (gob.mx)', 's.f. (tips 2025)', 'OFICIAL_MX', NULL),
('Tanque convencional antiguo (otras fuentes)', 10, 20,
 'CONDUSEF / Propiedades.com; Agua.org.mx', 'varias (2011-)', 'OTRA', NULL),
('Inodoro nuevo, máximo normativo vigente', 6.0, 6.0,
 'NOM-002-CONAGUA-2021, 4.30.3 y 5.5.2 (DOF 29 nov 2022)', '2021', 'NORMA_MX',
 'Sustituye a la NOM-009-CONAGUA-2001 (ya fijaba 6 L). No usar 4.5 L como límite vigente (propuesta de 2020 que no se volvió norma).'),
('Inodoro "de 4 litros"', 3.9, 3.9,
 'NOM-002-CONAGUA-2021, 4.30.1', '2021', 'NORMA_MX', 'Máximo 3.9 L.'),
('Inodoro "de 5 litros"', 4.8, 4.8,
 'NOM-002-CONAGUA-2021, 4.30.2', '2021', 'NORMA_MX', 'Máximo 4.8 L.'),
('Doble descarga (definición normativa)', 4.2, 6.0,
 'NOM-002-CONAGUA-2021, 4.30.4', '2021', 'NORMA_MX',
 'Descarga reducida 4.2 L / completa 6.0 L, guardados como rango. La app debe decidir cómo combinarlas (p. ej. usuario indica cuántas usa de cada una).'),
('Doble descarga comercial (ej. FONCER Atenea/Thor)', 3.5, 6.0,
 'Ficha técnica FONCER, certificada NOM-002-CONAGUA-2021', '2024', 'FABRICANTE',
 'Reducida 3.5 L / completa 6.0 L. Ejemplo comercial.'),
('Sanitario ahorrador (ej. Helvex Sustenta 2.5)', 2.5, 2.5,
 'Helvex, vía BioPlanet', '2023', 'FABRICANTE', 'Valor aproximado (~2.5 L). Ejemplo comercial.'),
('Grado Ecológico CONAGUA', 5, 5,
 'CONAGUA, vía Agua.org.mx', '2011', 'OFICIAL_MX',
 'El documento da "< 5 L": 5 es una COTA SUPERIOR.');

-- ===== 1.5 Riego (L/min o L/uso) =====
INSERT INTO metodo_riego (nombre, uso, unidad, litros_min, litros_max, fuente, anio, origen, nota) VALUES
('Manguera abierta regando (SAMAPA, 1,800 L/h)', 'jardin', 'L/min', 30, 30,
 'SAMAPA, "Cultura del Agua"', 's.f.', 'OPERADOR_MX',
 'CONFLICTO con la fila de UNITEC (1,000 L/h): depende de presión, diámetro y apertura de la llave. Cifra divulgativa, no medición normalizada. Mostrar ambas.'),
('Manguera, riego de jardín (UNITEC, 1,000 L/h)', 'jardin', 'L/min', 16.7, 16.7,
 'UNITEC, "10 formas en las que desperdicias agua"', 's.f.', 'OTRA',
 'CONFLICTO con la fila de SAMAPA (1,800 L/h). Cifra divulgativa, no medición normalizada.'),
('Manguera lavando un auto', 'auto', 'L/min', 33.3, 33.3,
 'SAMAPA, "Cultura del Agua" (500 L en 15 min)', 's.f.', 'OPERADOR_MX',
 'Es lavado de auto, no riego de jardín: la calculadora de jardín no la ofrece.'),
('Cubeta lavando un auto (dos cubetas)', 'auto', 'L/uso', 50, 50,
 'SAMAPA (dos cubetas)', 's.f.', 'OPERADOR_MX',
 'Otra fuente, SIMAS Torreón vía Telediario (2026), da 40 L con dos cubetas de 20 L. Es lavado de auto, no riego de jardín.'),
('Regadera de mano para jardín', 'jardin', 'L/min', NULL, NULL,
 'Pendiente: sin fuente localizada', NULL, NULL,
 'PENDIENTE. No confundir con la regadera de mano de ducha.'),
('Cubeta para riego de jardín', 'jardin', 'L/uso', NULL, NULL,
 'Pendiente: sin fuente localizada (solo existe la referencia de lavado de auto)', NULL, NULL,
 'PENDIENTE. Litros por uso = número de cubetas x volumen de la cubeta del usuario (volumen_usuario_l). No suponer 10, 19 o 20 L.'),
('Aspersor / riego por goteo', 'jardin', 'L/min', NULL, NULL,
 'Pendiente: sin fuente localizada', NULL, NULL, 'PENDIENTE.');

-- ===== 2. Referencias para clasificar el consumo (L por persona al día) =====
-- 2.1 Niveles de servicio OMS (Howard & Bartram, WHO/SDE/WSH/03.02, Tabla S1, 2003)
INSERT INTO referencias_consumo (esquema, nivel, litros_pp_dia_min, litros_pp_dia_max, fuente, anio, nota) VALUES
('OMS_2003', 'Sin acceso', 0, 5,
 'Howard & Bartram, Domestic Water Quantity, Service Level and Health, WHO/SDE/WSH/03.02, Tabla S1', '2003',
 'El documento da "< 5 L/persona/día": 5 es cota superior.'),
('OMS_2003', 'Acceso básico', 20, 20,
 'Howard & Bartram, WHO/SDE/WSH/03.02, Tabla S1', '2003', 'Valor aproximado (~20 L).'),
('OMS_2003', 'Acceso intermedio', 50, 50,
 'Howard & Bartram, WHO/SDE/WSH/03.02, Tabla S1', '2003', 'Valor aproximado (~50 L).'),
('OMS_2003', 'Acceso óptimo', 100, NULL,
 'Howard & Bartram, WHO/SDE/WSH/03.02, Tabla S1; Guías OMS de calidad del agua potable, cap. 5 (100-200)', '2003',
 '100 L/persona/día y más. Pendiente revisar la 2.ª edición de la OMS (2020, ISBN 978-92-4-001524-1) para confirmar si mantiene los umbrales.'),
('OMS_2003', 'Mínimo fisiológico (hidratación y cocina)', 7.5, 7.5,
 'Howard & Bartram, WHO/SDE/WSH/03.02, resumen ejecutivo', '2003', NULL),
('COMPARATIVO', 'Síntesis ONU/OHCHR "50 a 100 L para necesidades básicas"', 50, 100,
 'ONU/OHCHR, El derecho al agua, citando a la OMS; recogido por CNDH, Cámara de Diputados y SEMARNAT/CONAGUA', '2010',
 'SÍNTESIS de ONU/OHCHR, NO es cita textual de la OMS (en la OMS 2003, 50 L es el acceso intermedio y 100 L el óptimo). Citarla así.');

-- 2.4 Propuesta de clasificación del proyecto (NO es norma oficial)
INSERT INTO referencias_consumo (esquema, nivel, litros_pp_dia_min, litros_pp_dia_max, fuente, anio, nota) VALUES
('PROPUESTA_PROYECTO', 'Bajo', 0, 50,
 'Propuesta del proyecto, construida sobre los niveles OMS 2003', '2026',
 'Menos de 50 L/persona/día. Aclarar en la app: consumir poco no siempre es ahorrar, puede ser falta de acceso al agua.'),
('PROPUESTA_PROYECTO', 'Moderado', 50, 100,
 'Propuesta del proyecto, construida sobre los niveles OMS 2003', '2026', 'De 50 a 100 L/persona/día (el 100 exacto cae en Moderado).'),
('PROPUESTA_PROYECTO', 'Alto', 100, NULL,
 'Propuesta del proyecto, construida sobre los niveles OMS 2003', '2026', 'Más de 100 L/persona/día.'),
('PROPUESTA_PROYECTO', 'Muy alto (opcional)', 200, NULL,
 'Propuesta del proyecto; sobre el rango óptimo 100-200 de las Guías OMS', '2026',
 'Más de 200 L/persona/día. OPCIONAL y traslapa con Alto. La columna estimaciones.nivel solo admite BAJO/MODERADO/ALTO.');

-- 2.2 Promedio nacional: es SUMINISTRO, no consumo en el hogar
INSERT INTO referencias_consumo (esquema, nivel, litros_pp_dia_min, litros_pp_dia_max, fuente, anio, nota) VALUES
('COMPARATIVO', 'Suministro nacional per cápita (2020)', 240, 240,
 'CONAGUA, datos SNIARN/SEMARNAT, vía El Economista', '2020',
 'Dato oficial comparable para la calculadora; etiquetar como SUMINISTRO (incluye pérdidas, usos no domésticos y agua no contabilizada).'),
('COMPARATIVO', 'Suministro nacional per cápita (1996)', 348.3, 348.3,
 'CONAGUA, datos SNIARN/SEMARNAT, vía El Economista', '1996', 'Punto de comparación: bajó 31% desde entonces. Suministro.'),
('COMPARATIVO', 'Suministro nacional per cápita (2015)', 250, 250,
 'SEMARNAT, Informe de la Situación del Medio Ambiente en México, datos SINA/CONAGUA', '2015', 'Suministro.'),
('COMPARATIVO', 'Suministro nacional per cápita (2011)', 252, 252,
 'SEMARNAT, Informe 2012, datos CONAGUA', '2011', 'Suministro.'),
('COMPARATIVO', 'Consumo citado en prensa (Numeragua 2022)', 359, 359,
 'El Universal Edomex, citando Numeragua 2022 (CONAGUA/SINA)', '2022',
 'NO usar como referencia doméstica: no define su base y es incompatible con el suministro de 240 L de 2020.'),
('COMPARATIVO', 'Consumo citado en prensa (ONU-Hábitat)', 366, 366,
 'ONU-Hábitat, vía El Economista / Proceso', 's.f.',
 'NO usar como referencia doméstica: no define su base y es incompatible con el suministro de 240 L de 2020.'),
('COMPARATIVO', 'Consumo doméstico citado en prensa (autoridades federales)', 125, 125,
 'Autoridades federales, vía Infobae, sin documento primario localizado', '2024',
 'Sin documento primario: tratar con cautela.');

-- 2.3 Ciudad de México: no hay un promedio único (rango documentado 137 a 380 L)
INSERT INTO referencias_consumo (esquema, nivel, litros_pp_dia_min, litros_pp_dia_max, fuente, anio, nota) VALUES
('COMPARATIVO', 'CDMX: dotación promedio SACMEX (16 alcaldías)', 150, 150,
 'SACMEX, vía Ibero/Centrus y Congreso CDMX', '2024', 'Etiquetar como DOTACIÓN. Si se usa una sola cifra para CDMX, que sea esta.'),
('COMPARATIVO', 'CDMX: consumo medido en viviendas con servicio medido', 137, 137,
 'Ibero/Centrus, con datos abiertos de CDMX e INEGI, Censo 2020', '2024',
 'Aplica a ~50% de las viviendas. 23.1% de las viviendas consume menos de 100 L/persona/día y 8.4% más de 380 L/persona/día.'),
('COMPARATIVO', 'CDMX: consumo citado (CONAGUA, Estadísticas del Agua 2023-2024)', 300, 300,
 'Estadísticas del Agua en México 2023-2024 (CONAGUA), vía iniciativa del Congreso CDMX', '2023-2024', 'Valor aproximado (~300 L).'),
('COMPARATIVO', 'CDMX: consumo citado (UAM)', 307, 307,
 'UAM, vía El Economista', '2025', NULL),
('COMPARATIVO', 'CDMX: consumo citado (SACMEX, Excélsior)', 177, 177,
 'SACMEX, vía Excélsior', '2024', NULL),
('COMPARATIVO', 'CDMX: 380 L citado como "promedio SACMEX"', 380, 380,
 'SACMEX, vía Ibero, El Economista y Congreso CDMX', '2024',
 'En el análisis de Ibero, 380 L corresponde al 8.4% de viviendas de MAYOR consumo, NO al promedio. No fijar "promedio CDMX = 380 L".');

COMMIT;
