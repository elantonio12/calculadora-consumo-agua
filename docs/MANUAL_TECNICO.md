# Manual técnico de Hyrax

## Arquitectura

- `client/` aloja el cuestionario, los resultados y el historial en React y Vite. Chart.js dibuja la evolución y una gráfica SVG presenta el desglose.
- `server/` aloja Express, las rutas, la sesión y el acceso a PostgreSQL con `pg`. Express sirve `client/dist` en producción.
- `shared/calculo.mjs` contiene las fórmulas y validaciones comunes. Vite lo incorpora al cliente y Express lo importa al iniciar el módulo de cálculo. Los coeficientes y su procedencia se consultan en PostgreSQL.

## Diferencias respecto al Segundo Milestone

| Área | Diseño del Milestone | Implementación actual |
| --- | --- | --- |
| Cálculo y coeficientes | Cálculo y coeficientes en el navegador. El servidor atiende cuenta e historial. | El navegador valida con el motor compartido y el servidor calcula el resultado autorizado. Express consulta PostgreSQL y recalcula al guardar y editar. |
| Estilos | Bootstrap. | CSS propio con Grid, Flexbox y reglas responsivas. |
| Gráficas | Chart.js para la distribución por actividad. | SVG para el desglose circular y Chart.js para la evolución del hogar y por persona. |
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

Con `psql` y las variables de conexión de una base de desarrollo ya configuradas, el comando es el siguiente.

```sh
psql -X -v ON_ERROR_STOP=1 -f server/db/schema.sql -f server/db/seed_catalogos.sql -f server/db/seed_recomendaciones.sql -f server/db/migracion_recomendaciones_v2.sql -f server/db/migracion_motor_v3.sql
```

El esquema inicial ya incluye las columnas de la primera migración de recomendaciones. Las cargas de catálogo y recomendaciones se ejecutan una sola vez.

### Base existente

Identifica las migraciones aplicadas y el juego de recomendaciones ya cargado. Conserva un respaldo y ensaya el recorrido en una copia antes de actualizar una base con datos.

| Estado del esquema | Secuencia pendiente |
| --- | --- |
| El esquema histórico carece de `recomendaciones.ahorro_min` | Ejecuta `migracion_recomendaciones.sql` una vez. Carga el conjunto base de recomendaciones si todavía falta y continúa con la migración v2 y luego v3. |
| Ya existen las columnas de ahorro y está cargado el conjunto base, pero falta completar la personalización | Ejecuta `migracion_recomendaciones_v2.sql` y luego `migracion_motor_v3.sql`. |
| Las recomendaciones v2 ya están cargadas | Ejecuta solo `migracion_motor_v3.sql`. |
| V3 ya está aplicada | El esquema está listo. La prueba de integración ejecuta v3 dos veces y compara las filas. |

Para un conjunto de recomendaciones modificado localmente, revisa las opciones y la unidad por uso antes de ejecutar v2. Su comprobación detiene la transacción si detecta ahorros cuantificados sin unidad de aplicación o referencias vacías a opciones del catálogo.

La migración v3 amplía la precisión de los tres totales de `NUMERIC(10,2)` a `NUMERIC(14,2)` y conserva dos decimales. Añade campos separados para doble descarga, criterio, resultado JSONB y clave de guardado. Los valores reducidos y completos de los dos tipos de inodoro identificados se toman de las columnas de su propio catálogo. Las estimaciones previas mantienen los totales, las fechas, el nivel, el identificador y las respuestas originales. Sus rangos, criterio y desglose por tipo de descarga quedan nulos si no se guardaron. Programa la ejecución en una ventana donde se puedan adquirir bloqueos de tabla. [Referencia de ALTER TABLE en PostgreSQL 18](https://www.postgresql.org/docs/18/sql-altertable.html)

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
| `GET /api/ping` | Pública | Confirma que Express responde. |

El criterio puede ser `minimo`, `medio` o `maximo`. El predeterminado es `medio`. Las respuestas se agrupan en `ducha`, `lavado_ropa`, `lavado_trastes`, `sanitario` y `riego`. En sanitario simple envía `descargas_dia`. En sanitario doble envía `descargas_reducidas_dia` y `descargas_completas_dia`. Los campos de volumen solo se usan en métodos que lo requieren. Las frecuencias de ducha y descarga se expresan por persona. Las demás frecuencias corresponden al hogar.

El servidor toma los resultados del motor. Campos recibidos como `litros_dia`, `litros_mes`, `nivel` y `resultado` se ignoran. Un resultado guardado se lee tal como quedó al guardar. Solo una edición guardada explícitamente sustituye ese resultado. La cookie de sesión es `HttpOnly`, usa `SameSite=Lax` y se marca `Secure` en producción. La base guarda el hash bcrypt de la contraseña y un HMAC del token de sesión.

## Fórmulas y unidades

Cada fórmula devuelve litros diarios para la actividad. Para el dato por persona se divide el total entre habitantes. Para semana y mes se multiplica el valor diario por 7 y 30. El punto medio es el promedio de los dos extremos del coeficiente. Los límites de la clasificación consultan el esquema `PROPUESTA_PROYECTO` de `referencias_consumo`.

| Actividad | Conversión al consumo diario |
| --- | --- |
| Duchas | Personas × duchas semanales por persona × minutos por ducha × L/min ÷ 7. |
| Lavadora | Cargas semanales del hogar × L/ciclo ÷ 7. |
| Trastes | Lavados diarios del hogar × L/lavado. La tarja llena usa el volumen indicado por la persona. |
| Sanitario simple | Personas × descargas diarias por persona × L/descarga. |
| Sanitario doble | Personas × suma de descargas reducidas y completas ponderadas por sus respectivos L/descarga. |
| Riego | Riegos semanales × L/riego ÷ 7. En métodos de caudal, L/riego es minutos × L/min. En cubeta, el volumen viene de la respuesta. |

El simulador calcula la diferencia mensual al reducir el uso de la actividad principal y limita el ahorro al consumo base de esa actividad. Los temas sin fuente cuantitativa mantienen el valor nulo. Para actualizar un coeficiente, registra unidad, extremos, fuente y nota en el catálogo correspondiente. Verifica el alcance de la opción con las pruebas del motor y de la API antes de publicar.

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
