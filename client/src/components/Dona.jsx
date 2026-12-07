import { useEffect, useRef } from 'react';
import { ArcElement, Chart, DoughnutController } from 'chart.js';
import { ACTIVIDADES, NOMBRES } from '../lib/calculo.js';

export const COLORES = {
  ducha: '#0a7c86', lavado_ropa: '#2fa58a', lavado_trastes: '#8fcfbf', sanitario: '#f0b441', riego: '#e9806e',
};

Chart.register(ArcElement, DoughnutController);

export default function Dona({ porcentajes, centro, subcentro }) {
  const canvas = useRef(null);
  useEffect(() => {
    const valores = ACTIVIDADES.map((a) => porcentajes[a]);
    const conConsumo = valores.some((v) => v > 0);
    const chart = new Chart(canvas.current, {
      type: 'doughnut',
      data: { datasets: [{ data: conConsumo ? valores : [1],
        backgroundColor: conConsumo ? ACTIVIDADES.map((a) => COLORES[a]) : ['#e7efee'], borderWidth: 0 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '69%', animation: false,
        plugins: { tooltip: { enabled: false }, legend: { display: false } } },
    });
    return () => chart.destroy();
  }, [porcentajes]);
  const descripcion = ACTIVIDADES.map((a) => NOMBRES[a] + ' ' + Math.round(porcentajes[a]) + '%').join(', ');
  return <div className="dona">
    <canvas ref={canvas} role="img" aria-label={'Distribución del consumo · ' + descripcion} />
    <div className="dona__centro">
      <strong>{centro}</strong>
      <span>{subcentro}</span>
    </div>
  </div>;
}
