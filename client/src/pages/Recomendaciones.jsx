import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { NOMBRES, ahorroDucha, LITROS_GARRAFON, valorMedio } from '../lib/calculo.js';
import { fmt } from '../lib/formulario.js';

const ICONO = { ducha: 'ducha', lavado_ropa: 'lavadora', lavado_trastes: 'trastes', sanitario: 'sanitario', riego: 'jardin' };

function textoAhorro(r) {
  const a = r.ahorro_min == null ? null : Number(r.ahorro_min);
  const b = r.ahorro_max == null ? null : Number(r.ahorro_max);
  if (b == null) return null;
  const f = (x) => Number(x).toLocaleString('es-MX', { maximumFractionDigits: 1 });
  if (r.unidad?.startsWith('%')) return `Aprox. ${f(b)}${r.unidad.replace('%', '')}`;
  const unidad = r.unidad || 'L';
  if (a == null) return `Hasta ${f(b)} ${unidad}`;
  return a === b ? `Ahorra ${f(b)} ${unidad}` : `Ahorra ${f(a)}-${f(b)} ${unidad}`;
}

function Tarjeta({ r }) {
  const ahorro = textoAhorro(r);
  return (
    <article className="rec">
      <span className="rec__icono"><Icon nombre={ICONO[r.actividad] || 'bombilla'} tam={16} /></span>
      <h3 className="rec__titulo">{r.texto}</h3>
      {r.condicion && <p className="rec__texto">Aplica si: {r.condicion}.</p>}
      <p className={`rec__ahorro ${ahorro ? '' : 'rec__ahorro--sin'}`}>
        <Icon nombre="gota" tam={13} /> {ahorro || (r.tipo_dato === 'PENDIENTE' ? 'Sin cifra todavía' : 'Sin cifra en la fuente')}
      </p>
      {r.formula && <p className="rec__formula">Cálculo: {r.formula}</p>}
      <p className="rec__fuente">
        {r.tipo_dato === 'DERIVADO' ? 'Cifra derivada · ' : ''}{r.fuente}
      </p>
    </article>
  );
}

export default function Recomendaciones({ cat, resultado, form }) {
  const [nueva, setNueva] = useState(null);

  if (!resultado) {
    return (
      <section className="pagina">
        <div className="tarjeta vacio">
          <span className="vacio__icono"><Icon nombre="bombilla" tam={22} /></span>
          <h2>Primero calcula tu consumo</h2>
          <p>Con tus respuestas identificamos la actividad donde más puedes ahorrar.</p>
          <a href="#/calculadora" className="btn btn--primario">Ir a la calculadora <Icon nombre="flecha" tam={15} /></a>
        </div>
      </section>
    );
  }

  const mayor = resultado.actividad_mayor;
  const delMayor = cat.recomendaciones.filter((r) => r.actividad === mayor);
  const otras = cat.recomendaciones.filter((r) => r.actividad !== mayor);

  const durActual = Number(form.ducha.duracion) || 0;
  const maxSlider = Math.max(20, Math.ceil(durActual));
  const valor = nueva == null ? durActual : Math.min(nueva, maxSlider);
  const ahorro = ahorroDucha(form, cat, valor);
  const garrafones = ahorro / LITROS_GARRAFON;
  const regadera = cat.regaderas.find((o) => String(o.id) === String(form.ducha.regadera));

  return (
    <section className="pagina pagina--ancha">
      <div className="encabezado encabezado--centro">
        <span className="insignia insignia--clara"><Icon nombre="bombilla" tam={13} /> PLAN PERSONALIZADO</span>
        <h1 className="pagina__titulo">Pequeños cambios, gran impacto</h1>
        <p className="pagina__sub">Recomendaciones realistas basadas en los hábitos que compartiste.</p>
      </div>

      {mayor && (
        <div className="oportunidad">
          <div>
            <span className="oportunidad__etiqueta">Tu mayor oportunidad</span>
            <h2 className="oportunidad__titulo">{NOMBRES[mayor]} representa el mayor consumo</h2>
            <p className="oportunidad__texto">Con ajustes pequeños en esta actividad podrías notar la mayor diferencia sin cambiar drásticamente tu rutina.</p>
          </div>
          <div className="oportunidad__cifra"><strong>{Math.round(resultado.porcentajes[mayor])}%</strong><span>de tu consumo diario</span></div>
        </div>
      )}

      <div className="recs">{delMayor.map((r) => <Tarjeta key={r.id} r={r} />)}</div>

      <div className="simulador">
        <div className="simulador__izq">
          <span className="simulador__etiqueta">SIMULADOR DE AHORRO</span>
          <h2 className="simulador__titulo">¿Y si acortas tus duchas?</h2>
          <p className="simulador__sub">Mueve el control para descubrir tu ahorro potencial mensual.</p>
          <input type="range" min="0" max={maxSlider} step="1" value={valor} onChange={(e) => setNueva(Number(e.target.value))}
            aria-label="Nueva duración de la ducha en minutos" className="deslizador"
            style={{ '--lleno': `${(valor / maxSlider) * 100}%` }} />
          <div className="simulador__rango"><span>0 min</span><span>{maxSlider} min</span></div>
          <p className="simulador__valor">Nueva duración: {valor} {valor === 1 ? 'minuto' : 'minutos'}</p>
        </div>
        <div className="simulador__der" aria-live="polite">
          <span className="simulador__etiqueta">AHORRO POTENCIAL</span>
          <p className="simulador__ahorro">{fmt(ahorro)} L</p>
          <p className="simulador__mes">al mes</p>
          <p className="simulador__eq">Equivale a {fmt(garrafones, 1)} {Math.round(garrafones * 10) / 10 === 1 ? 'garrafón' : 'garrafones'} de agua</p>
          <p className="simulador__nota">
            Garrafón de {LITROS_GARRAFON} L. Con {regadera ? `~${fmt(valorMedio(regadera), 1)} L/min` : 'tu regadera'} (punto medio del rango de la fuente), tus {form.personas} personas y {form.ducha.frecuencia} duchas por persona a la semana; 1 mes = 30 días.
          </p>
        </div>
      </div>

      {otras.length > 0 && (
        <>
          <h2 className="subtitulo">Más ideas para otras actividades</h2>
          <div className="recs">{otras.map((r) => <Tarjeta key={r.id} r={r} />)}</div>
        </>
      )}
      <p className="nota-pie">Los ahorros "derivados" son aritmética entre valores citados en la investigación; se muestra el cálculo y la fuente de cada uno.</p>
    </section>
  );
}
