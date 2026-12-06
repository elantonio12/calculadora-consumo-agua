import Icon from '../components/Icon.jsx';
import { NOMBRES, umbrales } from '../lib/calculo.js';
import { resumenProgreso } from '../lib/progreso.js';
import GraficaProgreso from '../components/GraficaProgreso.jsx';
import { NIVELES, fmt, fmtFecha } from '../lib/formulario.js';

export default function Historial({ cat, usuario, historial, cargando, error, onVer, onEditar, onNueva, onLogin }) {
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
              <tr><th>Fecha</th><th>Consumo (L/día)</th><th>Mayor gasto</th><th>Nivel</th><th><span className="solo-lectores">Acciones</span></th></tr>
            </thead>
            <tbody>
              {historial.map((h) => (
                <tr key={h.id_estimacion}>
                  <td data-etiqueta="Fecha">{fmtFecha(h.fecha)}</td>
                  <td data-etiqueta="Consumo (L/día)"><strong>{fmt(h.litros_dia)}</strong> L</td>
                  <td data-etiqueta="Mayor gasto">{NOMBRES[h.actividad_mayor] || '—'}</td>
                  <td data-etiqueta="Nivel">{h.nivel ? <span className={`pildora pildora--${h.nivel.toLowerCase()}`}>{NIVELES[h.nivel]}</span> : '—'}</td>
                  <td className="tabla__celda">
                    <div className="tabla__acciones">
                    <button type="button" className="btn btn--suave btn--mini" onClick={() => onVer(h.id_estimacion)}><Icon nombre="ojo" tam={13} /> Ver detalle</button>
                    <button type="button" className="btn btn--contorno btn--mini" onClick={() => onEditar(h.id_estimacion)}><Icon nombre="lapiz" tam={13} /> Editar respuestas y recalcular</button>
                    </div>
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
      <article className="tarjeta tarjeta--grafica">
        <h2 className="tarjeta__titulo">Tu avance: litros por persona al día</h2>
        {puntos.length < 2 ? (
          <p className="pagina__sub">Haz otra estimación más adelante para ver cómo cambia tu consumo.</p>
        ) : (
          <GraficaProgreso puntos={puntos} bajoMax={bajoMax} moderadoMax={moderadoMax} />
        )}
        <p className="nivel__nota">Se compara por persona para que el cambio no dependa de cuántos viven en tu hogar. Líneas punteadas: escala propuesta por el proyecto.</p>
      </article>
    </>
  );
}
