import { ACTIVIDADES, calcular } from './calculo.js';
import { conDefaults, deApi } from './formulario.js';
// Resumen del historial para la gráfica de avance. La métrica es litros por persona al día,
// para poder comparar estimaciones aunque cambie el número de personas del hogar.
export function resumenProgreso(historial) {
  const puntos = [...historial]
    .map((h) => ({
      id: h.id_estimacion,
      fecha: h.fecha,
      litrosDia: Number(h.litros_dia),
      personas: Number(h.num_personas) || 1,
      nivel: h.nivel,
    }))
    .map((p) => ({ ...p, porPersona: p.litrosDia / p.personas }))
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha) || a.id - b.id);

  const ultima = puntos[puntos.length - 1] || null;
  const anterior = puntos[puntos.length - 2] || null;
  const cambioPct = ultima && anterior && anterior.porPersona > 0
    ? ((ultima.porPersona - anterior.porPersona) / anterior.porPersona) * 100
    : null;
  const mejor = puntos.reduce((m, p) => (!m || p.porPersona < m.porPersona ? p : m), null);
  return { puntos, ultima, anterior, cambioPct, mejor };
}


// Avance por actividad: recalcula cada estimación guardada con sus respuestas y los coeficientes
// actuales del catálogo. Valores en litros por persona al día.
export function avancePorActividad(estimaciones, cat) {
  const filas = estimaciones.map((d) => {
    const r = calcular(conDefaults(deApi(d), cat), cat);
    const personas = Number(d.num_personas) || 1;
    return { id: d.id_estimacion, fecha: d.fecha, porActividad: r.porActividad, personas };
  });
  const resultado = {};
  for (const a of ACTIVIDADES) {
    const puntos = filas.map((f) => ({ id: f.id, fecha: f.fecha, valor: f.porActividad[a] / f.personas }));
    const ultimo = puntos[puntos.length - 1] || null;
    const anterior = puntos[puntos.length - 2] || null;
    const cambioPct = ultimo && anterior && anterior.valor > 0 ? ((ultimo.valor - anterior.valor) / anterior.valor) * 100 : null;
    resultado[a] = { puntos, ultimo, anterior, cambioPct };
  }
  return resultado;
}

// Qué tan lejos está la última estimación de la meta (litros por persona al día).
export function estadoMeta(ultimaPorPersona, meta) {
  if (meta == null || ultimaPorPersona == null) return null;
  const faltan = ultimaPorPersona - meta;
  return {
    alcanzada: faltan <= 0,
    faltan: Math.max(0, faltan),
    pctReducir: faltan > 0 ? (faltan / ultimaPorPersona) * 100 : 0,
  };
}
