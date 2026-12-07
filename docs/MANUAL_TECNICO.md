# Manual técnico de Hyrax

## Arquitectura

- `client/` aloja el cuestionario, los resultados y el historial en React y Vite. Chart.js dibuja el desglose circular, la evolución y el avance por actividad.
- `server/` aloja Express, las rutas, la sesión y el acceso a PostgreSQL con `pg`. Express sirve `client/dist` en producción.
- `shared/calculo.mjs` contiene las fórmulas y validaciones comunes. Vite lo incorpora al cliente y Express lo importa al iniciar el módulo de cálculo. Los coeficientes y su procedencia se consultan en PostgreSQL.

## Diferencias respecto al Segundo Milestone

| Área | Diseño del Milestone | Implementación actual |
| --- | --- | --- |
| Cálculo y coeficientes | Cálculo y coeficientes en el navegador. El servidor atiende cuenta e historial. | El navegador valida con el motor compartido y el servidor calcula el resultado autorizado. Express consulta PostgreSQL y recalcula al guardar y editar. |
| Estilos | Bootstrap. | CSS propio con Grid, Flexbox y reglas responsivas. |
| Gráficas | Chart.js para la distribución por actividad. | Chart.js para el desglose circular, la evolución con meta y el avance por actividad. |
| Pruebas | Jest para el motor. | El ejecutor de Node.js prueba el motor. Jest, Supertest y PGlite prueban la API y las migraciones. |
| Cuenta e infraestructura | React/Vite, Node.js/Express, PostgreSQL, bcrypt, Git/GitHub, Render y Neon. | Se conservan esas decisiones. El hash bcrypt se implementa con `bcryptjs` y las pruebas locales usan bases en memoria. |

[Extracto oficial del Segundo Milestone, pp. 54–56](Hyrax_Milestone2_Requerimientos.txt)

## Instalación y verificación local

Ejecuta los comandos desde la raíz. El entorno usado en la segunda revisión fue Node.js 22.17.1 y npm 10.9.2. Para levantar la aplicación usa una base de desarrollo y proporciona `DATABASE_URL` y `SESSION_SECRET` en el entorno. `PORT` tiene un valor predeterminado de 3000.

```sh
npm run install:all
npm --prefix client test
npm --prefix server test -- --runInBand
npm run build
npm start
```

Para trabajar con recarga, usa `npm run dev:server` y `npm run dev:client` en terminales separadas. Vite sirve el cliente en el puerto 5173 y reenvía `/api` al puerto 3000. Las pruebas unitarias y de integración funcionan sin una conexión externa. Jest usa PGlite y Supertest.

### Base nueva

Ejecuta cada archivo completo de `server/db/` y detente ante el primer error.

1. `schema.sql`
2. `seed_catalogos.sql`
3. `seed_recomendaciones.sql`
4. `migracion_recomendaciones_v2.sql`
5. `migracion_motor_v3.sql`
6. `migracion_coeficientes_v4.sql`

Con `psql` y las variables de conexión de una base de desarrollo ya configuradas, el comando es el siguiente.

```sh
psql -X -v ON_ERROR_STOP=1 -f server/db/schema.sql -f server/db/seed_catalogos.sql -f server/db/seed_recomendaciones.sql -f server/db/migracion_recomendaciones_v2.sql -f server/db/migracion_motor_v3.sql -f server/db/migracion_coeficientes_v4.sql
```

El esquema inicial ya incluye las columnas de la primera migración de recomendaciones. Las cargas de catálogo y recomendaciones se ejecutan una sola vez. El esquema actual incluye `usuarios.meta_litros_pp`, por lo que la instalación limpia no necesita `migracion_metas.sql`.

### Base existente

Identifica las migraciones aplicadas y el juego de recomendaciones ya cargado. Conserva un respaldo y ensaya el recorrido en una copia antes de actualizar una base con datos.

| Estado del esquema | Secuencia pendiente |
| --- | --- |
| El esquema histórico carece de `recomendaciones.ahorro_min` | Ejecuta `migracion_recomendaciones.sql` una vez. Carga el conjunto base de recomendaciones si todavía falta y continúa con la secuencia de la fila siguiente. |
| Ya existen las columnas de ahorro y está cargado el conjunto base, pero falta completar la personalización | Ejecuta `migracion_recomendaciones_v2.sql`, luego la ruta de la fila siguiente. |
| Las recomendaciones v2 ya están cargadas | Ejecuta `migracion_motor_v3.sql`, después `migracion_metas.sql` si falta la columna de meta y finalmente `migracion_coeficientes_v4.sql`. Omite los scripts que ya estén aplicados. |
| V3 y metas ya están aplicadas | Ejecuta `migracion_coeficientes_v4.sql`. |

Para un conjunto de recomendaciones modificado localmente, revisa las opciones y la unidad por uso antes de ejecutar v2. Su comprobación detiene la transacción si detecta ahorros cuantificados sin unidad de aplicación o referencias vacías a opciones del catálogo.

La migración v3 amplía la precisión de los tres totales de `NUMERIC(10,2)` a `NUMERIC(14,2)` y conserva dos decimales. Añade campos separados para doble descarga, criterio, resultado JSONB y clave de guardado. Los valores reducidos y completos de los dos tipos de inodoro identificados se toman de las columnas de su propio catálogo. Las estimaciones previas mantienen los totales, las fechas, el nivel, el identificador y las respuestas originales. Sus rangos, criterio y desglose por tipo de descarga quedan nulos si no se guardaron. Programa la ejecución en una ventana donde se puedan adquirir bloqueos de tabla. [Referencia de ALTER TABLE en PostgreSQL 18](https://www.postgresql.org/docs/18/sql-altertable.html)

V4 amplía los catálogos con unidades y modos de medición. Agrega campos de volumen por ciclo, kg por carga, caudal mínimo y máximo, número de dispositivos y grupos de emisores. Las filas previas conservan sus identificadores, respuestas y copias JSON. Las opciones comerciales publicadas identifican modelo y condiciones. Las referencias `OMS_2003`, `OMS_2020` y `PROPUESTA_PROYECTO` se conservan por separado. [Investigación del proyecto](Hyrax_Investigacion_Coeficientes_OMS2020.md)

`reset.sql` está reservado para bases descartables y borra el esquema con sus datos.

## Contrato de la API

| Método y ruta | Sesión | Comportamiento |
| --- | --- | --- |
| `GET /api/catalogos` | Pública | Devuelve las opciones utilizables, referencias y recomendaciones. |
| `POST /api/calcular` | Pública | Calcula el resultado a partir de `num_personas`, `respuestas` y el `criterio` opcional. |
| `POST /api/estimaciones` | Requerida | Recalcula y guarda. Un UUID opcional en `clave_guardado` hace idempotentes los reintentos por usuario. |
| `GET /api/estimaciones` | Requerida | Lista las estimaciones del usuario. |
| `GET /api/estimaciones/:id` | Propietario | Devuelve la copia guardada y las respuestas disponibles. |
| `PUT /api/estimaciones/:id` | Propietario | Recalcula y actualiza la estimación y sus respuestas en una sola transacción. Conserva identificador y fecha. |
| `GET /api/estimaciones/respuestas` | Requerida | Hasta 200 registros recientes del usuario, ordenados de antiguo a nuevo, con desgloses guardados y respuestas disponibles. |
| `GET /api/meta` | Requerida | Lee la meta del usuario en L/persona/día. |
| `PUT /api/meta` | Requerida | Acepta `{ "meta": 90 }` para actualizar o `{ "meta": null }` para quitar. |
| `GET /api/ping` | Pública | Confirma que Express responde. |

El criterio puede ser `minimo`, `medio` o `maximo`. El predeterminado es `medio`. Las respuestas se agrupan en `ducha`, `lavado_ropa`, `lavado_trastes`, `sanitario` y `riego`. En sanitario simple envía `descargas_dia`. En sanitario doble envía `descargas_reducidas_dia` y `descargas_completas_dia`. Los campos de volumen solo se usan en métodos que lo requieren. Las frecuencias de ducha y descarga se expresan por persona. Las demás frecuencias corresponden al hogar.

El servidor toma los resultados del motor. Campos recibidos como `litros_dia`, `litros_mes`, `nivel` y `resultado` se ignoran. Un resultado guardado se lee tal como quedó al guardar. Solo una edición guardada explícitamente sustituye ese resultado. La cookie de sesión es `HttpOnly`, usa `SameSite=Lax` y se marca `Secure` en producción. La base guarda el hash bcrypt de la contraseña y un HMAC del token de sesión.

## Fórmulas y unidades

Cada fórmula devuelve litros diarios para la actividad. Para el dato por persona se divide el total entre habitantes. Para semana y mes se multiplica el valor diario por 7 y 30. El punto medio es el promedio de los dos extremos del coeficiente. Los límites de la clasificación consultan el esquema `PROPUESTA_PROYECTO` de `referencias_consumo`.

| Actividad | Conversión al consumo diario |
| --- | --- |
| Duchas | Personas × duchas semanales por persona × minutos por ducha × L/min ÷ 7. |
| Lavadora | Cargas semanales × L/ciclo ÷ 7. En la muestra PROFECO se usa L/kg × kg/ciclo. Cuando se mide el equipo, se usa el agua nueva total del ciclo. |
| Trastes | Lavados diarios del hogar × L/lavado. La tarja llena usa el volumen indicado por la persona. |
| Sanitario simple | Personas × descargas diarias por persona × L/descarga. |
| Sanitario doble | Personas × suma de descargas reducidas y completas ponderadas por sus respectivos L/descarga. |
| Riego | Riegos semanales × L/riego ÷ 7. Para caudal, usa minutos × L/min u horas × L/h. Multiplica por dispositivos solo si el caudal es individual. Suma los caudales de los grupos mixtos. |

### Coeficientes incorporados

| Opción | Valor y condición |
| --- | --- |
| Euromaid ETTW800 | 111 L/ciclo en programa Normal, lavado H y enjuague L. Si se modifican los enjuagues, se usa la medición del ciclo completo. |
| Semiautomáticas de impulsor de la muestra PROFECO | 10.23–21.9 L/kg de la muestra histórica de 1998. La estimación requiere kg/carga. |
| GEKA 51.5300 | 17, 24 y 30 L/min con válvula abierta a 1, 2 y 3 bar. El intervalo 17–30 usa 23.5 como punto medio. |
| Hunter SRM | 1.4–16.7 L/min por aspersor según configuración. La boquilla 0.50 tiene 1.4–2.3 L/min entre 1.7 y 3.8 bar. |
| Rain Bird Xeri-Bug | 2, 4 y 8 L/h por emisor según el modelo XB-05PC, XB-10PC o XB-20PC, a 1–3.5 bar. |
| Medición directa | Volumen por ciclo o sesión, caudal total, caudal por dispositivo o suma de grupos de goteros. El máximo de 16 L/min a 4 bar del EWU-Aqua se muestra como referencia de ficha y no se aplica al cálculo. |

[Fuentes, condiciones y valores de la investigación](Hyrax_Investigacion_Coeficientes_OMS2020.md)

El API recibe `litros_ciclo_usuario` o `kg_por_ciclo` en lavadora según la opción. Para riego usa `caudal_min_usuario`, máximo opcional, `cantidad_dispositivos` o `grupos_emisores` con pares `cantidad` y `caudal_l_h`. Los límites de entrada son 2,000 L para volumen medido, 50 kg por carga para la extrapolación, 1,000 para caudal declarado en la unidad del método, 1,000 dispositivos y 20 grupos. Caben hasta dos decimales en volúmenes, tiempos y caudales. Los dispositivos se cuentan en enteros.

El simulador calcula la diferencia mensual con el criterio seleccionado y el consumo base guardado. Las comparaciones de enjabonado, ciclos de lavado y cubeta requieren datos del escenario. El intervalo EPA de 20–50% exige una sustitución comparable de aspersión convencional por microirrigación. Los temas sin fuente cuantitativa mantienen el valor nulo. Para actualizar un coeficiente, registra unidad, extremos, fuente y nota en el catálogo correspondiente. Verifica el alcance de la opción con las pruebas del motor y de la API antes de publicar.

## Configuración de compilación

`render.yaml` usa `npm run build` y `npm start` desde la raíz. Mantén la raíz del repositorio para que cambios en `shared/` formen parte de la compilación y del código que ejecuta Express. Con `NODE_ENV=production`, el comando de compilación incluye las dependencias de desarrollo del cliente para ejecutar Vite y la instalación de servidor omite las de desarrollo. Render recibe `DATABASE_URL` y `SESSION_SECRET` como variables del entorno. [Directorios raíz en Render](https://render.com/docs/monorepo-support)

## Recuperación de una base de desarrollo

Para ensayar una restauración fuera de producción, usa una copia de respaldo autorizada y una base de desarrollo vacía. Define las variables de conexión sin copiar credenciales al repositorio. Estos comandos usan `PGDATABASE` y las demás variables de conexión de PostgreSQL.

```sh
pg_dump --format=custom --file=hyrax-respaldo.dump
pg_restore --exit-on-error --dbname=hyrax-restauracion hyrax-respaldo.dump
```

Verifica conteos y relaciones entre usuarios, estimaciones y respuestas. Compara fechas, totales y copias JSON de una muestra de estimaciones con los del respaldo. La ejecución periódica y un ensayo con un respaldo real requieren acceso autorizado a un entorno de recuperación. [Documentación de pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html) · [Documentación de pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html)

## Auditoría de dependencias

Desde cada carpeta `client/` y `server/`, ejecuta `npm audit` para auditar el árbol completo y `npm audit --omit=dev` para el árbol de producción. Los avisos que aparecen solo en el árbol completo afectan dependencias de desarrollo. Vite y Jest pertenecen a ese árbol. Las versiones revisadas, los resultados y los pendientes se registran en la [matriz de pruebas](MATRIZ_PRUEBAS.md).
