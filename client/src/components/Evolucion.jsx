import { useEffect, useRef, useState } from 'react';
import { Chart, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip, Legend } from 'chart.js';
import { fmt, fmtFecha } from '../lib/formulario.js';

Chart.register(CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip, Legend);

const METRICAS = {
  hogar: { titulo: 'Hogar', valor: (h) => Number(h.litros_dia) },
  persona: { titulo: 'Por persona', valor: (h) => h.litros_dia / h.num_personas },
};

export function GraficaConsumo({ fechas, series, etiqueta, unidad, compacta = false }) {
  const canvas = useRef(null);
  useEffect(() => {
    const chart = new Chart(canvas.current, {
      type: 'line',
      data: { labels: fechas, datasets: series },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        plugins: { legend: { display: !compacta && series.length > 1 } },
        scales: {
          x: { display: !compacta, ticks: { maxTicksLimit: 6 } },
          y: { beginAtZero: true, display: !compacta, title: { display: !compacta, text: unidad } },
        },
      },
    });
    return () => chart.destroy();
  }, [fechas, series, unidad, compacta]);
  return <div className={compacta ? 'mini__grafica' : 'evolucion__grafica'}>
    <canvas ref={canvas} role="img" aria-label={etiqueta} />
  </div>;
}

export default function Evolucion({ historial, meta, referencias = [] }) {
  const [metrica, setMetrica] = useState('persona');
  const puntos = [...historial].reverse();
  const medida = METRICAS[metrica];
  const unidad = metrica === 'persona' ? 'L/persona/día' : 'L/día';
  const series = [{ label: medida.titulo, data: puntos.map(medida.valor), borderColor: '#087d92' }];
  if (metrica === 'persona') {
    const lineas = [
      ...referencias.map((valor, i) => ({ valor, label: i === 0 ? 'Umbral bajo de Hyrax' : 'Umbral moderado de Hyrax', color: '#607878' })),
      ...(meta == null ? [] : [{ valor: meta, label: 'Tu meta', color: '#1e7d63' }]),
    ];
    for (const { valor, label, color } of lineas) {
      series.push({ label, data: puntos.map(() => valor), borderColor: color, borderDash: [4, 4], pointRadius: 0 });
    }
  }
  const [actual, anterior] = historial;
  return <article className="tarjeta evolucion">
    <div className="tarjeta__cabeza">
      <h2 className="tarjeta__titulo">Evolución del consumo</h2>
      <div className="segmentos" aria-label="Consumo mostrado">
        {Object.entries(METRICAS).map(([id, { titulo }]) => (
          <button key={id} type="button" aria-pressed={metrica === id} className={metrica === id ? 'is-activo' : ''}
            onClick={() => setMetrica(id)}>{titulo}</button>
        ))}
      </div>
    </div>
    <GraficaConsumo fechas={puntos.map((h) => fmtFecha(h.fecha))} series={series}
      etiqueta={'Evolución del consumo diario · ' + medida.titulo} unidad={unidad} />
    {anterior && <p className="cifra__sub">
      Cambio entre las dos estimaciones más recientes ·{' '}
      {Object.entries(METRICAS).map(([id, { titulo, valor }]) => {
        const diferencia = valor(actual) - valor(anterior);
        return titulo + ' ' + (diferencia > 0 ? '+' : '') + fmt(diferencia, 2) + (id === 'persona' ? ' L/persona/día' : ' L/día');
      }).join(' · ')}
    </p>}
  </article>;
}
