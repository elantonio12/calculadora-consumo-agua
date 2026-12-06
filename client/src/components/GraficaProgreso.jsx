import { useEffect, useRef, useState } from 'react';
import { NIVELES, fmt, fmtFecha } from '../lib/formulario.js';

// Gráfica de línea: litros por persona al día en cada estimación, con las líneas de
// referencia de la escala del proyecto (Bajo / Moderado). Una sola serie: el título la nombra.
const H = 240;

export default function GraficaProgreso({ puntos, bajoMax, moderadoMax, meta = null }) {
  const [activo, setActivo] = useState(null);
  // El SVG usa el ancho real del contenedor para que los textos no se encojan en el celular.
  const caja = useRef(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = caja.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const angosto = W < 480;
  const M = { arriba: 16, derecha: angosto ? 92 : 120, abajo: 34, izquierda: 40 };
  const anchoPlot = W - M.izquierda - M.derecha;
  const altoPlot = H - M.arriba - M.abajo;
  const maxDato = Math.max(...puntos.map((p) => p.porPersona));
  const tope = niceMax(Math.max(maxDato * 1.15, moderadoMax * 1.25, (meta || 0) * 1.15));
  const x = (i) => M.izquierda + (puntos.length === 1 ? anchoPlot / 2 : (i * anchoPlot) / (puntos.length - 1));
  const y = (v) => M.arriba + altoPlot - (v / tope) * altoPlot;
  const marcas = [0, tope / 4, tope / 2, (3 * tope) / 4, tope];
  // Etiquetas de fecha: primera, última y algunas intermedias para no encimarse.
  const cada = Math.max(1, Math.ceil(puntos.length / (angosto ? 3 : 5)));
  const linea = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.porPersona).toFixed(1)}`).join(' ');
  const p = activo == null ? null : puntos[activo];
  // Líneas de referencia; las etiquetas se separan si quedan encimadas.
  const referencias = [
    { clave: 'bajo', v: bajoMax, t: angosto ? `${bajoMax} L · Bajo` : `${bajoMax} L · límite Bajo` },
    { clave: 'moderado', v: moderadoMax, t: angosto ? `${moderadoMax} L · Moderado` : `${moderadoMax} L · límite Moderado` },
    ...(meta ? [{ clave: 'meta', v: meta, t: `Tu meta: ${fmt(meta)} L`, meta: true }] : []),
  ].map((r) => ({ ...r, yTexto: y(r.v) })).sort((a, b) => a.yTexto - b.yTexto);
  for (let i = 1; i < referencias.length; i++) {
    if (referencias[i].yTexto - referencias[i - 1].yTexto < 14) referencias[i].yTexto = referencias[i - 1].yTexto + 14;
  }

  return (
    <div className="grafica" ref={caja}>
      <svg viewBox={`0 0 ${W} ${H}`} className="grafica__svg" role="img"
        aria-label={`Litros por persona al día en tus ${puntos.length} estimaciones${meta ? `; tu meta es ${fmt(meta)} L` : ''}. ${puntos
          .map((q) => `${fmtFecha(q.fecha)}: ${fmt(q.porPersona)} L`).join('; ')}.`}
        onMouseLeave={() => setActivo(null)}>
        {marcas.map((m) => (
          <g key={m}>
            <line x1={M.izquierda} x2={W - M.derecha} y1={y(m)} y2={y(m)} className="grafica__rejilla" />
            <text x={M.izquierda - 8} y={y(m) + 4} textAnchor="end" className="grafica__eje">{fmt(m)}</text>
          </g>
        ))}
        {referencias.map((r) => (
          <g key={r.clave}>
            <line x1={M.izquierda} x2={W - M.derecha} y1={y(r.v)} y2={y(r.v)} className={r.meta ? 'grafica__meta' : 'grafica__ref'} />
            <text x={W - M.derecha + 6} y={r.yTexto + 4} className={r.meta ? 'grafica__meta-texto' : 'grafica__ref-texto'}>{r.t}</text>
          </g>
        ))}
        {puntos.map((q, i) => (i % cada === 0 || i === puntos.length - 1) && (
          <text key={q.id} x={x(i)} y={H - 10} textAnchor="middle" className="grafica__eje">
            {new Date(q.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })}
          </text>
        ))}
        {p && <line x1={x(activo)} x2={x(activo)} y1={M.arriba} y2={M.arriba + altoPlot} className="grafica__guia" />}
        <path d={linea} className="grafica__linea" />
        {puntos.map((q, i) => (
          <g key={q.id}>
            <circle cx={x(i)} cy={y(q.porPersona)} r={activo === i ? 6 : 4.5} className="grafica__punto" />
            {/* zona de contacto más grande que el punto */}
            <rect x={x(i) - Math.max(14, anchoPlot / puntos.length / 2)} y={M.arriba}
              width={Math.max(28, anchoPlot / puntos.length)} height={altoPlot} fill="transparent"
              tabIndex={0} aria-label={`${fmtFecha(q.fecha)}: ${fmt(q.porPersona)} litros por persona al día`}
              onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)} />
          </g>
        ))}
      </svg>
      {p && (
        <div className="grafica__tip" style={{
          left: `${(x(activo) / W) * 100}%`, top: `${(y(p.porPersona) / H) * 100}%`,
          transform: `translate(${activo > puntos.length / 2 ? '-105%' : '5%'}, -110%)`,
        }}>
          <strong>{fmtFecha(p.fecha)}</strong>
          <span>{fmt(p.porPersona)} L por persona al día</span>
          <span>{fmt(p.litrosDia)} L al día · {p.personas} {p.personas === 1 ? 'persona' : 'personas'}</span>
          {p.nivel && <span>Nivel {NIVELES[p.nivel]}</span>}
        </div>
      )}
    </div>
  );
}

function niceMax(v) {
  const paso = v <= 100 ? 25 : v <= 250 ? 50 : v <= 600 ? 100 : 250;
  return Math.ceil(v / paso) * paso;
}
