// MOTOR DE CÁLCULO PROVISIONAL.
// Es una implementación mínima para que las pantallas funcionen de punta a punta.
// Quien tenga el motor (RF-04/05) puede reemplazar este archivo manteniendo estas dos funciones:
//   calcular(form, cat)  ->  { porActividad, litros_dia, por_persona, nivel, actividad_mayor, porcentajes }
//   ahorroDucha(form, cat, nuevaDuracion) -> litros ahorrados al mes
// Reglas (del documento de investigación):
//  - cada coeficiente viene de la BD con rango litros_min/litros_max; aquí se usa el PUNTO MEDIO
//  - la cubeta y la tarja propia no tienen coeficiente: el usuario da el volumen
//  - día = semana / 7; mes = día x 30

export const ACTIVIDADES = ['ducha', 'lavado_ropa', 'lavado_trastes', 'sanitario', 'riego'];
export const NOMBRES = {
  ducha: 'Duchas', lavado_ropa: 'Lavadora', lavado_trastes: 'Trastes', sanitario: 'Sanitario', riego: 'Jardín',
};
export const LITROS_GARRAFON = 20;
export const DIAS_MES = 30;

export const valorMedio = (o) => (Number(o.litros_min) + Number(o.litros_max)) / 2;
const n = (v) => Number(v) || 0;
const buscar = (lista, id) => lista.find((o) => o.id === Number(id));

export function umbrales(cat) {
  const ref = (nivel) => (cat.referencias || []).find((r) => r.esquema === 'PROPUESTA_PROYECTO' && r.nivel === nivel);
  return {
    bajoMax: Number(ref('Bajo')?.litros_pp_dia_max ?? 50),
    moderadoMax: Number(ref('Moderado')?.litros_pp_dia_max ?? 100),
  };
}

export function clasificar(porPersona, cat) {
  const { bajoMax, moderadoMax } = umbrales(cat);
  if (porPersona < bajoMax) return 'BAJO';
  if (porPersona <= moderadoMax) return 'MODERADO';
  return 'ALTO';
}

export function calcular(f, cat) {
  const personas = Math.max(1, n(f.personas));
  const reg = buscar(cat.regaderas, f.ducha.regadera);
  const lav = buscar(cat.lavadoras, f.ropa.tipo);
  const tra = buscar(cat.trastes, f.trastes.metodo);
  const san = buscar(cat.sanitarios, f.sanitario.tipo);
  const rie = buscar(cat.riego, f.riego.metodo);

  const porActividad = {
    ducha: reg ? (personas * n(f.ducha.frecuencia) * n(f.ducha.duracion) * valorMedio(reg)) / 7 : 0,
    lavado_ropa: lav ? (n(f.ropa.cargas) * valorMedio(lav)) / 7 : 0,
    lavado_trastes: tra ? n(f.trastes.veces) * (tra.pide_volumen ? n(f.trastes.volumen) : valorMedio(tra)) : 0,
    sanitario: san ? personas * n(f.sanitario.descargas) * valorMedio(san) : 0,
    riego: rie
      ? (n(f.riego.veces) * (rie.pide_volumen ? n(f.riego.volumen) : n(f.riego.duracion) * valorMedio(rie))) / 7
      : 0,
  };
  const litros_dia = ACTIVIDADES.reduce((s, a) => s + porActividad[a], 0);
  const porcentajes = {};
  for (const a of ACTIVIDADES) porcentajes[a] = litros_dia > 0 ? (porActividad[a] / litros_dia) * 100 : 0;
  const actividad_mayor = litros_dia > 0 ? ACTIVIDADES.reduce((m, a) => (porActividad[a] > porActividad[m] ? a : m)) : null;
  const por_persona = litros_dia / personas;
  return { porActividad, litros_dia, por_persona, porcentajes, actividad_mayor, nivel: clasificar(por_persona, cat) };
}

// Litros que se ahorran al mes si la ducha dura `nueva` minutos en vez de la actual.
export function ahorroDucha(f, cat, nueva) {
  const reg = buscar(cat.regaderas, f.ducha.regadera);
  if (!reg) return 0;
  const minutos = Math.max(0, n(f.ducha.duracion) - n(nueva));
  const semana = n(f.personas) * n(f.ducha.frecuencia) * minutos * valorMedio(reg);
  return (semana / 7) * DIAS_MES;
}

// ===== Recomendaciones personalizadas =====
// Cada recomendación trae de la BD:
//   aplica_ids: opciones del catálogo de su actividad para las que aplica (null = todas)
//   por_uso:    a qué se refiere su ahorro (por ducha, por ciclo, por descarga, ...)
// Aquí se filtran las que aplican a lo que el usuario eligió y se multiplica el ahorro
// de la investigación por sus respuestas (todo al mes, 1 mes = 30 días).

const OPCION = {
  ducha: (f) => f.ducha.regadera, lavado_ropa: (f) => f.ropa.tipo, lavado_trastes: (f) => f.trastes.metodo,
  sanitario: (f) => f.sanitario.tipo, riego: (f) => f.riego.metodo,
};

const redondear = (x) => Math.round(x * 10) / 10;

// Cuántas veces al mes ocurre el "uso" al que se refiere el ahorro, y cómo explicarlo.
function usosAlMes(porUso, f) {
  const p = n(f.personas);
  switch (porUso) {
    case 'DUCHA': return { usos: (p * n(f.ducha.frecuencia) * DIAS_MES) / 7, etiqueta: 'duchas al mes',
      base: `${p} ${p === 1 ? 'persona' : 'personas'} × ${n(f.ducha.frecuencia)} duchas por semana` };
    case 'MINUTO_DUCHA': return { usos: (p * n(f.ducha.frecuencia) * n(f.ducha.duracion) * DIAS_MES) / 7, etiqueta: 'minutos de ducha al mes',
      base: `${p} ${p === 1 ? 'persona' : 'personas'} × ${n(f.ducha.frecuencia)} duchas por semana × ${n(f.ducha.duracion)} min` };
    case 'CICLO': return { usos: (n(f.ropa.cargas) * DIAS_MES) / 7, etiqueta: 'cargas al mes',
      base: `${n(f.ropa.cargas)} cargas por semana` };
    case 'DESCARGA': return { usos: p * n(f.sanitario.descargas) * DIAS_MES, etiqueta: 'descargas al mes',
      base: `${p} ${p === 1 ? 'persona' : 'personas'} × ${n(f.sanitario.descargas)} descargas al día` };
    case 'LAVADO': return { usos: n(f.trastes.veces) * DIAS_MES, etiqueta: 'lavados al mes',
      base: `${n(f.trastes.veces)} ${n(f.trastes.veces) === 1 ? 'lavado' : 'lavados'} al día` };
    default: return null;
  }
}

export function recomendacionesPersonalizadas(f, cat, resultado) {
  const conCifra = [];
  const sinCifra = [];
  for (const r of cat.recomendaciones || []) {
    const act = r.actividad;
    const elegida = Number(OPCION[act]?.(f));
    if (r.aplica_ids && !r.aplica_ids.map(Number).includes(elegida)) continue; // no es tu caso
    const consumoMes = (resultado.porActividad[act] || 0) * DIAS_MES;
    if (consumoMes <= 0) continue; // no realizas esta actividad

    const max = r.ahorro_max == null ? null : Number(r.ahorro_max);
    const min = r.ahorro_min == null ? null : Number(r.ahorro_min);
    if (max == null || !r.por_uso) { sinCifra.push({ ...r }); continue; }

    let mesMin, mesMax, calculo, base;
    if (r.por_uso === 'PCT_ACTIVIDAD') {
      mesMin = min == null ? null : (min / 100) * consumoMes;
      mesMax = (max / 100) * consumoMes;
      base = `tu consumo de ${NOMBRES[act].toLowerCase()}: ${Math.round(consumoMes).toLocaleString('es-MX')} L al mes`;
      calculo = `${max}% × ${Math.round(consumoMes).toLocaleString('es-MX')} L`;
    } else {
      const u = usosAlMes(r.por_uso, f);
      if (!u || u.usos <= 0) continue;
      mesMin = min == null ? null : min * u.usos;
      mesMax = max * u.usos;
      base = u.base;
      const porUso = min == null || min === max ? `${max}` : `${min}-${max}`;
      calculo = `${porUso} L × ${redondear(u.usos).toLocaleString('es-MX')} ${u.etiqueta}`;
    }
    // Un ahorro no puede ser mayor que lo que hoy gastas en esa actividad.
    if (mesMin != null && mesMin > consumoMes) continue; // con tus respuestas no aplica (p. ej. duchas de 3 min)
    const tope = mesMax > consumoMes;
    conCifra.push({ ...r, ahorroMesMin: mesMin, ahorroMesMax: Math.min(mesMax, consumoMes), tope, base, calculo });
  }
  conCifra.sort((a, b) => b.ahorroMesMax - a.ahorroMesMax);
  const mayor = resultado.actividad_mayor;
  sinCifra.sort((a, b) => (b.actividad === mayor) - (a.actividad === mayor));
  return { conCifra, sinCifra };
}
