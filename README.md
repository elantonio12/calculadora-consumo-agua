# Calculadora de consumo de agua

Proyecto de **Ingeniería de Software** (ESCOM, IPN) — Equipo 4, grupo 6CV1.

Página web que estima el consumo doméstico de agua (litros por día, semana y mes) a partir de un cuestionario breve. Cubre cinco actividades: duchas, lavado de ropa, lavado de trastes, descargas de sanitario y riego de jardín o plantas. Incluye referencias de acceso al agua de la OMS 2020, una clasificación orientativa de Hyrax, recomendaciones y simuladores. Con una cuenta puedes guardar estimaciones, reutilizar la última configuración y comparar el avance por actividad con una meta personal.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React, Vite y Chart.js |
| Backend | Node.js + Express |
| Base de datos | PostgreSQL (Neon) |
| Seguridad | bcrypt |
| Pruebas | Node.js Test Runner, Jest, Supertest y PGlite |
| Despliegue | Render |

## Estructura

```
├─ client/   React + Vite
├─ server/   Express + PostgreSQL
├─ shared/   Motor de cálculo compartido
└─ docs/     Planeación, reporte y diagramas
```

## Migraciones y verificación local

Para una base nueva, aplica en orden `schema.sql`, `seed_catalogos.sql`, `seed_recomendaciones.sql`, `migracion_recomendaciones_v2.sql`, `migracion_motor_v3.sql` y `migracion_coeficientes_v4.sql` desde `server/db`. El esquema nuevo ya incluye la columna de metas. En bases existentes aplica únicamente las migraciones pendientes en el orden del [manual técnico](docs/MANUAL_TECNICO.md). Las series históricas usan los resultados almacenados, incluidos los huecos cuando no hay desglose.

`POST /api/calcular` recibe `num_personas`, `respuestas` y un criterio opcional (`minimo`, `medio` o `maximo`). El guardado y la edición usan el mismo cuerpo y calculan el resultado en el servidor. El cliente envía un UUID en `clave_guardado` al crear una estimación para que un reintento devuelva el mismo registro. Para editar usa `PUT /api/estimaciones/:id`.

- `npm --prefix client test` ejecuta las pruebas unitarias.
- `npm --prefix server test -- --runInBand` ejecuta la integración con PGlite.
- `npm run build` instala las dependencias y compila el cliente.

## Metodología

Scrum con sprints cortos. Prioridad alta: RF-01 a RF-06, RF-10 y RF-12. Prioridad media: RF-07, RF-08, RF-09 y RF-11.

| Sprint | Meta |
|---|---|
| 0 | Setup del repo, cliente, servidor y base de datos |
| 1 | Cuestionario y cálculo de duchas (con pruebas) |
| 2 | Cinco actividades, validaciones y cuenta de usuario |
| 3 | Resultados por periodo, gráficas y recomendaciones; guardar e historial |
| 4 | Integración, edición y recálculo, comparación y ahorro potencial |
| 5 | Pruebas, responsive, seguridad y despliegue |

## Flujo de trabajo

- Ramas: `main` (solo por pull request), `develop` y `feature/<rf>-<nombre>`.
- Commits: `feat(rf-05): cálculo de duchas`.
- Definition of Done: cumple el RF, pasa Jest, tiene revisión del compañero y no rompe `main`.
- Un issue por requerimiento funcional.

## Equipo de desarrollo

- Luis Antonio Sandoval Vargas — backend y datos
- (compañero) — frontend y motor de cálculo

## Documentos

- [Manual de usuario](docs/MANUAL_USUARIO.md)
- [Manual técnico](docs/MANUAL_TECNICO.md)
- [Matriz de pruebas](docs/MATRIZ_PRUEBAS.md)
- [Planeación](docs/PLANEACION.md)
- [Requerimientos del Segundo Milestone](docs/Hyrax_Milestone2_Requerimientos.txt)

- [Investigación de coeficientes y OMS 2020](docs/Hyrax_Investigacion_Coeficientes_OMS2020.md)
