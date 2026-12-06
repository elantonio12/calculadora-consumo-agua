import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { NOMBRES, ahorroDucha, LITROS_GARRAFON, valorMedio, recomendacionesPersonalizadas } from '../lib/calculo.js';
import { fmt } from '../lib/formulario.js';

const ICONO = { ducha: 'ducha', lavado_ropa: 'lavadora', lavado_trastes: 'trastes', sanitario: 'sanitario', riego: 'jardin' };

const f1 = (x) => Number(x).toLocaleString('es-MX', { maximumFractionDigits: 1 });
const litros = (x) => Math.round(x).toLocaleString('es-MX');

function porUsoTexto(r) {
  const a = r.ahorro_min == null ? null : Number(r.ahorro_min);
  const b = Number(r.ahorro_max);
  if (r.unidad?.startsWith('%')) return `${f1(b)}${r.unidad.replace('%', '%')}`;
  if (a == null) return `hasta ${f1(b)} ${r.unidad}`;
  return a === b ? `${f1(b)} ${r.unidad}` : `${f1(a)}-${f1(b)} ${r.unidad}`;
}

function Tarjeta({ r, destacada }) {
  const rango = r.ahorroMesMin == null ? `Hasta ${litros(r.ahorroMesMax)} L`
    : Math.round(r.ahorroMesMin) === Math.round(r.ahorroMesMax) ? `${litros(r.ahorroMesMax)} L`
    : `${litros(r.ahorroMesMin)}-${litros(r.ahorroMesMax)} L`;
  return (
    <article className={`rec ${destacada ? 'rec--destacada' : ''}`}>
      <div className="rec__cabeza">
        <span className="rec__icono"><Icon nombre={ICONO[r.actividad] || 'bombilla'} tam={16} /></span>
        <span className="rec__actividad">{NOMBRES[r.actividad]}</span>
      </div>
      <h3 className="rec__titulo">{r.texto}</h3>
      <p className="rec__ahorro-mes"><strong>{rango}</strong> al mes</p>
      <p className="rec__texto">Con tus respuestas: {r.base}.</p>
      <p className="rec__formula">Por uso: {porUsoTexto(r)} · Cálculo: {r.calculo}{r.tope ? ' (limitado a lo que hoy gastas)' : ''}</p>
      <p className="rec__fuente">{r.tipo_dato === 'DERIVADO' ? 'Cifra derivada · ' : ''}{r.fuente}</p>
    </article>
  );
}

function TarjetaSinCifra({ r }) {
  return (
    <article className="rec rec--simple">
      <div className="rec__cabeza">
        <span className="rec__icono"><Icon nombre={ICONO[r.actividad] || 'bombilla'} tam={16} /></span>
        <span className="rec__actividad">{NOMBRES[r.actividad]}</span>
      </div>
      <h3 className="rec__titulo">{r.texto}</h3>
      <p className="rec__ahorro rec__ahorro--sin"><Icon nombre="gota" tam={13} /> {r.tipo_dato === 'PENDIENTE' ? 'Ahorro aún sin cifra' : 'La fuente no da cifra'}</p>
      <p className="rec__fuente">{r.fuente}</p>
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
  const { conCifra, sinCifra } = recomendacionesPersonalizadas(form, cat, resultado);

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

      <h2 className="subtitulo">Lo que más te ahorraría</h2>
      {conCifra.length ? (
        <div className="recs">{conCifra.map((r, i) => <Tarjeta key={r.id} r={r} destacada={i === 0} />)}</div>
      ) : (
        <p className="nota-pie nota-pie--izq">Con lo que elegiste no encontramos cambios con ahorro medido: ya usas opciones eficientes.</p>
      )}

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

      {sinCifra.length > 0 && (
        <>
          <h2 className="subtitulo">Otros hábitos que ayudan</h2>
          <div className="recs">{sinCifra.map((r) => <TarjetaSinCifra key={r.id} r={r} />)}</div>
        </>
      )}
      <p className="nota-pie">Solo se muestran recomendaciones que aplican a lo que elegiste. El ahorro por uso viene de la investigación (las cifras "derivadas" son aritmética entre valores citados) y se multiplica por tus respuestas; 1 mes = 30 días. Varias opciones de la misma actividad son alternativas: no se suman.</p>
    </section>
  );
}
