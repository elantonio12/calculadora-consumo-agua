# Matriz de trazabilidad de Hyrax

La fuente oficial de identificadores, nombres, prioridades y criterios es el [Segundo Milestone](Hyrax_Milestone2_Requerimientos.txt), pp. 57–67. La matriz resume sus criterios de aceptación. La página 61 usa **RF-9** y la página 62 lo referencia como **RF-09**. Se mantiene el identificador de su ficha.

**Superada** indica que se ejecutó la prueba correspondiente. **Parcial** indica que hay evidencia para parte del criterio. **Pendiente** indica que aún falta ejecutar su prueba de aceptación.

## Requerimientos funcionales

| ID | Prioridad | Requerimiento | Criterio de aceptación del Milestone | Estado y evidencia |
| --- | --- | --- | --- | --- |
| RF-01 | Alta | Registro de Usuarios | Capturar nombre completo, correo y contraseña. Crear la cuenta y confirmar, o informar el error. Evitar correos duplicados. | **Superada.** API de registro, errores de validación, duplicados sin distinguir mayúsculas y sesión tras el alta. A. |
| RF-02 | Alta | Registro de Consumo de Agua | Capturar hábitos válidos de regadera, lavadora, trastes, sanitario y jardín para calcular. | **Superada.** Cinco pasos del cuestionario y doble descarga en navegador. Cuerpo de las cinco actividades validado por la API. B y N. |
| RF-03 | Alta | Generación de recomendaciones personalizadas | Identificar la actividad de mayor consumo y mostrar al menos una recomendación correspondiente a ella. | **Superada.** Pruebas de filtrado por opciones, de cálculo y de identificación de la actividad. En navegador se comprobó la recomendación para la actividad principal. La interfaz ofrece una acción específica para cualquiera de las cinco actividades si el catálogo carece de una sugerencia aplicable. Con consumo cero no hay actividad principal. U, B y N. |
| RF-04 | Alta | Validación de los datos ingresados | Detectar campos vacíos, texto en campos numéricos, negativos y opciones desconocidas. Mostrar corrección y omitir el cálculo con entradas inválidas. | **Superada.** Rechazo de entradas incompletas, inválidas y ajenas al catálogo en el motor y la API. El cuestionario señala el campo por paso. U y B. |
| RF-05 | Alta | Cálculo del consumo por actividad | Aplicar la fórmula y coeficiente correspondientes y obtener una estimación no negativa en litros por actividad. | **Superada.** Fórmulas de las cinco actividades, rango y criterio, riego por caudal o uso, volumen capturado y descargas separadas. U y B. |
| RF-06 | Alta | Visualización del consumo por periodo | Mostrar total y contribución de las actividades para día, semana y mes, con alcance parcial del hogar. | **Superada.** Conversiones y rangos por periodo. Tres controles de periodo, litros y gráfica circular probados en navegador. U, B y N. |
| RF-07 | Media | Comparación con valores de referencia | Mostrar nivel bajo, moderado o alto, el criterio orientativo y el alcance limitado a las actividades seleccionadas. | **Superada.** Casos en los límites de clasificación, rango mostrado y referencias de servicio OMS 2020 en una sección separada. La interfaz indica expresamente qué actividades abarca la estimación. U y N. |
| RF-08 | Media | Estimación del ahorro potencial | Mostrar el ahorro en litros asociado con una acción sobre el hábito principal y acotarlo entre cero y el consumo de referencia. | **Superada.** Pruebas de ajuste por uso, límites e incrementos. Los escenarios de enjabonado, cargas completas, cubeta y microirrigación usan el consumo guardado y exigen condiciones comparables. U y N. |
| RF-9 | Media | Edición de respuestas y recálculo | Conservar las respuestas que no cambian, sustituir el resultado mostrado al recalcular y evitar el duplicado. | **Superada.** Precarga, recálculo y guardado con el mismo identificador y fecha. Reutilizar la última configuración abre un borrador nuevo. Reversión de la edición cuando falla una escritura. B y N. |
| RF-10 | Alta | Inicio de sesión | Autenticar con correo y contraseña. Si fallan, indicar un error que no revele cuál dato falló. | **Superada.** Inicio de sesión válido, consulta de sesión y respuesta equivalente ante contraseña incorrecta o correo inexistente. A. |
| RF-11 | Media | Cierre de sesión | Invalidar la sesión activa, regresar al inicio y conservar el acceso de visitante al cuestionario. | **Superada.** El token anterior recibe 401. Chrome y Edge regresan al inicio con acceso público al cuestionario. A y N. |
| RF-12 | Alta | Historial de estimaciones | Guardar respuestas, resultados por periodo y fecha, y mostrar solo los registros propios ordenados por fecha. | **Superada.** Guardado, detalle, propiedad por sesión, lectura histórica sin recalcular, metas por usuario y avance por actividad con huecos en registros anteriores. B, M y N. |

## Requerimientos no funcionales

| ID | Prioridad | Requerimiento | Criterio de aceptación del Milestone | Estado y evidencia |
| --- | --- | --- | --- | --- |
| RNF-01 | Alta | Interfaz de Usuario y Apariencia (Look & Feel) | El usuario identifica cómo llenar el cuestionario y dónde consultar los litros sin instrucciones adicionales. Verificación mediante tareas con usuarios. | **Parcial.** Recorrido automatizado de las pantallas. Pendientes las tareas observadas con usuarios. N. |
| RNF-02 | Alta | Seguridad de Cuentas | Hash especializado para contraseñas, HTTPS y mensajes sin datos sensibles. | **Parcial.** Hash bcrypt, HMAC del token, atributos de cookie de producción y mensajes uniformes probados. Pendiente verificar el transporte HTTPS en un entorno autorizado. A. |
| RNF-03 | Alta | Desempeño y velocidad de respuesta | En navegador de escritorio actual, generación y visualización en un máximo de 2 s con coeficientes locales. | **Superada localmente.** Una medición por navegador desde antes del clic automatizado en **Calcular consumo** hasta la gráfica visible, con base en memoria y vista de 1440 px. N. |
| RNF-04 | Alta | Compatibilidad entre navegadores | Completar captura, cálculo y visualización en Chrome, Firefox y Edge vigentes, y Safari cuando haya entorno disponible. | **Parcial.** Flujo completado en Chrome y Edge en entorno local. Pendientes Firefox y Safari. N. |
| RNF-05 | Alta | Diseño adaptable a distintas pantallas | Formularios, gráficas, tablas y acciones legibles entre 360 y 1440 px. En 360 px no se cortan los controles principales. | **Superada en los anchos evaluados.** Verificación geométrica en navegador de los cinco pasos, los resultados, las dos métricas de evolución y la tabla. Caso de regresión con cifras largas. N. |
| RNF-06 | Alta | Exactitud y consistencia de los cálculos | Pasar los casos críticos de fórmulas, unidades, conversiones y ahorro, incluidos valores límite. | **Superada para los casos críticos definidos en la suite.** Valores esperados por actividad, cero, descargas separadas, rango, valores nulos, periodos y cotas del simulador. Casos de referencia Euromaid, GEKA, Hunter y Rain Bird, ciclos medidos, L/kg y goteros mixtos. U y B. |
| RNF-07 | Alta | Validación y protección de entradas | Validar tipos, límites y catálogo. Tratar texto ingresado como datos y mantener secretos fuera de los scripts públicos. | **Superada en las comprobaciones locales.** Entradas inválidas y resultados manipulados en la API. Una cadena con marcas se mostró como texto en navegador. Compilación de cliente desde una copia que excluyó `.env` y revisión de las variables de servidor. U, B, N y C. |
| RNF-08 | Media | Portabilidad y disponibilidad del despliegue | Desplegar una copia en un proveedor compatible con el mismo código y documentar la publicación. | **Parcial.** Compilación y arranque local con fuentes de la raíz y configuración de Render. Pendiente contingencia en un proveedor alternativo autorizado. C. |
| RNF-09 | Media | Integridad y recuperación de datos persistentes | Mantener restricciones y respaldos periódicos y comprobar una restauración antes de producción. | **Parcial.** Restricciones, conservación de filas, repetición de v3 y reversión transaccional probadas. Procedimiento documentado. Pendientes la periodicidad de respaldos y una restauración de prueba con respaldo real. B y M. |
| RNF-10 | Media | Mantenibilidad y documentación técnica | Separar módulos y documentar variables, unidades, fuentes y ejecución. Otro integrante puede modificar un módulo sin afectar al resto. | **Parcial.** Separación de módulos, manual técnico y regresiones de cálculo, API y compilación comprobadas. Pendiente la tarea de verificación con otro integrante. U, B, M y C. |

## Evidencia de la revisión

La corrida final obtuvo **23 de 23 pruebas unitarias y 37 de 37 pruebas de integración**. La suite de integración se ejecutó con PostgreSQL 19.0 y se repitió con PostgreSQL 18.6, ambos en PGlite.

| Clave | Prueba o artefacto |
| --- | --- |
| U | [Pruebas unitarias del motor](../client/src/lib/calculo.test.js), ejecutadas con `npm --prefix client test`, incluidas las pruebas de progreso escritas por Luis. |
| A | [Autenticación y sesión](../server/test/auth.test.js), Jest y Supertest. |
| B | [Catálogos, cálculo e historial](../server/test/estimaciones.test.js), Jest, Supertest y PGlite. |
| M | [Regresión de migración](../server/test/migraciones.test.js). Instalación limpia y actualización de una base con datos históricos, incluido un registro sin respuestas hijas. La prueba aplica v3 y v4 dos veces y compara totales, IDs, respuestas y vínculos. También incorpora la meta en un esquema anterior. En PostgreSQL 18.6 (PGlite) también se ejecutó localmente la ruta desde el esquema del commit `dadc161`, con datos de prueba ya presentes. |
| N | Chrome 158.0.8127.108 y Edge 158.0.4370.61, con PostgreSQL 18.6 en PGlite. Ambos completaron el recorrido con datos de prueba. Se verificaron el cálculo público, la medición de caudal, la meta (alta, modificación y baja), la edición con el mismo ID, la reutilización como alta distinta y el escenario EPA. Anchos evaluados en píxeles: 360, 375, 390, 480, 599, 600, 601, 768, 859, 860, 861, 1024, 1280 y 1440. Se midieron límites de elementos, desplazamiento horizontal y ajuste de la cifra en la gráfica circular. |
| C | `npm run build` con `NODE_ENV=production` desde una copia de la raíz con `client/`, `server/` y `shared/`. Vite 6.4.5 compiló el cliente y Express lo sirvió en la prueba local. |

Mediciones locales de RNF-03 a 1440 px, desde antes del clic automatizado hasta la gráfica de resultados visible.

| Navegador | Tiempo observado |
| --- | --- |
| Chrome | 124.2 ms |
| Edge | 130.8 ms |

Los catálogos estaban en una base local en memoria. La latencia del servicio desplegado sigue pendiente.

## Auditoría de dependencias

| Árbol | `npm audit` | `npm audit --omit=dev` |
| --- | --- | --- |
| Cliente | 0 tras actualizar Vite a 6.4.5. | 0 |
| Servidor | 18 paquetes señalados como moderados en el árbol de Jest. El aviso directo es de `glob` y se propaga a sus dependientes. | 0 |

El cliente partía de dos paquetes señalados en desarrollo, Vite y su dependencia `esbuild`. Los avisos desaparecieron al actualizar Vite y volver a auditar. Para el servidor, la sugerencia de npm requería un cambio mayor de Jest e incluía una degradación a Jest 19.0.2. Queda pendiente una actualización compatible de las herramientas de pruebas. [Aviso de glob](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)

## Objetivos con validación pendiente

El caso de estudio con datos reales en una casa de la colonia Carmen Serdán, las tareas de usabilidad con participantes, la revisión en los navegadores pendientes, la restauración desde un respaldo real y la contingencia de alojamiento siguen abiertos. Los coeficientes del catálogo que carecen de fuente verificable conservan su estado de investigación. [Segundo Milestone, p. 19](Hyrax_Milestone2_Requerimientos.txt)
