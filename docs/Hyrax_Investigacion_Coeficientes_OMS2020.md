# Hyrax — Investigación complementaria de coeficientes y OMS 2020

Consulta: 6 de diciembre de 2026.

## 1. Alcance y decisiones

Investigación complementaria al Milestone 2 de Hyrax. Atiende el RF-05 (cálculo), RF-07 (comparación orientativa), RF-08 (ahorro) y RNF-06 (exactitud). Se revisó el ZIP 533a4fc, en especial seed_catalogos.sql, seed_recomendaciones.sql, catalogos.js y shared/calculo.mjs. No se verificaron cambios posteriores de Luis o Codex.

Los datos del catálogo deben conservar fuente, año, unidad y condiciones. Un valor de fabricante no representa toda una categoría; los valores medidos por el usuario no son mediciones independientes del sistema. El punto medio de un intervalo es una convención matemática y no una media observada.

Lavadora semiautomática: la ficha Euromaid ETTW800, capacidad nominal 8 kg, informa 111 L por lavado en programa Normal (lavado H y enjuague L), versión 20221118 [3]. Su manual permite repetir enjuagues [12]. Registrar 111/111 L/ciclo solo como ejemplo de ese modelo y ofrecer medición del ciclo completo en otros equipos.

Como antecedente mexicano, PROFECO 1998 [2] presenta resultados de nueve semiautomáticas de impulsor de 10.23 a 21.9 L/kg de ropa lavada; son extremos de esa muestra histórica, no un estándar actual. Para 4 kg, una extrapolación orientativa es 40.92 a 87.60 L (punto medio 64.26); no usar como default de toda lavadora. La NOM-005-ENER-2016 [11] no establece un valor universal de L/ciclo para esa categoría.

Método preferido para equipos desconocidos: sumar los litros de agua nueva de lavado, enjuagues y cualquier otro llenado, sin contabilizar dos veces el agua reutilizada. Consumo diario = L/ciclo × cargas semanales / 7.

## 2. Riego de jardín

Regadera de mano conectada a manguera: GEKA 51.5300 [4], 17, 24 y 30 L/min a 1, 2 y 3 bar, respectivamente, con válvula abierta. Si se desconoce la presión pero se elige este modelo, intervalo 17–30 y punto medio aritmético 23.5; 24 es el dato de 2 bar, no el punto medio. EWU-Aqua 72027 y CL90860000 [5] tienen máximo de 16 L/min a 4 bar: no convertir ese máximo en un promedio o rango medido. Ofrecer caudal propio como opción preferente.

Regadera manual con depósito o cubeta: calcular L/uso a partir de litros realmente vertidos (capacidad × número de llenados completos, más fracciones). No confundirla con la regadera de ducha ni la boquilla de manguera.

Aspersor: Hunter SRM [6,13], 1.4–16.7 L/min por aspersor, según boquilla y presión. Punto medio 9.05 L/min solo si se usa el intervalo de esa familia. Ejemplo de boquilla 0.50: 1.4 a 2.3 L/min entre 1.7 y 3.8 bar. Si se usa el caudal de una zona ya medido, no multiplicarlo nuevamente por cabezales.

Goteo: Rain Bird Xeri-Bug [7] XB-05PC 2 L/h, XB-10PC 4 L/h, XB-20PC 8 L/h por emisor, presión 1–3.5 bar. Son opciones discretas. No sustituir 4 L/h por un punto medio ficticio de 5 L/h para un modelo conocido. Para emisores mixtos, sumar sus caudales.

Fórmulas: riego diario = sesiones/semana × minutos/sesión × caudal total L/min / 7. Goteo diario = sesiones/semana × minutos/sesión × suma de caudales L/h / (60 × 7). Riego por volumen diario = sesiones/semana × litros por sesión / 7.

Medición propia [9]: llenar un recipiente de volumen conocido V durante t segundos a la apertura habitual; caudal = 60 × V/t L/min. Ejemplo: 10 L en 40 s = 15 L/min. Se recomienda repetir y registrar mínimo y máximo si se desea un intervalo.

## 3. OMS 2020 y ahorro

La OMS [1] revisa los niveles de acceso al agua: insuficiente (puede ser menor a 5.3 L/persona/día); básico (promedio difícilmente mayor de 20); intermedio (aproximadamente 50); óptimo (promedio superior a 100). Son niveles de servicio, acceso y disponibilidad, no límites máximos de consumo ni metas de ahorro.

La estimación de 5.3 L/persona/día corresponde a hidratación incluida la aportación de alimentos, considerando grupos vulnerables y condiciones de actividad y temperatura específicas; no es una meta de consumo doméstico ni de agua a beber por todas las personas. El dato de 7.5 L aparece en el contexto de emergencia de corta duración (sección 7.3). No trasladar ese valor como mínimo fisiológico general.

Hyrax puede mantener su clasificación propia: bajo <50; moderado 50 a 100 inclusive; alto >100 L/persona/día. Identificarla expresamente como propuesta orientativa del proyecto, no clasificación de la OMS. El resultado solo cubre cinco actividades; no mide el total del domicilio ni la suficiencia de acceso. Guardar versiones históricas y no reclasificar retrospectivamente.

Ahorro sin cifra: cerrar la llave al enjabonarse: A = caudal × minutos de flujo evitados × duchas por persona por semana × habitantes / 7. Si no se conoce el tiempo evitado, mantener recomendación cualitativa. No sumar de nuevo el ahorro si el tiempo de flujo ya descontó ese intervalo.

Cargas completas [10]: comparar número de ciclos necesarios para la misma cantidad de ropa; A = max(0, ciclos_base × L/ciclo_base − ciclos_nuevo × L/ciclo_nuevo) / 7. Si el volumen por ciclo es igual, simplificar a ciclos evitados × L/ciclo / 7. No recomendar sobrecarga.

Riego con cubeta frente a manguera: A = max(0, volumen base − volumen alternativo) × sesiones/semana / 7; comparar la misma tarea y demanda de agua de las plantas. EPA [8] indica un potencial de 20–50% para microirrigación frente a aspersión convencional; aplicar solo a ese escenario comparable, no a todo el hogar ni a cualquier manguera.

Todo ahorro debe estar entre 0 y el consumo base de la actividad. Recalcular escenario con el mismo criterio; si la alternativa consume más, mostrar 0 de ahorro y explicar el incremento. No sumar recomendaciones que se solapen.

## 4. Implementación y criterios de aceptación

Actualizar mediante migración incremental posterior a las migraciones de Luis y V3; no ejecutar semillas completas sobre una base poblada. Conservar IDs históricos. Actualizar también el proceso de instalación limpia. Inspeccionar primero el estado actual del repositorio y las tablas; los nombres o restricciones pueden haber cambiado.

En el ZIP 533a4fc, catalogos.js filtra FABRICANTE y valores NULL; añadir opciones comerciales explícitas sin convertirlas en genéricas, y habilitar opciones de valor medido con validación. Para semiautomática, agregar entrada litros/ciclo; para manguera, caudal L/min; para aspersor, caudal por cabezal y número o caudal total; para goteo, L/h y cantidad de emisores (o caudal total). Mantener unidades inequívocas y persistir nuevas respuestas y resultado histórico.

Actualizar la consulta de referencias OMS_2020 y la interfaz, conservando OMS_2003 como histórico si corresponde. Mantener PROPUESTA_PROYECTO separado. No introducir categorías nuevas en nivel sin revisar restricciones. Incluir fuente y tipo de dato en API y visualización; no tratar NULL como cero.

El servidor debe calcular con catálogo verificado o entradas medidas validadas y conservar el criterio. Validar números finitos, límites razonables documentados, unidades, frecuencia y cantidad de emisores; nunca aceptar totales calculados por el cliente como autoritativos. Los datos medidos por el usuario son declaraciones y deben etiquetarse como tales.

Casos de prueba propuestos (no ejecutados): 111 L/ciclo × 4 cargas/semana = 444 L/semana; GEKA 10 min × 2 sesiones/semana = 340/470/600 L/semana; Hunter SRM 2 cabezales × 10 min × 2 sesiones = 56/362/668 L/semana; 10 goteros de 4 L/h × 30 min × 3 sesiones = 60 L/semana. Clasificación 49.99/50/100/100.01 = bajo/moderado/moderado/alto. Ahorro nunca negativo ni superior al consumo base. Probar edición e historial antiguo, migración repetida y datos inválidos.

Limitación: no se identificó un coeficiente universal actual de México para semiautomáticas o boquillas de jardín. Se propone usar modelos documentados o medición, no llenar huecos con datos inventados. Los PDF originales se enlazan en el índice; el entorno no permitió descargarlos como archivos binarios. Este informe es una síntesis propia, no una reproducción de documentos oficiales.

## Referencias

[1] Howard, G., Bartram, J., Williams, A., Overbo, A., Fuente, D. y Geere, J. (2020). Domestic water quantity, service level and health, 2nd ed. OMS. ISBN 978-92-4-001524-1. Tabla S1, p. x (PDF p. 12); tabla 11 y sección 3.4.
https://iris.who.int/bitstream/handle/10665/338044/9789240015241-eng.pdf

[2] PROFECO (abril 1998). Revista del Consumidor, núm. 254. Estudio de lavadoras, apartado Lavadoras semiautomáticas con impulsor y tabla de calificación (suplemento).
https://bibliotecadelconsumidor.profeco.gob.mx/media/revistas/RC-254%20Abril%201998.pdf

[3] Euromaid (18 nov. 2022). ETTW800 8kg Twin Tub Washing Machine, ficha de especificaciones, p. 3; programa Normal, lavado H, enjuague L.
https://www.euromaid.com/sites/g/files/emiian466/files/2022-11/Spec%20Sheet%20-%208kg%20Twin%20Tub%20Washing%20Machine%20White%20-%20ETTW800.pdf

[4] GEKA (2026). Main Catalogue, p. 235, tabla Liquid throughputs of watering wands; artículo 51.5300, válvula totalmente abierta. Catálogo web.
https://www.geka.de/downloads/kataloge/EN/235/

[5] EWU-Aqua (2022). Gartenkatalog, PDF p. 7, artículo 72027 y CL90860000, caudal máximo a 4 bar.
https://www.ewu-aqua.de/assets/uploads/Gartenkatalog_2022_Web_1.pdf

[6] Hunter Industries (2026). Product Catalog, vol. 41, PDF p. 15, tabla Rotor Comparison Chart, SRM.
https://www.hunterirrigation.com/sites/default/files/2026-03/00-RC-001-CA-Vol41-HunterCatalog-EM.pdf

[7] Rain Bird (2019). International Turf Catalog, p. 96, Xeri-Bug Emitter Specifications and Models; presión 1–3.5 bar.
https://www.rainbird.com/sites/default/files/media/documents/2019-04/2019INTLRainBirdTurfCatalog_EN.pdf

[8] EPA WaterSense (julio 2023). Microirrigation, EPA-832-F-23-016, ficha técnica, p. 1.
https://www.epa.gov/system/files/documents/2023-08/ws-homes-TRM-16-MicroirrigationTechSheet.pdf

[9] Utah State University Extension (2025). The Do-It-Yourself Guide to Backyard Drip Irrigation. Método de cubeta y cronómetro (página web).
https://extension.usu.edu/yardandgarden/research/the-do-it-yourself-guide-to-backyard-drip-irrigation

[10] EPA WaterSense. Start Saving. Recomendaciones de cargas completas y selección del nivel de agua (página web).
https://www.epa.gov/watersense/start-saving

[11] Secretaría de Energía (2016). NOM-005-ENER-2016. Eficiencia energética de lavadoras de ropa electrodomésticas. DOF, apartado 5.2. No fija un volumen universal por ciclo para semiautomáticas.
https://dof.gob.mx/nota_detalle_popup.php?codigo=5460980

[12] Euromaid. Manual ETTW800, pp. 6 y 8 impresas. Procedimiento de lavado y enjuague; condiciones WELS.
https://www.euromaid.com/sites/g/files/emiian466/files/2022-12/User%20Manual%20-%208kg%20Twin%20Tub%20Washing%20Machine%20White%20-%20ETTW800.pdf

[13] Hunter Industries. SRM Nozzle Performance Data. Tabla de caudales por boquilla y presión (página web).
https://www.hunterirrigation.com/en-metric/node/3946

[14] OMS (2020). Página oficial de publicación y descarga.
https://www.who.int/publications/i/item/9789240015241
