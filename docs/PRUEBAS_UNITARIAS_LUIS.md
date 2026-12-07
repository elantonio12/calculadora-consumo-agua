# Pruebas unitarias · Requerimientos de Luis

Hyrax · Calculadora de consumo de agua · Equipo 4, 6CV1 · ESCOM IPN

Responsable: Luis Antonio Sandoval Vargas. Requerimientos cubiertos: **RF-02, RF-03, RF-06, RF-07 y RF-08**.

RF-11 (Cierre de sesión) y los RNF asignados (RNF-01, 03, 04, 05 y 08) no se verifican con pruebas unitarias. Al final se indica qué tipo de prueba les corresponde.

## 1. Cómo se ejecutan

| Dato | Valor |
| --- | --- |
| Archivo de pruebas | `client/src/lib/pruebas-luis.test.js` |
| Herramienta | Ejecutor de pruebas integrado de Node.js (`node:test`) y `node:assert/strict` |
| Comando | `npm --prefix client test` (corre también las demás pruebas del cliente) o `node --test client/src/lib/pruebas-luis.test.js` |
| Entorno de la corrida | Node.js 22.23.5 |
| Resultado | **27 de 27 aprobadas**, 0 fallidas |

Cada prueba lleva en su nombre el ID de esta tabla (por ejemplo `PU-RF07-01`), así que el resultado de la terminal se cruza directamente con este documento.

## 2. Unidades probadas y precondiciones

| Unidad | Archivo | Requerimiento |
| --- | --- | --- |
| `validarPaso(clave, form, cat)` | `client/src/lib/formulario.js` | RF-02 |
| `calcular(form, cat)` | `shared/calculo.mjs` | RF-03, RF-06, RF-07 |
| `clasificar(porPersona, cat)` y `umbrales(cat)` | `shared/calculo.mjs` | RF-07 |
| `recomendacionesPersonalizadas(form, cat, resultado)` | `client/src/lib/calculo.js` | RF-03 |
| `ahorroMensual(...)` y `simularEscenario(...)` | `shared/calculo.mjs` | RF-08 |

**Precondición común.** Las pruebas no usan la base de datos. Trabajan con un catálogo de prueba fijo para que los resultados se puedan comprobar a mano:

| Opción del catálogo de prueba | Coeficiente |
| --- | --- |
| Regadera 1 / Regadera 2 | 4–10 L/min (punto medio 7) / 26–30 L/min |
| Lavadora 1 | 72–98 L/ciclo (punto medio 85) |
| Trastes 1 / Trastes 2 | 100 L/lavado / sin coeficiente, pide volumen |
| Sanitario 1 / Sanitario 2 | 6 L/descarga / doble descarga 4.2 y 6.0 L |
| Riego 1 | 30 L/min |
| Umbrales de clasificación | Bajo < 50; Moderado 50–100; Alto > 100 L/persona/día |

**Hogar de prueba** (se usa salvo que el caso diga otra cosa): 2 personas; 7 duchas por persona a la semana de 10 min con regadera 1; 7 cargas por semana; 1 lavado de trastes al día con método 1; 5 descargas por persona al día con sanitario 1; riego 7 veces por semana, 1 min. Consumo esperado, calculado a mano:

| Actividad | Cálculo | L/día |
| --- | --- | --- |
| Ducha | 2 × 7 × 10 min × 7 L/min ÷ 7 | 140 |
| Lavadora | 7 cargas × 85 L ÷ 7 | 85 |
| Trastes | 1 × 100 L | 100 |
| Sanitario | 2 × 5 × 6 L | 60 |
| Riego | 7 × 1 min × 30 L/min ÷ 7 | 30 |
| **Total** | | **415** (207.5 por persona) |

## 3. Casos de prueba

### RF-02 · Registro de Consumo de Agua

Unidad: `validarPaso()`. Objetivo: el cuestionario solo deja avanzar con hábitos válidos y señala cada campo con error.

| ID | Objetivo | Datos de entrada | Resultado esperado | Resultado obtenido | Estado |
| --- | --- | --- | --- | --- | --- |
| PU-RF02-01 | Datos válidos no generan errores | Hogar de prueba, los 5 pasos | `{}` (sin errores) en cada paso | `{}` en los 5 pasos | Aprobada |
| PU-RF02-02 | Campos vacíos | Personas, duración y frecuencia vacías | Un error por cada uno de los 3 campos, con mensaje "Escribe…" | 3 errores, mensaje "Escribe…" | Aprobada |
| PU-RF02-03 | Texto, negativos y fuera de rango | Cargas = "muchas", −1 y 201 | Error en `ropa.cargas`; "Debe estar entre 0 y 200" | Error en los 3 casos | Aprobada |
| PU-RF02-04 | Personas entero entre 1 y 50 | 2.5, 0 y 51 | "Debe ser un número entero"; "entre 1 y 50" | Mensajes esperados | Aprobada |
| PU-RF02-05 | Máximo dos decimales | Duración = 7.555 | "Usa hasta dos decimales" | Mensaje esperado | Aprobada |
| PU-RF02-06 | Opción inexistente | Regadera id 999 | "Elige un tipo de regadera" | Mensaje esperado | Aprobada |
| PU-RF02-07 | Método sin coeficiente pide volumen | Trastes método 2, volumen vacío; después 15 L | Error en `trastes.volumen`; sin errores con 15 L | Error y luego `{}` | Aprobada |
| PU-RF02-08 | Doble descarga | Sanitario 2 sin descargas; después 3 reducidas y 2 completas | Error en reducidas y completas; sin errores con datos | Errores y luego `{}` | Aprobada |

### RF-06 · Visualización del consumo por periodo

Unidad: `calcular()`. Objetivo: total y aporte de cada actividad por día, semana y mes.

| ID | Objetivo | Datos de entrada | Resultado esperado | Resultado obtenido | Estado |
| --- | --- | --- | --- | --- | --- |
| PU-RF06-01 | Consumo diario por actividad | Hogar de prueba | 140, 85, 100, 60 y 30 L; total 415; 207.5 por persona | Valores esperados | Aprobada |
| PU-RF06-02 | Conversión de periodos | Hogar de prueba, 3 criterios | Semana = día × 7; mes = día × 30, en total y en cada actividad | Se cumple en todos | Aprobada |
| PU-RF06-03 | Consistencia del desglose | Hogar de prueba | Suma de actividades = total; porcentajes suman 100 | 415 = 415; 100 % | Aprobada |
| PU-RF06-04 | Rango por criterio | Hogar de prueba | mínimo ≤ medio ≤ máximo; mínimo 342 L, máximo 488 L; el criterio "máximo" da 488 | Valores esperados | Aprobada |
| PU-RF06-05 | Consumo cero | Todas las frecuencias en 0 | Totales 0 en día y mes; sin actividad principal; porcentajes 0 | Valores esperados | Aprobada |

### RF-07 · Comparación con valores de referencia

Unidades: `clasificar()`, `umbrales()` y `calcular()`. Objetivo: asignar el nivel Bajo, Moderado o Alto según los litros por persona al día.

| ID | Objetivo | Datos de entrada | Resultado esperado | Resultado obtenido | Estado |
| --- | --- | --- | --- | --- | --- |
| PU-RF07-01 | Valores límite | 0, 49.99, 50, 100 y 100.01 L/persona/día | BAJO, BAJO, MODERADO, MODERADO, ALTO | Valores esperados | Aprobada |
| PU-RF07-02 | Umbrales del catálogo | Catálogo con 50/100, sin referencias, y con 40/80 | 50/100 en los dos primeros; con 40/80, 45 → MODERADO y 85 → ALTO | Valores esperados | Aprobada |
| PU-RF07-03 | Nivel del resultado | Hogar de prueba (207.5 L/p/d); solo sanitario (30 L/p/d) | ALTO y BAJO, iguales a `clasificar()` | ALTO y BAJO | Aprobada |

### RF-03 · Generación de recomendaciones personalizadas

Unidades: `calcular()` y `recomendacionesPersonalizadas()`. Precondición adicional: catálogo de prueba con 7 recomendaciones, unas filtradas por opción y otras sin cifra de ahorro.

| ID | Objetivo | Datos de entrada | Resultado esperado | Resultado obtenido | Estado |
| --- | --- | --- | --- | --- | --- |
| PU-RF03-01 | Actividad de mayor consumo | Hogar de prueba | `ducha` (140 de 415 L) | `ducha` | Aprobada |
| PU-RF03-02 | Filtrar por la opción elegida | Regadera 1; después regadera 2 | Con la 1 no aparecen las recomendaciones de la 2, con o sin cifra; con la 2 sí aparece | Resultado esperado | Aprobada |
| PU-RF03-03 | Ahorro con las respuestas y orden | Hogar de prueba; 50 L por ducha | 50 L × 60 duchas al mes = 3,000 L; lista de mayor a menor ahorro | 3,000 L; orden correcto | Aprobada |
| PU-RF03-04 | Actividad no realizada | Cargas de lavadora = 0 | Ninguna recomendación de lavadora | Ninguna | Aprobada |
| PU-RF03-05 | Prioridad de la actividad principal | Hogar de prueba | Las recomendaciones sin cifra de ducha van antes que las de riego | Orden [ducha, riego] | Aprobada |
| PU-RF03-06 | Al menos una para la actividad principal | Hogar de prueba | Existe al menos una recomendación de ducha | Existe | Aprobada |

### RF-08 · Estimación del ahorro potencial

Unidades: `ahorroMensual()` y `simularEscenario()`. Base: consumo mensual de ducha del hogar de prueba, 140 × 30 = 4,200 L.

| ID | Objetivo | Datos de entrada | Resultado esperado | Resultado obtenido | Estado |
| --- | --- | --- | --- | --- | --- |
| PU-RF08-01 | Ahorro proporcional | Ducha de 10 a 5 min; de 10 a 0 | 2,100 L (50 %); 4,200 L (100 %) | Valores esperados | Aprobada |
| PU-RF08-02 | Acotado entre 0 y el consumo | Uso nuevo 12 (más), −5, uso actual 0 y valor no numérico | 0; 4,200 L como máximo; 0; 0 | Valores esperados | Aprobada |
| PU-RF08-03 | Respeta el criterio | Criterio mínimo y máximo, ducha de 10 a 5 min | La mitad del consumo de ducha de cada criterio | Valores esperados | Aprobada |
| PU-RF08-04 | Escenario de enjabonado | 2 min evitados sin confirmar; confirmado; 11 min | Error "Confirma…"; ahorro 20 % (840 L); error por exceder la duración | Resultado esperado | Aprobada |
| PU-RF08-05 | Alternativa que gasta más | Riego con cubeta de 60 L por sesión (base 900 L/mes) | Ahorro 0 e incremento de 900 L/mes | Ahorro 0; incremento 900 | Aprobada |

## 4. Verificación de las pruebas

Para comprobar que las pruebas sí detectan errores y no pasan por casualidad, se introdujeron errores a propósito en el código, uno a la vez, y después se restauró el original.

| Error introducido | Prueba que lo detectó |
| --- | --- |
| 100 L/persona/día clasificado como Alto | PU-RF07-01 |
| Mes de 31 días en lugar de 30 | PU-RF06-02, PU-RF03-03, PU-RF08-05 |
| Ahorro sin tope superior | PU-RF08-02 |
| Personas acepta decimales | PU-RF02-04 |
| Recomendaciones sin filtrar por la opción elegida | PU-RF03-02, PU-RF03-05 |

En la primera versión, PU-RF03-02 no detectaba el último error: la recomendación que debía filtrarse quedaba fuera por otra regla, porque su ahorro era mayor que el consumo. Se corrigió el dato de prueba para que el filtro por opción fuera la única razón de exclusión.

## 5. Requerimientos que no se verifican con pruebas unitarias

| ID | Requerimiento | Tipo de prueba que corresponde |
| --- | --- | --- |
| RF-11 | Cierre de sesión | Integración de la API (`server/test/auth.test.js`) y prueba funcional en navegador |
| RNF-01 | Interfaz de Usuario y Apariencia | Prueba de usabilidad con usuarios |
| RNF-03 | Desempeño y velocidad de respuesta | Medición de tiempo de respuesta |
| RNF-04 | Compatibilidad entre navegadores | Prueba funcional en Chrome, Firefox, Edge y Safari |
| RNF-05 | Diseño adaptable | Revisión en anchos de 360 a 1440 px |
| RNF-08 | Portabilidad y disponibilidad del despliegue | Prueba de despliegue |
