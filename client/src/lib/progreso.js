import { ACTIVIDADES } from './calculo.js';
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


// Los valores nulos dejan un hueco en la serie histórica.
export function avancePorActividad(estimaciones) {
  const filas = [...estimaciones].sort((a, b) => new Date(a.fecha) - new Date(b.fecha) || a.id_estimacion - b.id_estimacion);
  return Object.fromEntries(ACTIVIDADES.map((a) => {
    const puntos = filas.map((f) => {
      const litros = f.resultado?.porActividad?.[a];
      return { id: f.id_estimacion, fecha: f.fecha, valor: litros == null ? null : litros / f.num_personas };
    });
    const ultimo = puntos.at(-1) ?? null;
    const anterior = puntos.at(-2) ?? null;
    const cambioPct = ultimo?.valor != null && anterior?.valor > 0
      ? (ultimo.valor - anterior.valor) / anterior.valor * 100 : null;
    return [a, { puntos, ultimo, cambioPct }];
  }));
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
