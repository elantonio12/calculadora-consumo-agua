import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import Dona, { COLORES } from '../components/Dona.jsx';
import { ACTIVIDADES, NOMBRES, DIAS_MES, umbrales } from '../lib/calculo.js';
import { NIVELES, fmt } from '../lib/formulario.js';

const PERIODOS = [
  { id: 'dia', texto: 'Diario', factor: 1, unidad: 'día' },
  { id: 'semana', texto: 'Semanal', factor: 7, unidad: 'semana' },
  { id: 'mes', texto: 'Mensual', factor: DIAS_MES, unidad: 'mes' },
];

export default function Resultados({ cat, resultado, usuario, estadoGuardado, onGuardar, onRecalcular }) {
  const [periodo, setPeriodo] = useState('dia');

  if (!resultado) {
    return (
      <section className="pagina">
        <div className="tarjeta vacio">
          <span className="vacio__icono"><Icon nombre="gota" tam={22} /></span>
          <h2>Aún no tienes una estimación</h2>
          <p>Responde el cuestionario de cinco pasos para ver tu huella hídrica.</p>
          <a href="#/calculadora" className="btn btn--primario">Ir a la calculadora <Icon nombre="flecha" tam={15} /></a>
        </div>
      </section>
    );
  }

  const p = PERIODOS.find((x) => x.id === periodo);
  const { bajoMax, moderadoMax } = umbrales(cat);
  const nivel = resultado.nivel;
  const total = resultado.litros_dia * p.factor;

  return (
    <section className="pagina pagina--ancha">
      <div className="encabezado encabezado--fila">
        <div>
          <span className="insignia insignia--clara"><Icon nombre="check" tam={13} /> ESTIMACIÓN COMPLETA</span>
          <h1 className="pagina__titulo pagina__titulo--izq">Tu huella hídrica</h1>
          <p className="pagina__sub">Una fotografía de cómo usa el agua tu hogar.</p>
        </div>
        <button type="button" className="btn btn--contorno btn--chico" onClick={onRecalcular}><Icon nombre="refrescar" tam={14} /> Recalcular</button>
      </div>

      <div className="resultados">
        <article className="tarjeta">
          <div className="tarjeta__cabeza">
            <h2 className="tarjeta__titulo">Consumo estimado del hogar</h2>
            <div className="segmentos" role="tablist" aria-label="Periodo">
              {PERIODOS.map((x) => (
                <button key={x.id} type="button" role="tab" aria-selected={periodo === x.id} className={periodo === x.id ? 'is-activo' : ''}
                  onClick={() => setPeriodo(x.id)}>{x.texto}</button>
              ))}
            </div>
          </div>
          <p className="cifra"><strong>{fmt(total)}</strong> <span>litros</span></p>
          <p className="cifra__sub">{fmt(resultado.por_persona)} litros por persona al día</p>

          <div className={`nivel nivel--${nivel.toLowerCase()}`}>
            <div className="nivel__fila">
              <span>Nivel de consumo</span>
              <span className="nivel__pildora">{NIVELES[nivel]}</span>
            </div>
            <div className="nivel__barra" aria-hidden="true">
              <span className={nivel === 'BAJO' ? 'on bajo' : 'bajo'} />
              <span className={nivel === 'MODERADO' ? 'on moderado' : 'moderado'} />
              <span className={nivel === 'ALTO' ? 'on alto' : 'alto'} />
            </div>
            <div className="nivel__etiquetas" aria-hidden="true">
              <span>0-{bajoMax} L</span><span>{bajoMax}-{moderadoMax} L</span><span>+{moderadoMax} L</span>
            </div>
            <p className="nivel__nota">
              Escala propuesta por este proyecto a partir de los niveles de servicio de la OMS (2003); no es una norma oficial. Cifras en litros por persona al día.
            </p>
            {nivel === 'BAJO' && (
              <p className="nivel__nota nivel__nota--aviso">
                Ojo: consumir poco no siempre significa ahorrar; también puede indicar falta de acceso al agua.
              </p>
            )}
          </div>
        </article>

        <article className="tarjeta">
          <h2 className="tarjeta__titulo">Desglose por actividad</h2>
          <div className="desglose">
            <Dona porcentajes={resultado.porcentajes} centro={fmt(resultado.litros_dia)} subcentro="L / día" />
            <ul className="leyenda">
              {ACTIVIDADES.map((a) => (
                <li key={a}>
                  <span className="leyenda__punto" style={{ background: COLORES[a] }} />
                  <span className="leyenda__nombre">{NOMBRES[a]}</span>
                  <span className="leyenda__valor">{Math.round(resultado.porcentajes[a])}%</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </div>

      <div className="barra-guardar">
        <div className="barra-guardar__texto">
          <span className="barra-guardar__icono"><Icon nombre="reloj" tam={16} /></span>
          <div>
            <strong>De seguimiento a tu progreso</strong>
            <p>
              {estadoGuardado.guardada ? 'Estimación guardada en tu historial.'
                : usuario ? 'Guarda esta estimación para compararla después.'
                : 'Inicia sesión para guardar esta estimación.'}
            </p>
          </div>
        </div>
        {estadoGuardado.guardada ? (
          <a href="#/historial" className="btn btn--primario btn--chico"><Icon nombre="check" tam={14} /> Ver mi historial</a>
        ) : (
          <button type="button" className="btn btn--primario btn--chico" onClick={onGuardar} disabled={estadoGuardado.guardando}>
            <Icon nombre="guardar" tam={14} /> {estadoGuardado.guardando ? 'Guardando…' : 'Guardar estimación en mi historial'}
          </button>
        )}
      </div>
      {estadoGuardado.error && <p className="aviso aviso--error" role="alert">{estadoGuardado.error}</p>}
      <p className="enlace-centro"><a href="#/recomendaciones">Ver mis recomendaciones <Icon nombre="flecha" tam={14} /></a></p>
    </section>
  );
}
