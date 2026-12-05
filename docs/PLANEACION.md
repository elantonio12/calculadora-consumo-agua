# Planeación del desarrollo (2 personas)

Proyecto: Calculadora de consumo de agua — Ingeniería de Software, ESCOM (Equipo 4).
Base: Segundo Milestone (requerimientos RF-01 a RF-12, riesgos, estimación y arquitectura).

> Las fechas por sprint se ajustan a la fecha real de entrega. Si falta tiempo, se recorta desde el final de la lista de prioridades.

## Reparto

| Persona | Área |
|---|---|
| **A (Luis)** | Backend y datos: Express, PostgreSQL (Neon), autenticación, historial, despliegue |
| **B (compañero)** | Frontend y motor de cálculo: React, cuestionario, resultados, gráficas |
| **Ambos** | Coeficientes de consumo, pruebas, documentación, revisión cruzada de pull requests |

## Prioridades (según el reporte)

- **Alta:** RF-01, 02, 03, 04, 05, 06, 10, 12
- **Media:** RF-07, 08, 09, 11

## Sprints

| Sprint | Meta | Persona A | Persona B | RF |
|---|---|---|---|---|
| 0. Setup | Repo y entornos listos | Neon, variables de entorno, primer despliegue en Render | Vite + React, Bootstrap, plantilla de pantallas | — |
| 1. Núcleo | Calcular duchas de punta a punta | Esquema de BD (usuario, estimación) | Cuestionario por pasos, motor de cálculo de duchas + pruebas | RF-02, 04, 05 |
| 2. Actividades y cuenta | Cinco actividades + login | Registro, login y logout (bcrypt + sesión) | Ropa, trastes, sanitario, riego, validaciones | RF-01, 10, 11, 05 |
| 3. Resultados | Ver y entender el consumo | Guardar estimación y consultar historial | Desglose diario/semanal/mensual (Chart.js), recomendaciones | RF-06, 03, 12 |
| 4. Integración | Todo conectado | Detalle y edición de estimaciones | Historial en la UI, editar y recalcular, comparación, ahorro | RF-12, 09, 07, 08 |
| 5. Cierre | Entregable estable | Despliegue final, respaldos, seguridad | Responsive (360–1440 px), pruebas en navegadores, usabilidad | RNF |

## Flujo de trabajo

- Ramas: `main` (estable), `develop` (integración) y `feature/<rf>-<nombre>`.
- Commits: `feat(rf-05): cálculo de duchas`.
- Definition of Done: cumple el RF, pasa las pruebas, lo revisa el compañero y no rompe `main`.
- Un issue por requerimiento funcional; tablero Kanban en GitHub Projects.
- `git pull` antes de empezar a trabajar; commits y push frecuentes.

## Riesgos que se atienden desde el inicio

- **R18** (BD mal diseñada): el esquema se define entre los dos antes de implementar.
- **R13** (conflictos de Git): carpetas separadas y pull requests.
- **R11** (pocas pruebas): Jest en el motor de cálculo desde el Sprint 1.
- **R7** (estimaciones irreales): revisión de avance cada dos o tres días y recorte de prioridades medias.

## Despliegue

- Base de datos: Neon (PostgreSQL), rama `production`, con *connection pooling*.
- Servidor: Render (plan gratuito). Express sirve la API y el frontend compilado.
- Variables en Render: `DATABASE_URL`, `SESSION_SECRET`, `NODE_ENV=production`.
- Nunca se suben secretos al repo (`.env` está en `.gitignore`).
