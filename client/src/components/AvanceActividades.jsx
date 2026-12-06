import { ACTIVIDADES, NOMBRES } from '../lib/calculo.js';
import { fmt, fmtFecha } from '../lib/formulario.js';

// Múltiplos pequeños: una mini gráfica por actividad, cada una con su propia escala,
// para ver si bajó la ducha, la lavadora, etc. (L por persona al día).
const W = 220, H = 64, PAD = 6;

function Mini({ puntos }) {
  const max = Math.max(...puntos.map((p) => p.valor), 1);
  const x = (i) => PAD + (puntos.length === 1 ? (W - 2 * PAD) / 2 : (i * (W - 2 * PAD)) / (puntos.length - 1));
  const y = (v) => H - PAD - (v / max) * (H - 2 * PAD);
  const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mini__svg" aria-hidden="true">
      <line x1={PAD} x2={W - PAD} y1={H - PAD} y2={H - PAD} className="grafica__rejilla" />
      <path d={d} className="grafica__linea" />
      {puntos.map((p, i) => (
        <circle key={p.id} cx={x(i)} cy={y(p.valor)} r={4} className="grafica__punto">
          <title>{`${fmtFecha(p.fecha)}: ${fmt(p.valor, 1)} L por persona al día`}</title>
        </circle>
      ))}
    </svg>
  );
}

export default function AvanceActividades({ avance }) {
  return (
    <div className="minis">
      {ACTIVIDADES.map((a) => {
        const { puntos, ultimo, cambioPct } = avance[a];
        const baja = cambioPct != null && cambioPct < -0.5;
        const sube = cambioPct != null && cambioPct > 0.5;
        return (
          <article key={a} className="mini"
            aria-label={`${NOMBRES[a]}: ${fmt(ultimo.valor, 1)} litros por persona al día${cambioPct != null ? `, ${sube ? 'subió' : baja ? 'bajó' : 'sin cambio'} ${fmt(Math.abs(cambioPct), 0)}% contra la anterior` : ''}`}>
            <div className="mini__cabeza">
              <span className="mini__nombre">{NOMBRES[a]}</span>
              <span className={`mini__cambio ${baja ? 'resumen__baja' : sube ? 'resumen__sube' : ''}`}>
                {cambioPct == null ? '—' : baja ? `▼ ${fmt(Math.abs(cambioPct))}%` : sube ? `▲ ${fmt(cambioPct)}%` : 'sin cambio'}
              </span>
            </div>
            <p className="mini__valor"><strong>{fmt(ultimo.valor, 1)}</strong> L/persona/día</p>
            <Mini puntos={puntos} />
          </article>
        );
      })}
    </div>
  );
}
