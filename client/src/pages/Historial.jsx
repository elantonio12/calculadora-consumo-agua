import Evolucion from '../components/Evolucion.jsx';
import Icon from '../components/Icon.jsx';
import { NOMBRES, umbrales } from '../lib/calculo.js';
import { useEffect, useState } from 'react';
import { resumenProgreso, avancePorActividad, estadoMeta } from '../lib/progreso.js';
import AvanceActividades from '../components/AvanceActividades.jsx';
import { api } from '../lib/api.js';
import { NIVELES, fmt, fmtFecha } from '../lib/formulario.js';

export default function Historial({ cat, usuario, historial, cargando, error, onVer, onEditar, onNueva, onLogin, onEliminar }) {
  const [confirmando, setConfirmando] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState('');

  async function eliminar(id) {
    setEliminando(true); setErrorEliminar('');
    try {
      await onEliminar(id);
      setConfirmando(null);
    } catch (e) {
      setErrorEliminar(e.message);
    } finally {
      setEliminando(false);
    }
  }

  return (
    <section className="pagina pagina--media">
      <div className="encabezado encabezado--fila">
        <div>
          <span className="insignia insignia--clara"><Icon nombre="calendario" tam={13} /> MI PROGRESO</span>
          <h1 className="pagina__titulo pagina__titulo--izq">Historial de estimaciones</h1>
          <p className="pagina__sub">Compara tu consumo y observa cómo cambian tus hábitos.</p>
        </div>
        <button type="button" className="btn btn--primario btn--chico" onClick={onNueva}><Icon nombre="mas" tam={14} /> Nueva estimación</button>
      </div>

      {!usuario ? (
        <div className="tarjeta vacio">
          <span className="vacio__icono"><Icon nombre="candado" tam={22} /></span>
          <h2>Inicia sesión para ver tu historial</h2>
          <p>Tus estimaciones son privadas y estarán disponibles en todos tus dispositivos.</p>
          <button type="button" className="btn btn--primario btn--chico" onClick={onLogin}>Ir a iniciar sesión <Icon nombre="flecha" tam={14} /></button>
        </div>
      ) : cargando ? (
        <div className="tarjeta vacio"><p>Cargando tu historial…</p></div>
      ) : error ? (
        <div className="tarjeta vacio"><p className="aviso aviso--error" role="alert">{error}</p></div>
      ) : historial.length === 0 ? (
        <div className="tarjeta vacio">
          <span className="vacio__icono"><Icon nombre="calendario" tam={22} /></span>
          <h2>Aún no tienes estimaciones guardadas</h2>
          <p>Calcula tu consumo y guárdalo para empezar a seguir tu progreso.</p>
          <button type="button" className="btn btn--primario btn--chico" onClick={onNueva}>Hacer mi primera estimación <Icon nombre="flecha" tam={14} /></button>
        </div>
      ) : (
        <>
        <Progreso cat={cat} historial={historial} />
        <h2 className="subtitulo">Todas tus estimaciones</h2>
        <div className="tarjeta tarjeta--tabla">
          <table className="tabla">
            <thead>
              <tr><th>Fecha</th><th>Consumo (L/día)</th><th>Por persona (L/día)</th><th>Mayor gasto</th><th>Nivel</th><th><span className="solo-lectores">Acciones</span></th></tr>
            </thead>
            <tbody>
              {historial.map((h) => (
                <tr key={h.id_estimacion}>
                  <td data-etiqueta="Fecha">{fmtFecha(h.fecha)}</td>
                  <td data-etiqueta="Consumo (L/día)"><span><strong>{fmt(h.litros_dia)}</strong> L</span></td>
                  <td data-etiqueta="Por persona (L/día)">{fmt(h.litros_dia / h.num_personas, 2)} L</td>
                  <td data-etiqueta="Mayor gasto">{NOMBRES[h.actividad_mayor] || '—'}</td>
                  <td data-etiqueta="Nivel">{h.nivel ? <span className={`pildora pildora--${h.nivel.toLowerCase()}`}>{NIVELES[h.nivel]}</span> : '—'}</td>
                  <td className="tabla__celda">
                    <div className="tabla__acciones">
                    <button type="button" className="btn btn--suave btn--mini" onClick={() => onVer(h.id_estimacion)}><Icon nombre="ojo" tam={13} /> Ver detalle</button>
                    <button type="button" className="btn btn--contorno btn--mini" onClick={() => onEditar(h.id_estimacion)}><Icon nombre="lapiz" tam={13} /> Editar respuestas y recalcular</button>
                    {confirmando === h.id_estimacion ? (
                      <span className="confirmar" role="group" aria-label="Confirmar eliminación">
                        <span className="confirmar__texto">¿Eliminar? No se puede deshacer.</span>
                        <button type="button" className="btn btn--peligro btn--mini" disabled={eliminando} onClick={() => eliminar(h.id_estimacion)}>
                          {eliminando ? 'Eliminando…' : 'Sí, eliminar'}
                        </button>
                        <button type="button" className="enlace-btn" disabled={eliminando} onClick={() => { setConfirmando(null); setErrorEliminar(''); }}>Cancelar</button>
                      </span>
                    ) : (
                      <button type="button" className="btn btn--eliminar btn--mini" onClick={() => { setConfirmando(h.id_estimacion); setErrorEliminar(''); }}
                        aria-label={`Eliminar la estimación del ${fmtFecha(h.fecha)}`}><Icon nombre="basura" tam={13} /> Eliminar</button>
                    )}
                    </div>
                    {confirmando === h.id_estimacion && errorEliminar && <p className="campo__error" role="alert">{errorEliminar}</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
}

function Progreso({ cat, historial }) {
  const { puntos, ultima, cambioPct, mejor } = resumenProgreso(historial);
  const { bajoMax, moderadoMax } = umbrales(cat);
  const bajo = cambioPct != null && cambioPct < 0;
  const [meta, setMeta] = useState(null);
  const [respuestas, setRespuestas] = useState(null);
  const [errorExtra, setErrorExtra] = useState('');

  useEffect(() => {
    let vigente = true;
    setErrorExtra('');
    Promise.all([api.meta(), api.respuestas()])
      .then(([m, r]) => { if (vigente) { setMeta(m.meta); setRespuestas(r.estimaciones); } })
      .catch((e) => { if (vigente) setErrorExtra(e.message); });
    return () => { vigente = false; };
  }, [historial]);

  const avance = respuestas && respuestas.length ? avancePorActividad(respuestas) : null;

  return (
    <>
      <div className="resumen">
        <div className="resumen__tile">
          <span className="resumen__etiqueta">Última estimación</span>
          <strong>{fmt(ultima.porPersona)} L</strong>
          <span className="resumen__nota">por persona al día</span>
        </div>
        <div className="resumen__tile">
          <span className="resumen__etiqueta">Cambio vs. la anterior</span>
          {cambioPct == null ? (
            <><strong>—</strong><span className="resumen__nota">Necesitas dos estimaciones</span></>
          ) : (
            <>
              <strong className={bajo ? 'resumen__baja' : cambioPct > 0 ? 'resumen__sube' : ''}>
                {cambioPct > 0 ? '▲' : cambioPct < 0 ? '▼' : ''} {fmt(Math.abs(cambioPct), 1)}%
              </strong>
              <span className="resumen__nota">{bajo ? 'menos agua: vas bien' : cambioPct > 0 ? 'más agua que la vez anterior' : 'sin cambio'}</span>
            </>
          )}
        </div>
        <div className="resumen__tile">
          <span className="resumen__etiqueta">Tu mejor registro</span>
          <strong>{fmt(mejor.porPersona)} L</strong>
          <span className="resumen__nota">{fmtFecha(mejor.fecha)}</span>
        </div>
        <div className="resumen__tile">
          <span className="resumen__etiqueta">Estimaciones</span>
          <strong>{puntos.length}</strong>
          <span className="resumen__nota">guardadas</span>
        </div>
      </div>

      <Meta meta={meta} setMeta={setMeta} ultima={ultima.porPersona} bajoMax={bajoMax} moderadoMax={moderadoMax} />

      <Evolucion historial={historial} meta={meta} referencias={[bajoMax, moderadoMax]} />

      <article className="tarjeta tarjeta--grafica">
        <h2 className="tarjeta__titulo">Avance por actividad</h2>
        {errorExtra ? <p className="aviso aviso--error" role="alert">{errorExtra}</p>
          : !avance ? <p className="pagina__sub">Cargando…</p>
          : <AvanceActividades avance={avance} />}
        <p className="nivel__nota">Cada gráfica tiene su propia escala. Usa los desgloses guardados. Los registros sin desglose no tienen punto por actividad.</p>
      </article>
    </>
  );
}

function Meta({ meta, setMeta, ultima, bajoMax, moderadoMax }) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const estado = estadoMeta(ultima, meta);

  async function guardar(m) {
    setError('');
    if (m !== null && !(Number.isFinite(m) && m >= 10 && m <= 1000)) { setError('Escribe una meta entre 10 y 1,000 litros'); return; }
    setGuardando(true);
    try {
      const r = await api.guardarMeta(m);
      setMeta(r.meta); setEditando(false); setValor('');
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  }

  if (meta == null || editando) {
    const sugerencias = [moderadoMax, bajoMax].filter((v) => v < ultima);
    return (
      <div className="meta">
        <div className="meta__texto">
          <strong>{meta == null ? 'Ponte una meta' : 'Cambia tu meta'}</strong>
          <p>¿A cuántos litros por persona al día quieres llegar? Hoy estás en {fmt(ultima)} L.</p>
        </div>
        <form className="meta__acciones" onSubmit={(e) => { e.preventDefault(); guardar(Number(valor)); }} noValidate>
          {sugerencias.map((v) => (
            <button key={v} type="button" className="btn btn--suave btn--mini" disabled={guardando} onClick={() => guardar(v)}>
              {v} L ({v === moderadoMax ? 'límite Moderado' : 'límite Bajo'})
            </button>
          ))}
          <div className="entrada entrada--numero entrada--chica">
            <input type="number" inputMode="decimal" min="10" max="1000" placeholder="Otra" aria-label="Meta en litros por persona al día"
              value={valor} onChange={(e) => setValor(e.target.value)} />
            <span className="entrada__unidad">L</span>
          </div>
          <button type="submit" className="btn btn--primario btn--mini" disabled={guardando || valor === ''}>Guardar</button>
          {editando && <button type="button" className="enlace-btn" onClick={() => { setEditando(false); setError(''); }}>Cancelar</button>}
        </form>
        {error && <p className="campo__error meta__error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className={`meta ${estado.alcanzada ? 'meta--lograda' : ''}`}>
      <div className="meta__texto">
        <strong>Tu meta: {fmt(meta)} L por persona al día</strong>
        <p>
          {estado.alcanzada
            ? `¡La alcanzaste! Tu última estimación está en ${fmt(ultima)} L.`
            : `Te faltan ${fmt(estado.faltan)} L por persona al día (bajar ${fmt(estado.pctReducir)}% desde tus ${fmt(ultima)} L).`}
        </p>
        {!estado.alcanzada && (
          <div className="meta__barra" role="progressbar" aria-label="Avance hacia tu meta"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((meta / ultima) * 100)}>
            <span style={{ width: `${Math.min(100, (meta / ultima) * 100)}%` }} />
          </div>
        )}
      </div>
      <div className="meta__acciones">
        <button type="button" className="btn btn--contorno btn--mini" onClick={() => { setEditando(true); setValor(String(meta)); }}>Cambiar</button>
        <button type="button" className="enlace-btn" onClick={() => guardar(null)} disabled={guardando}>Quitar meta</button>
      </div>
    </div>
  );
}
