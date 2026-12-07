import { ACTIVIDADES, NOMBRES } from '../lib/calculo.js';

export const COLORES = {
  ducha: '#0a7c86', lavado_ropa: '#2fa58a', lavado_trastes: '#8fcfbf', sanitario: '#f0b441', riego: '#e9806e',
};

// Gráfica circular hecha con SVG: cada actividad es un arco proporcional a su porcentaje.
export default function Dona({ porcentajes, centro, subcentro }) {
  let acumulado = 0;
  const total = ACTIVIDADES.reduce((s, a) => s + porcentajes[a], 0);
  return (
    <svg className="dona" viewBox="0 0 42 42" role="img"
      aria-label={`Distribución del consumo: ${ACTIVIDADES.map((a) => `${NOMBRES[a]} ${Math.round(porcentajes[a])}%`).join(', ')}`}>
      <circle cx="21" cy="21" r="15.915" fill="none" stroke="#e7efee" strokeWidth="6" />
      {total > 0 && ACTIVIDADES.map((a) => {
        const pct = porcentajes[a];
        if (pct <= 0) return null;
        const seg = (
          <circle key={a} cx="21" cy="21" r="15.915" fill="none" stroke={COLORES[a]} strokeWidth="6"
            strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={25 - acumulado} />
        );
        acumulado += pct;
        return seg;
      })}
      <text x="21" y="21.5" textAnchor="middle" className="dona__valor"
        textLength={centro.length > 6 ? 25 : undefined} lengthAdjust="spacingAndGlyphs">{centro}</text>
      <text x="21" y="26.5" textAnchor="middle" className="dona__sub">{subcentro}</text>
    </svg>
  );
}
