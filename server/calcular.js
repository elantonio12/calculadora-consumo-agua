const { leerCatalogos } = require('./catalogos');
const motor = import('../shared/calculo.mjs');

async function calcularSolicitud(db, b) {
  const { calcular, EntradaInvalida } = await motor;
  const r = b?.respuestas;
  const numero = (x, opcional = false) => {
    if (opcional && x == null) return null;
    if (typeof x !== 'number' || !Number.isFinite(x)) throw new EntradaInvalida('Falta una respuesta numérica válida');
    return x;
  };
  const { ducha: d, lavado_ropa: l, lavado_trastes: t, sanitario: s, riego: g } = r || {};
  let grupos = null;
  if (g?.grupos_emisores != null) {
    if (!Array.isArray(g.grupos_emisores) || g.grupos_emisores.length > 20) throw new EntradaInvalida('Grupos de goteros inválidos');
    grupos = g.grupos_emisores.map((grupo) => ({ cantidad: numero(grupo?.cantidad), caudal: numero(grupo?.caudal_l_h) }));
  }
  const f = {
    personas: numero(b?.num_personas), criterio: b?.criterio,
    ducha: { regadera: numero(d?.id_tipo_regadera), frecuencia: numero(d?.frecuencia_semanal), duracion: numero(d?.duracion_min) },
    ropa: { tipo: numero(l?.id_tipo_lavadora), cargas: numero(l?.cargas_semana),
      volumen: numero(l?.litros_ciclo_usuario, true), kg: numero(l?.kg_por_ciclo, true) },
    trastes: { metodo: numero(t?.id_metodo_trastes), veces: numero(t?.frecuencia_diaria), volumen: numero(t?.volumen_usuario_l, true) },
    sanitario: { tipo: numero(s?.id_tipo_sanitario), descargas: numero(s?.descargas_dia, true),
      reducidas: numero(s?.descargas_reducidas_dia, true), completas: numero(s?.descargas_completas_dia, true) },
    riego: { metodo: numero(g?.id_metodo_riego), veces: numero(g?.frecuencia_semanal),
      duracion: numero(g?.duracion_min, true), volumen: numero(g?.volumen_usuario_l, true),
      caudalMin: numero(g?.caudal_min_usuario, true), caudalMax: numero(g?.caudal_max_usuario, true),
      cantidad: numero(g?.cantidad_dispositivos, true), grupos },
  };
  const cat = await leerCatalogos(db, { recomendaciones: false });
  const san = cat.sanitarios.find((o) => o.id === f.sanitario.tipo);
  const lav = cat.lavadoras.find((o) => o.id === f.ropa.tipo);
  const tra = cat.trastes.find((o) => o.id === f.trastes.metodo);
  const rie = cat.riego.find((o) => o.id === f.riego.metodo);
  if ((san?.doble_descarga && f.sanitario.descargas != null) ||
      (san && !san.doble_descarga && (f.sanitario.reducidas != null || f.sanitario.completas != null))) {
    throw new EntradaInvalida('Indica únicamente los campos de descarga del inodoro elegido');
  }
  if ((tra && !tra.pide_volumen && f.trastes.volumen != null) ||
      (rie && !rie.pide_volumen && f.riego.volumen != null) ||
      ((rie?.pide_volumen || rie?.unidad === 'L/uso') && f.riego.duracion != null && f.riego.duracion !== 0)) {
    throw new EntradaInvalida('El volumen o la duración no corresponde al método elegido');
  }
  if ((f.ropa.volumen != null && !lav?.medicion) || (f.ropa.kg != null && lav?.unidad !== 'L/kg')) {
    throw new EntradaInvalida('El volumen o el peso no corresponde a la lavadora elegida');
  }
  const usaCaudal = rie?.medicion && rie.unidad !== 'L/uso' && rie.alcance !== 'MIXTO';
  if ((!usaCaudal && (f.riego.caudalMin != null || f.riego.caudalMax != null)) ||
      (f.riego.cantidad != null && !['ASPERSOR', 'EMISOR'].includes(rie?.alcance)) ||
      (f.riego.grupos != null && rie?.alcance !== 'MIXTO')) {
    throw new EntradaInvalida('El caudal o la cantidad no corresponde al método de riego elegido');
  }
  return { f, resultado: calcular(f, cat), cat };
}

async function responderError(err, res, next) {
  const { EntradaInvalida } = await motor;
  if (err instanceof EntradaInvalida || err.code === '23503') {
    return res.status(400).json({ error: err instanceof EntradaInvalida ? err.message : 'Opción del catálogo no disponible' });
  }
  next(err);
}

module.exports = { calcularSolicitud, responderError };
