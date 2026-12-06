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
