import { ACTIVIDADES, NOMBRES } from '../lib/calculo.js';
import { fmt, fmtFecha } from '../lib/formulario.js';
import { GraficaConsumo } from './Evolucion.jsx';

export default function AvanceActividades({ avance }) {
  return <div className="minis">
    {ACTIVIDADES.map((a) => {
      const { puntos, ultimo, cambioPct } = avance[a];
      const clase = cambioPct < 0 ? 'resumen__baja' : cambioPct > 0 ? 'resumen__sube' : '';
      return <article key={a} className="mini">
        <div className="mini__cabeza">
          <span className="mini__nombre">{NOMBRES[a]}</span>
          <span className={clase}>{cambioPct == null ? '—' : fmt(cambioPct, 1) + '%'}</span>
        </div>
        <p className="mini__valor">{ultimo?.valor == null ? 'Sin desglose en la última estimación'
          : <><strong>{fmt(ultimo.valor, 1)}</strong> L/persona/día</>}</p>
        {puntos.some((p) => p.valor != null) && <GraficaConsumo compacta unidad="L/persona/día"
          etiqueta={NOMBRES[a] + ' · Consumo por persona'} fechas={puntos.map((p) => fmtFecha(p.fecha))}
          series={[{ label: 'L/persona/día', data: puntos.map((p) => p.valor), borderColor: '#087d92' }]} />}
      </article>;
    })}
  </div>;
}
