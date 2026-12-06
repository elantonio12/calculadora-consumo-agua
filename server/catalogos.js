const express = require('express');

// Opciones públicas para el cuestionario. Reglas del documento de investigación:
//  - los coeficientes PENDIENTES (litros_min NULL) no se ofrecen, salvo los que piden el volumen al usuario
//  - los ejemplos comerciales (origen FABRICANTE) no se ofrecen como opción genérica
//  - riego: solo uso 'jardin' (lavado de auto no aplica)
async function leerCatalogos(db, { recomendaciones: incluir = true } = {}) {
  const q = (sql) => db.query(sql).then((r) => r.rows);
  const [regaderas, lavadoras, trastes, sanitarios, riego, referencias, recomendaciones] = await Promise.all([
    q(`SELECT id_tipo_regadera AS id, nombre, litros_min, litros_max, fuente, anio, origen, nota
         FROM tipo_regadera WHERE litros_min IS NOT NULL AND origen IS DISTINCT FROM 'FABRICANTE' ORDER BY id_tipo_regadera`),
    q(`SELECT id_tipo_lavadora AS id, nombre, litros_min, litros_max, fuente, anio, origen, nota
         FROM tipo_lavadora WHERE litros_min IS NOT NULL AND origen IS DISTINCT FROM 'FABRICANTE' ORDER BY id_tipo_lavadora`),
    q(`SELECT id_metodo_trastes AS id, nombre, litros_min, litros_max, fuente, anio, origen, nota,
              (litros_min IS NULL) AS pide_volumen
         FROM metodo_trastes
        WHERE origen IS DISTINCT FROM 'FABRICANTE' AND (litros_min IS NOT NULL OR nombre ILIKE '%volumen%')
        ORDER BY id_metodo_trastes`),
    q(`SELECT id_tipo_sanitario AS id, nombre, litros_min, litros_max, fuente, anio, origen, nota,
              litros_reducida, litros_completa, (litros_reducida IS NOT NULL) AS doble_descarga
         FROM tipo_sanitario WHERE litros_min IS NOT NULL AND origen IS DISTINCT FROM 'FABRICANTE' ORDER BY id_tipo_sanitario`),
    q(`SELECT id_metodo_riego AS id, nombre, unidad, litros_min, litros_max, fuente, anio, origen, nota,
              (litros_min IS NULL) AS pide_volumen
         FROM metodo_riego
        WHERE uso = 'jardin' AND origen IS DISTINCT FROM 'FABRICANTE' AND (litros_min IS NOT NULL OR unidad = 'L/uso')
        ORDER BY id_metodo_riego`),
    q(`SELECT esquema, nivel, litros_pp_dia_min, litros_pp_dia_max, fuente, anio, nota
         FROM referencias_consumo WHERE esquema IN ('PROPUESTA_PROYECTO','OMS_2003') ORDER BY id_referencia`),
    incluir ? q(`SELECT id_recomendacion AS id, actividad, texto, condicion, ahorro_min, ahorro_max, unidad, formula,
              tipo_dato, fuente, nota, aplica_ids, por_uso
         FROM recomendaciones ORDER BY id_recomendacion`) : [],
  ]);
  return { regaderas, lavadoras, trastes, sanitarios, riego, referencias, recomendaciones };
}

module.exports = function crearRutasCatalogos({ db }) {
  const router = express.Router();
  router.get('/', async (_req, res, next) => {
    try {
      const catalogos = await leerCatalogos(db);
      res.set('Cache-Control', 'public, max-age=300');
      res.json(catalogos);
    } catch (err) {
      next(err);
    }
  });
  return router;
};
module.exports.leerCatalogos = leerCatalogos;
