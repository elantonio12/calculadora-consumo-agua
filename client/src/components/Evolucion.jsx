import { useEffect, useRef, useState } from 'react';
import { Chart, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip } from 'chart.js';
import { fmt, fmtFecha } from '../lib/formulario.js';

Chart.register(CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip);

const METRICAS = {
  hogar: { titulo: 'Hogar', valor: (h) => Number(h.litros_dia) },
  persona: { titulo: 'Por persona', valor: (h) => h.litros_dia / h.num_personas },
};

export default function Evolucion({ historial }) {
  const canvas = useRef(null);
  const [metrica, setMetrica] = useState('hogar');

  useEffect(() => {
    const puntos = [...historial].reverse();
    const chart = new Chart(canvas.current, {
      type: 'line',
      data: {
        labels: puntos.map((h) => fmtFecha(h.fecha)),
        datasets: [{
          label: METRICAS[metrica].titulo + ' (L/día)',
          data: puntos.map(METRICAS[metrica].valor),
          borderColor: '#087d92',
          backgroundColor: '#087d92',
        }],
      },
      options: { scales: { y: { beginAtZero: true, title: { display: true, text: 'L/día' } } } },
    });
    return () => chart.destroy();
  }, [historial, metrica]);

  const [actual, anterior] = historial;
  return (
    <article className="tarjeta evolucion">
      <div className="tarjeta__cabeza">
        <h2 className="tarjeta__titulo">Evolución del consumo</h2>
        <div className="segmentos" aria-label="Consumo mostrado">
          {Object.entries(METRICAS).map(([id, { titulo }]) => (
            <button key={id} type="button" aria-pressed={metrica === id} className={metrica === id ? 'is-activo' : ''}
              onClick={() => setMetrica(id)}>{titulo}</button>
          ))}
        </div>
      </div>
      <canvas ref={canvas} role="img" aria-label={'Evolución del consumo diario · ' + METRICAS[metrica].titulo} />
      {anterior && <p className="cifra__sub">
        Cambio entre las dos estimaciones más recientes ({fmtFecha(anterior.fecha)} y {fmtFecha(actual.fecha)}) ·
        {' '}{Object.values(METRICAS).map(({ titulo, valor }) => {
          const diferencia = valor(actual) - valor(anterior);
          return titulo + ' ' + (diferencia > 0 ? '+' : '') + fmt(diferencia, 2) + ' L/día';
        }).join(' · ')}
      </p>}
    </article>
  );
}
