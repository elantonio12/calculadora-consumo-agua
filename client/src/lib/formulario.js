import { LIMITES } from './calculo.js';

// Estado del cuestionario (todo como texto, para poder borrar un campo) y conversión con la API.
export const PASOS = [
  { clave: 'ducha', titulo: 'Duchas', corto: 'Duchas', icono: 'ducha' },
  { clave: 'lavado_ropa', titulo: 'Lavadora', corto: 'Lavadora', icono: 'lavadora' },
  { clave: 'lavado_trastes', titulo: 'Trastes', corto: 'Trastes', icono: 'trastes' },
  { clave: 'sanitario', titulo: 'Sanitario', corto: 'Sanitario', icono: 'sanitario' },
  { clave: 'riego', titulo: 'Jardín', corto: 'Jardín', icono: 'jardin' },
];

export const formInicial = () => ({
  personas: '3', criterio: 'medio',
  ducha: { regadera: '', frecuencia: '7', duracion: '8' },
  ropa: { tipo: '', cargas: '4', volumen: '', kg: '' },
  trastes: { metodo: '', veces: '3', volumen: '' },
  sanitario: { tipo: '', descargas: '5', reducidas: '', completas: '' },
  riego: { metodo: '', veces: '2', duracion: '20', volumen: '', caudalMin: '', caudalMax: '', cantidad: '', grupos: [] },
});

// Pone la primera opción del catálogo donde el usuario aún no ha elegido.
export function conDefaults(f, cat) {
  const pon = (v, lista) => (v || String(lista[0]?.id ?? ''));
  return {
    ...f,
    ducha: { ...f.ducha, regadera: pon(f.ducha.regadera, cat.regaderas) },
    ropa: { ...f.ropa, tipo: pon(f.ropa.tipo, cat.lavadoras) },
    trastes: { ...f.trastes, metodo: pon(f.trastes.metodo, cat.trastes) },
    sanitario: { ...f.sanitario, tipo: pon(f.sanitario.tipo, cat.sanitarios) },
    riego: { ...f.riego, metodo: pon(f.riego.metodo, cat.riego) },
  };
}

const num = (v) => (v === '' || v == null ? NaN : Number(v));
const entero = (v) => Number.isInteger(num(v));

// Devuelve { campo: 'mensaje' } solo para el paso indicado.
export function validarPaso(clave, f, cat) {
  const e = {};
  const rango = (campo, v, min, max, etiqueta, { int = false } = {}) => {
    const x = num(v);
    if (!Number.isFinite(x)) e[campo] = `Escribe ${etiqueta}`;
    else if (int && !entero(v)) e[campo] = 'Debe ser un número entero';
    else if (x < min || x > max) e[campo] = `Debe estar entre ${min} y ${max}`;
    else if (Math.abs(x * 100 - Math.round(x * 100)) > 1e-8) e[campo] = 'Usa hasta dos decimales';
  };
  if (clave === 'ducha') {
    rango('personas', f.personas, 1, 50, 'cuántas personas viven en tu hogar', { int: true });
    rango('ducha.duracion', f.ducha.duracion, 0, 600, 'la duración de cada ducha');
    rango('ducha.frecuencia', f.ducha.frecuencia, 0, 100, 'cuántas duchas por semana');
    if (!cat.regaderas.some((o) => o.id === num(f.ducha.regadera))) e['ducha.regadera'] = 'Elige un tipo de regadera';
  }
  if (clave === 'lavado_ropa') {
    rango('ropa.cargas', f.ropa.cargas, 0, 200, 'cuántas cargas por semana');
    const op = cat.lavadoras.find((o) => o.id === num(f.ropa.tipo));
    if (!op) e['ropa.tipo'] = 'Elige un tipo de lavadora';
    if (op?.medicion) rango('ropa.volumen', f.ropa.volumen, 0.01, LIMITES.volumen, 'los litros medidos por ciclo');
    if (op?.unidad === 'L/kg') rango('ropa.kg', f.ropa.kg, 0.01, LIMITES.kg, 'los kg por carga');
  }
  if (clave === 'lavado_trastes') {
    rango('trastes.veces', f.trastes.veces, 0, 100, 'cuántas veces al día');
    const op = cat.trastes.find((o) => String(o.id) === String(f.trastes.metodo));
    if (!op) e['trastes.metodo'] = 'Elige un método';
    else if (op.pide_volumen) rango('trastes.volumen', f.trastes.volumen, 0.01, 2000, 'el volumen de tu tarja en litros');
  }
  if (clave === 'sanitario') {
    const op = cat.sanitarios.find((o) => String(o.id) === String(f.sanitario.tipo));
    if (!op) e['sanitario.tipo'] = 'Elige un tipo de inodoro';
    else if (op.doble_descarga) {
      rango('sanitario.reducidas', f.sanitario.reducidas, 0, 100, 'cuántas descargas reducidas');
      rango('sanitario.completas', f.sanitario.completas, 0, 100, 'cuántas descargas completas');
    } else rango('sanitario.descargas', f.sanitario.descargas, 0, 100, 'cuántas descargas por persona al día');
  }
  if (clave === 'riego') {
    rango('riego.veces', f.riego.veces, 0, 100, 'cuántas veces riegas por semana');
    const op = cat.riego.find((o) => String(o.id) === String(f.riego.metodo));
    if (!op) e['riego.metodo'] = 'Elige un método';
    else if (op.pide_volumen) rango('riego.volumen', f.riego.volumen, 0.01, 2000, 'los litros que usas por riego');
    else if (op.unidad !== 'L/uso') rango('riego.duracion', f.riego.duracion, 0, 1440, 'la duración de cada riego');
    if (op?.medicion && op.unidad !== 'L/uso' && op.alcance !== 'MIXTO') {
      rango('riego.caudalMin', f.riego.caudalMin, 0.01, LIMITES.caudal, 'el caudal medido');
      if (f.riego.caudalMax) rango('riego.caudalMax', f.riego.caudalMax, Number(f.riego.caudalMin) || 0.01, LIMITES.caudal, 'el caudal máximo');
    }
    if (['ASPERSOR', 'EMISOR'].includes(op?.alcance)) {
      rango('riego.cantidad', f.riego.cantidad, 1, LIMITES.dispositivos, 'la cantidad de dispositivos', { int: true });
    }
    if (op?.alcance === 'MIXTO') {
      const grupos = f.riego.grupos ?? [];
      if (!grupos.length || grupos.reduce((total, g) => total + Number(g.cantidad), 0) > LIMITES.dispositivos) {
        e['riego.grupos'] = 'Agrega grupos con un total de 1 a 1000 goteros';
      }
      grupos.forEach((g, i) => {
        rango('riego.grupo.cantidad.' + i, g.cantidad, 1, LIMITES.dispositivos, 'la cantidad de goteros', { int: true });
        rango('riego.grupo.caudal.' + i, g.caudal, 0.01, LIMITES.caudal, 'el caudal por gotero');
      });
    }
  }
  return e;
}

export function aApi(f, cat) {
  const v = (s) => (s === '' || s == null ? null : Number(s));
  const opcion = (lista, id) => lista.find((o) => o.id === v(id));
  const doble = opcion(cat.sanitarios, f.sanitario.tipo)?.doble_descarga;
  const tarja = opcion(cat.trastes, f.trastes.metodo)?.pide_volumen;
  const riego = opcion(cat.riego, f.riego.metodo);
  const cubeta = riego?.pide_volumen;
  const lavadora = opcion(cat.lavadoras, f.ropa.tipo);
  const caudal = riego?.medicion && riego.unidad !== 'L/uso' && riego.alcance !== 'MIXTO';
  return {
    num_personas: v(f.personas), criterio: f.criterio ?? 'medio',
    respuestas: {
      ducha: { id_tipo_regadera: v(f.ducha.regadera), frecuencia_semanal: v(f.ducha.frecuencia), duracion_min: v(f.ducha.duracion) },
      lavado_ropa: { id_tipo_lavadora: v(f.ropa.tipo), cargas_semana: v(f.ropa.cargas),
        litros_ciclo_usuario: lavadora?.medicion ? v(f.ropa.volumen) : null, kg_por_ciclo: lavadora?.unidad === 'L/kg' ? v(f.ropa.kg) : null },
      lavado_trastes: { id_metodo_trastes: v(f.trastes.metodo), frecuencia_diaria: v(f.trastes.veces), volumen_usuario_l: tarja ? v(f.trastes.volumen) : null },
      sanitario: { id_tipo_sanitario: v(f.sanitario.tipo), ...(doble ? { descargas_reducidas_dia: v(f.sanitario.reducidas), descargas_completas_dia: v(f.sanitario.completas) } : { descargas_dia: v(f.sanitario.descargas) }) },
      riego: { id_metodo_riego: v(f.riego.metodo), frecuencia_semanal: v(f.riego.veces), duracion_min: cubeta || riego?.unidad === 'L/uso' ? null : v(f.riego.duracion), volumen_usuario_l: cubeta ? v(f.riego.volumen) : null,
        caudal_min_usuario: caudal ? v(f.riego.caudalMin) : null, caudal_max_usuario: caudal ? v(f.riego.caudalMax) : null,
        cantidad_dispositivos: ['ASPERSOR', 'EMISOR'].includes(riego?.alcance) ? v(f.riego.cantidad) : null,
        grupos_emisores: riego?.alcance === 'MIXTO' ? (f.riego.grupos ?? []).map((g) => ({ cantidad: v(g.cantidad), caudal_l_h: v(g.caudal) })) : null },
    },
  };
}

export function deApi(d) {
  const s = (v) => (v == null ? '' : String(v));
  const { ducha, lavado_ropa: ropa, lavado_trastes: trastes, sanitario, riego } = d.respuestas ?? {};
  return {
    personas: s(d.num_personas), criterio: d.criterio ?? 'medio',
    ducha: { regadera: s(ducha?.id_tipo_regadera), frecuencia: s(ducha?.frecuencia_semanal), duracion: s(ducha?.duracion_min) },
    ropa: { tipo: s(ropa?.id_tipo_lavadora), cargas: s(ropa?.cargas_semana), volumen: s(ropa?.litros_ciclo_usuario), kg: s(ropa?.kg_por_ciclo) },
    trastes: { metodo: s(trastes?.id_metodo_trastes), veces: s(trastes?.frecuencia_diaria), volumen: s(trastes?.volumen_usuario_l) },
    sanitario: { tipo: s(sanitario?.id_tipo_sanitario), descargas: s(sanitario?.descargas_dia), reducidas: s(sanitario?.descargas_reducidas_dia), completas: s(sanitario?.descargas_completas_dia) },
    riego: { metodo: s(riego?.id_metodo_riego), veces: s(riego?.frecuencia_semanal), duracion: s(riego?.duracion_min), volumen: s(riego?.volumen_usuario_l),
      cantidad: s(riego?.cantidad_dispositivos), caudalMin: s(riego?.caudal_min_usuario), caudalMax: s(riego?.caudal_max_usuario),
      grupos: (riego?.grupos_emisores ?? []).map((g) => ({ cantidad: s(g.cantidad), caudal: s(g.caudal_l_h) })) },
  };
}

export const NIVELES = { BAJO: 'Bajo', MODERADO: 'Moderado', ALTO: 'Alto' };
export const fmt = (x, d = 0) => Number(x).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const fmtFecha = (iso) =>
  new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
