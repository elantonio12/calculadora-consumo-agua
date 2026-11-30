# Calculadora de consumo de agua

Proyecto de **Ingeniería de Software** (ESCOM, IPN) — Equipo 4, grupo 6CV1.

Página web que estima el consumo doméstico de agua (litros por día, semana y mes) a partir de un cuestionario breve. Cubre cinco actividades: duchas, lavado de ropa, lavado de trastes, descargas de sanitario y riego de jardín o plantas. Incluye comparación con valores de referencia, recomendaciones personalizadas con ahorro estimado, registro de usuarios e historial de estimaciones.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React + Vite, Bootstrap, Chart.js |
| Backend | Node.js + Express |
| Base de datos | PostgreSQL (Neon) |
| Seguridad | bcrypt |
| Pruebas | Jest |
| Despliegue | Render |

## Estructura planeada

```
├─ client/   React + Vite
├─ server/   Express + PostgreSQL
├─ shared/   Coeficientes y reglas de cálculo
└─ docs/     Planeación, reporte y diagramas
```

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

El reporte completo (Segundo Milestone) incluye requerimientos, riesgos, estimación COCOMO, diagramas y arquitectura.
