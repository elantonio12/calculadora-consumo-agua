import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import Dona, { COLORES } from '../components/Dona.jsx';
import { ACTIVIDADES, NOMBRES, FACTORES, CRITERIOS } from '../lib/calculo.js';
import { NIVELES, fmt } from '../lib/formulario.js';

const PERIODOS = [
  { id: 'dia', texto: 'Diario', factor: FACTORES.dia, unidad: 'día' },
  { id: 'semana', texto: 'Semanal', factor: FACTORES.semana, unidad: 'semana' },
  { id: 'mes', texto: 'Mensual', factor: FACTORES.mes, unidad: 'mes' },
];

export default function Resultados({ resultado, usuario, estadoGuardado, onGuardar, onRecalcular, editando }) {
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
  const { bajoMax, moderadoMax } = resultado.umbrales ?? {};
  const nivel = resultado.nivel;
  const rango = resultado.periodos?.[periodo];
  const total = rango?.total[resultado.criterio] ?? resultado['litros_' + periodo] ?? resultado.litros_dia * p.factor;
  const textoRango = (r) => fmt(r.minimo, 2) + '–' + fmt(r.maximo, 2) + ' L';
  const porPersona = rango?.porPersona[resultado.criterio] ?? total / resultado.num_personas;

  return (
    <section className="pagina pagina--ancha">
      <div className="encabezado encabezado--fila">
        <div>
          <span className="insignia insignia--clara"><Icon nombre="check" tam={13} /> ESTIMACIÓN COMPLETA</span>
          <h1 className="pagina__titulo pagina__titulo--izq">Tu huella hídrica</h1>
          <p className="pagina__sub">La estimación abarca solo las cinco actividades del cuestionario. El consumo real total de la vivienda puede ser distinto.</p>
        </div>
        <button type="button" className="btn btn--contorno btn--chico" onClick={onRecalcular}><Icon nombre="refrescar" tam={14} /> {editando ? 'Editar respuestas' : 'Recalcular'}</button>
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
          <p className="cifra"><strong>{fmt(total, 2)}</strong> <span>litros</span></p>
          <p className="cifra__sub">{fmt(porPersona, 2)} litros por persona · {p.unidad}</p>
          {rango && <p className="cifra__sub">{CRITERIOS[resultado.criterio]} · Rango del hogar {textoRango(rango.total)}</p>}
          {rango && <p className="cifra__sub">Rango por persona {textoRango(rango.porPersona)}</p>}

          {nivel && <div className={`nivel nivel--${nivel.toLowerCase()}`}>
            <div className="nivel__fila">
              <span>Nivel de consumo</span>
              <span className="nivel__pildora">{NIVELES[nivel]}</span>
            </div>
            {resultado.umbrales && <>
            <div className="nivel__barra" aria-hidden="true">
              <span className={nivel === 'BAJO' ? 'on bajo' : 'bajo'} />
              <span className={nivel === 'MODERADO' ? 'on moderado' : 'moderado'} />
              <span className={nivel === 'ALTO' ? 'on alto' : 'alto'} />
            </div>
            <div className="nivel__etiquetas" aria-hidden="true">
              <span>0-{bajoMax} L</span><span>{bajoMax}-{moderadoMax} L</span><span>+{moderadoMax} L</span>
            </div>
            <p className="nivel__nota">
              Clasificación orientativa de Hyrax en litros por persona al día. Los niveles de servicio de la OMS describen acceso al agua y se consultan por separado.
            </p>
            </>}
            {nivel === 'BAJO' && (
              <p className="nivel__nota nivel__nota--aviso">
                Ojo: consumir poco no siempre significa ahorrar; también puede indicar falta de acceso al agua.
              </p>
            )}
          </div>}
        </article>

        <article className="tarjeta">
          <h2 className="tarjeta__titulo">Desglose por actividad</h2>
          {rango ? <div className="desglose">
            <Dona porcentajes={resultado.porcentajes} centro={fmt(total)} subcentro={'L / ' + p.unidad} />
            <ul className="leyenda">
              {ACTIVIDADES.map((a) => (
                <li key={a}>
                  <span className="leyenda__punto" style={{ background: COLORES[a] }} />
                  <span className="leyenda__nombre">{NOMBRES[a]}</span>
                  <span className="leyenda__valor">{fmt(rango.porActividad[a][resultado.criterio], 2)} L · {Math.round(resultado.porcentajes[a])}%<br /><small>{textoRango(rango.porActividad[a])}</small></span>
                </li>
              ))}
            </ul>
          </div> : <p className="cifra__sub">El registro original conserva los totales. El desglose y los rangos están disponibles al recalcular.</p>}
        </article>
      </div>

      {resultado.referenciasServicio?.length > 0 && <details className="tarjeta referencias-oms">
        <summary>Acceso al agua según la OMS (2020)</summary>
        <p className="nivel__nota">Estos niveles describen acceso y disponibilidad. No son metas de ahorro ni límites de consumo doméstico.</p>
        <dl>
          {resultado.referenciasServicio.map((r) => <div key={r.nivel}>
            <dt><strong>{r.nivel}</strong></dt><dd>{r.nota}</dd>
          </div>)}
        </dl>
        <a href="https://www.who.int/publications/i/item/9789240015241" target="_blank" rel="noreferrer">Consultar la referencia de la OMS</a>
      </details>}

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
            <Icon nombre="guardar" tam={14} /> {estadoGuardado.guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar estimación en mi historial'}
          </button>
        )}
      </div>
      {estadoGuardado.error && <p className="aviso aviso--error" role="alert">{estadoGuardado.error}</p>}
      {rango && <p className="enlace-centro"><a href="#/recomendaciones">Ver mis recomendaciones <Icon nombre="flecha" tam={14} /></a></p>}
    </section>
  );
}
