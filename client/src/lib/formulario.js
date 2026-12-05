// Estado del cuestionario (todo como texto, para poder borrar un campo) y conversión con la API.
export const PASOS = [
  { clave: 'ducha', titulo: 'Duchas', corto: 'Duchas', icono: 'ducha' },
  { clave: 'lavado_ropa', titulo: 'Lavadora', corto: 'Lavadora', icono: 'lavadora' },
  { clave: 'lavado_trastes', titulo: 'Trastes', corto: 'Trastes', icono: 'trastes' },
  { clave: 'sanitario', titulo: 'Sanitario', corto: 'Sanitario', icono: 'sanitario' },
  { clave: 'riego', titulo: 'Jardín', corto: 'Jardín', icono: 'jardin' },
];

export const formInicial = () => ({
  personas: '3',
  ducha: { regadera: '', frecuencia: '7', duracion: '8' },
  ropa: { tipo: '', cargas: '4' },
  trastes: { metodo: '', veces: '3', volumen: '' },
  sanitario: { tipo: '', descargas: '5' },
  riego: { metodo: '', veces: '2', duracion: '20', volumen: '' },
});

// Pone la primera opción del catálogo donde el usuario aún no ha elegido.
export function conDefaults(f, cat) {
  const pon = (v, lista) => (v && lista.some((o) => String(o.id) === String(v)) ? v : String(lista[0]?.id ?? ''));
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
  };
  if (clave === 'ducha') {
    rango('personas', f.personas, 1, 50, 'cuántas personas viven en tu hogar', { int: true });
    rango('ducha.duracion', f.ducha.duracion, 1, 120, 'la duración de cada ducha');
    rango('ducha.frecuencia', f.ducha.frecuencia, 0, 50, 'cuántas duchas por semana');
    if (!f.ducha.regadera) e['ducha.regadera'] = 'Elige un tipo de regadera';
  }
  if (clave === 'lavado_ropa') {
    rango('ropa.cargas', f.ropa.cargas, 0, 50, 'cuántas cargas por semana');
    if (!f.ropa.tipo) e['ropa.tipo'] = 'Elige un tipo de lavadora';
  }
  if (clave === 'lavado_trastes') {
    rango('trastes.veces', f.trastes.veces, 0, 30, 'cuántas veces al día');
    const op = cat.trastes.find((o) => String(o.id) === String(f.trastes.metodo));
    if (!op) e['trastes.metodo'] = 'Elige un método';
    else if (op.pide_volumen) rango('trastes.volumen', f.trastes.volumen, 1, 500, 'el volumen de tu tarja en litros');
  }
  if (clave === 'sanitario') {
    rango('sanitario.descargas', f.sanitario.descargas, 0, 30, 'cuántas descargas por persona al día');
    if (!f.sanitario.tipo) e['sanitario.tipo'] = 'Elige un tipo de inodoro';
  }
  if (clave === 'riego') {
    rango('riego.veces', f.riego.veces, 0, 14, 'cuántas veces riegas por semana');
    const op = cat.riego.find((o) => String(o.id) === String(f.riego.metodo));
    if (!op) e['riego.metodo'] = 'Elige un método';
    else if (op.pide_volumen) rango('riego.volumen', f.riego.volumen, 1, 500, 'los litros que usas por riego');
    else rango('riego.duracion', f.riego.duracion, 0, 600, 'la duración de cada riego');
  }
  return e;
}

export function aApi(f, resultado) {
  const x = (v) => Number(v);
  const v = (s) => (s === '' || s == null ? null : Number(s));
  return {
    num_personas: x(f.personas),
    litros_dia: Math.round(resultado.litros_dia * 100) / 100,
    actividad_mayor: resultado.actividad_mayor,
    nivel: resultado.nivel,
    respuestas: {
      ducha: { id_tipo_regadera: x(f.ducha.regadera), frecuencia_semanal: x(f.ducha.frecuencia), duracion_min: x(f.ducha.duracion) },
      lavado_ropa: { id_tipo_lavadora: x(f.ropa.tipo), cargas_semana: x(f.ropa.cargas) },
      lavado_trastes: { id_metodo_trastes: x(f.trastes.metodo), frecuencia_diaria: x(f.trastes.veces), volumen_usuario_l: v(f.trastes.volumen) },
      sanitario: { id_tipo_sanitario: x(f.sanitario.tipo), descargas_dia: x(f.sanitario.descargas) },
      riego: { id_metodo_riego: x(f.riego.metodo), frecuencia_semanal: x(f.riego.veces), duracion_min: x(f.riego.duracion), volumen_usuario_l: v(f.riego.volumen) },
    },
  };
}

export function deApi(d) {
  const s = (v) => (v == null ? '' : String(v));
  const r = d.respuestas;
  return {
    personas: s(d.num_personas),
    ducha: { regadera: s(r.ducha.id_tipo_regadera), frecuencia: s(r.ducha.frecuencia_semanal), duracion: s(r.ducha.duracion_min) },
    ropa: { tipo: s(r.lavado_ropa.id_tipo_lavadora), cargas: s(r.lavado_ropa.cargas_semana) },
    trastes: { metodo: s(r.lavado_trastes.id_metodo_trastes), veces: s(r.lavado_trastes.frecuencia_diaria), volumen: s(r.lavado_trastes.volumen_usuario_l) },
    sanitario: { tipo: s(r.sanitario.id_tipo_sanitario), descargas: s(r.sanitario.descargas_dia) },
    riego: { metodo: s(r.riego.id_metodo_riego), veces: s(r.riego.frecuencia_semanal), duracion: s(r.riego.duracion_min), volumen: s(r.riego.volumen_usuario_l) },
  };
}

export const NIVELES = { BAJO: 'Bajo', MODERADO: 'Moderado', ALTO: 'Alto' };
export const fmt = (x, d = 0) => Number(x).toLocaleString('es-MX', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const fmtFecha = (iso) =>
  new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
