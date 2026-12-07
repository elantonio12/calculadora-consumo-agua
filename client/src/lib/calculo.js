import { CRITERIOS, DIAS_MES, NOMBRES, valorMedio } from '../../../shared/calculo.mjs';
export * from '../../../shared/calculo.mjs';

const n = (v) => Number(v) || 0;
const buscar = (lista, id) => lista.find((o) => o.id === Number(id));

// Litros que se ahorran al mes si la ducha dura `nueva` minutos en vez de la actual.
export function ahorroDucha(f, cat, nueva) {
  const reg = buscar(cat.regaderas, f.ducha.regadera);
  if (!reg) return 0;
  const minutos = Math.max(0, n(f.ducha.duracion) - n(nueva));
  const criterio = f.criterio ?? 'medio';
  if (!Object.hasOwn(CRITERIOS, criterio)) return 0;
  const medio = valorMedio(reg);
  const litros = criterio === 'minimo' ? Number(reg.litros_min) : criterio === 'maximo' ? Number(reg.litros_max) : medio;
  const semana = n(f.personas) * n(f.ducha.frecuencia) * minutos * litros;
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
function usosAlMes(porUso, f, cat) {
  const p = n(f.personas);
  switch (porUso) {
    case 'DUCHA': return { usos: (p * n(f.ducha.frecuencia) * DIAS_MES) / 7, etiqueta: 'duchas al mes',
      base: `${p} ${p === 1 ? 'persona' : 'personas'} × ${n(f.ducha.frecuencia)} duchas por semana` };
    case 'MINUTO_DUCHA': return { usos: (p * n(f.ducha.frecuencia) * n(f.ducha.duracion) * DIAS_MES) / 7, etiqueta: 'minutos de ducha al mes',
      base: `${p} ${p === 1 ? 'persona' : 'personas'} × ${n(f.ducha.frecuencia)} duchas por semana × ${n(f.ducha.duracion)} min` };
    case 'CICLO': return { usos: (n(f.ropa.cargas) * DIAS_MES) / 7, etiqueta: 'cargas al mes',
      base: `${n(f.ropa.cargas)} cargas por semana` };
    case 'DESCARGA': {
      const doble = buscar(cat.sanitarios, f.sanitario.tipo)?.doble_descarga;
      const descargas = doble ? n(f.sanitario.completas) : n(f.sanitario.descargas);
      const tipo = doble ? 'descargas completas' : 'descargas';
      return { usos: p * descargas * DIAS_MES, etiqueta: tipo + ' al mes',
        base: p + ' ' + (p === 1 ? 'persona' : 'personas') + ' × ' + descargas + ' ' + tipo + ' al día' };
    }
    case 'LAVADO': return { usos: n(f.trastes.veces) * DIAS_MES, etiqueta: 'lavados al mes',
      base: `${n(f.trastes.veces)} ${n(f.trastes.veces) === 1 ? 'lavado' : 'lavados'} al día` };
    default: return null;
  }
}

export function recomendacionesPersonalizadas(f, cat, resultado) {
  const conCifra = [];
  const sinCifra = [];
  const escenarios = [];
  for (const r of cat.recomendaciones || []) {
    const act = r.actividad;
    const elegida = Number(OPCION[act]?.(f));
    if (r.aplica_ids && !r.aplica_ids.map(Number).includes(elegida)) continue; // no es tu caso
    const consumoMes = (resultado.porActividad[act] || 0) * DIAS_MES;
    if (consumoMes <= 0) continue; // no realizas esta actividad
    if (r.escenario) { escenarios.push(r); continue; }

    const max = r.ahorro_max == null ? null : Number(r.ahorro_max);
    const min = r.ahorro_min == null ? null : Number(r.ahorro_min);
    if (!Number.isFinite(max) || max < 0 || (min != null && (!Number.isFinite(min) || min < 0 || min > max)) || !r.por_uso) { sinCifra.push({ ...r }); continue; }

    let mesMin, mesMax, calculo, base;
    if (r.por_uso === 'PCT_ACTIVIDAD') {
      mesMin = min == null ? null : (min / 100) * consumoMes;
      mesMax = (max / 100) * consumoMes;
      base = `tu consumo de ${NOMBRES[act].toLowerCase()}: ${Math.round(consumoMes).toLocaleString('es-MX')} L al mes`;
      calculo = `${max}% × ${Math.round(consumoMes).toLocaleString('es-MX')} L`;
    } else {
      const u = usosAlMes(r.por_uso, f, cat);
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
  return { conCifra, sinCifra, escenarios };
}
