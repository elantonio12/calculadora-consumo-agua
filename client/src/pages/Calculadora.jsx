import { CRITERIOS } from '../lib/calculo.js';
import Icon from '../components/Icon.jsx';
import { PASOS, validarPaso, fmtFecha } from '../lib/formulario.js';

// Campo numérico con unidad dentro de la caja, como en el mockup.
function Numero({ id, etiqueta, valor, onChange, unidad, ayuda, error, min = 0, step = 'any' }) {
  return (
    <div className="campo">
      <label className="campo__etiqueta campo__etiqueta--normal" htmlFor={id}>{etiqueta}</label>
      <div className={`entrada entrada--numero ${error ? 'entrada--error' : ''}`}>
        <input id={id} type="number" inputMode="decimal" min={min} step={step} value={valor}
          onChange={(e) => onChange(e.target.value)} aria-invalid={error ? 'true' : undefined}
          aria-describedby={`${id}-nota`} />
        <span className="entrada__unidad">{unidad}</span>
      </div>
      <p className={error ? 'campo__error' : 'campo__ayuda'} id={`${id}-nota`}>{error || ayuda || ' '}</p>
    </div>
  );
}

const rangoTexto = (o, unidad) => {
  if (o.doble_descarga) return `${o.litros_reducida} L reducida · ${o.litros_completa} L completa`;
  const a = Number(o.litros_min), b = Number(o.litros_max);
  const fmt = (x) => x.toLocaleString('es-MX', { maximumFractionDigits: 2 });
  return a === b ? `${fmt(a)} ${unidad}` : `${fmt(a)}-${fmt(b)} ${unidad}`;
};

// Lista desplegable con el rango y la fuente de la opción elegida (cada valor lleva su fuente).
function Seleccion({ id, etiqueta, valor, onChange, opciones, unidad, error }) {
  const op = opciones.find((o) => String(o.id) === String(valor));
  const detalle = !op ? '' : op.pide_volumen ? 'Sin cifra oficial: tú indicas el volumen.'
    : `${rangoTexto(op, op.unidad || unidad)} · ${op.fuente}${op.anio ? ` (${op.anio})` : ''}`;
  return (
    <div className="campo">
      <label className="campo__etiqueta campo__etiqueta--normal" htmlFor={id}>{etiqueta}</label>
      <div className={`entrada entrada--select ${error ? 'entrada--error' : ''}`}>
        <select id={id} value={valor} onChange={(e) => onChange(e.target.value)} aria-describedby={`${id}-nota`}>
          {!op && <option value={valor}>Selecciona una opción disponible</option>}
          {opciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
        </select>
      </div>
      <p className={error ? 'campo__error' : 'campo__ayuda'} id={`${id}-nota`} title={op?.nota || undefined}>{error || detalle || ' '}</p>
    </div>
  );
}

export default function Calculadora({ cat, form, setForm, paso, setPaso, errores, setErrores, onCalcular, calculando, editando, ultima, avisoUltima, onUsarUltima, onOcultarUltima }) {
  const actual = PASOS[paso];
  const set = (grupo, campo) => (v) => setForm((f) => (grupo ? { ...f, [grupo]: { ...f[grupo], [campo]: v } } : { ...f, [campo]: v }));
  const e = errores;

  function avanzar() {
    const err = validarPaso(actual.clave, form, cat);
    setErrores(err);
    if (Object.keys(err).length) return;
    if (paso === PASOS.length - 1) onCalcular();
    else setPaso(paso + 1);
  }

  function limpiar() {
    // Vacía los campos de este paso (las listas vuelven a la primera opción).
    setErrores({});
    setForm((f) => {
      const g = { ...f };
      if (actual.clave === 'ducha') { g.personas = ''; g.ducha = { ...f.ducha, frecuencia: '', duracion: '' }; }
      if (actual.clave === 'lavado_ropa') g.ropa = { ...f.ropa, cargas: '' };
      if (actual.clave === 'lavado_trastes') g.trastes = { ...f.trastes, veces: '', volumen: '' };
      if (actual.clave === 'sanitario') g.sanitario = { ...f.sanitario, descargas: '', reducidas: '', completas: '' };
      if (actual.clave === 'riego') g.riego = { ...f.riego, veces: '', duracion: '', volumen: '' };
      return g;
    });
  }

  const opTrastes = cat.trastes.find((o) => String(o.id) === String(form.trastes.metodo));
  const opSanitario = cat.sanitarios.find((o) => String(o.id) === String(form.sanitario.tipo));
  const opRiego = cat.riego.find((o) => String(o.id) === String(form.riego.metodo));

  return (
    <section className="pagina">
      <div className="encabezado encabezado--centro">
        <span className="insignia insignia--clara">CALCULADORA DOMÉSTICA</span>
        <h1 className="pagina__titulo">Conozcamos tus hábitos</h1>
        <p className="pagina__sub">{editando ? 'Edita las respuestas de tu estimación guardada.' : 'Responde con base en una semana habitual en tu hogar.'}</p>
      </div>

      {ultima && avisoUltima === 'mostrar' && (
        <div className="ultima" role="region" aria-label="Usar tu última configuración">
          <span className="ultima__icono"><Icon nombre="refrescar" tam={18} /></span>
          <div className="ultima__texto">
            <strong>¿Tu rutina no ha cambiado mucho?</strong>
            <p>Usa las respuestas de tu última estimación ({fmtFecha(ultima.fecha)}) y solo ajusta lo que sea distinto.</p>
          </div>
          <div className="ultima__acciones">
            <button type="button" className="btn btn--primario btn--chico" disabled={calculando} onClick={() => onUsarUltima(false)}>Usar y revisar</button>
            <button type="button" className="btn btn--contorno btn--chico" disabled={calculando} onClick={() => onUsarUltima(true)}>Calcular igual que la última</button>
            <button type="button" className="enlace-btn" onClick={onOcultarUltima}>Empezar de cero</button>
          </div>
        </div>
      )}
      {ultima && avisoUltima === 'usada' && (
        <p className="aviso aviso--ok" role="status">
          <Icon nombre="check" tam={14} /> Cargamos tus respuestas del {fmtFecha(ultima.fecha)}. Revisa cada paso y cambia lo que sea distinto.
        </p>
      )}

      <ol className="pasos" aria-label="Progreso del cuestionario">
        {PASOS.map((p, i) => {
          const estado = i < paso ? 'hecho' : i === paso ? 'actual' : 'pendiente';
          return (
            <li key={p.clave} className={`paso paso--${estado}`} aria-current={i === paso ? 'step' : undefined}>
              <button type="button" className="paso__boton" disabled={i > paso} onClick={() => { setErrores({}); setPaso(i); }}
                aria-label={`${p.corto}${estado === 'hecho' ? ' (completado)' : ''}`}>
                <span className="paso__circulo"><Icon nombre={estado === 'hecho' ? 'check' : p.icono} tam={16} /></span>
                <span className="paso__texto">{p.corto}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <form className="tarjeta-paso" onSubmit={(ev) => { ev.preventDefault(); avanzar(); }} noValidate>
        <div className="tarjeta-paso__cabeza">
          <span className="tarjeta-paso__icono"><Icon nombre={actual.icono} tam={20} /></span>
          <div>
            <p className="tarjeta-paso__paso">PASO {paso + 1} DE {PASOS.length}</p>
            <h2 className="tarjeta-paso__titulo">{actual.titulo}</h2>
          </div>
        </div>

        <div className="tarjeta-paso__campos">
          {actual.clave === 'ducha' && (
            <>
              <Numero id="personas" etiqueta="¿Cuántas personas viven en tu hogar?" valor={form.personas} onChange={set(null, 'personas')} unidad="personas" min={1} step={1} error={e.personas} />
              <Numero id="d-dur" etiqueta="Duración promedio de cada ducha" valor={form.ducha.duracion} onChange={set('ducha', 'duracion')} unidad="minutos" ayuda="Una ducha eficiente dura 5 minutos o menos." error={e['ducha.duracion']} />
              <Numero id="d-frec" etiqueta="Duchas por persona a la semana" valor={form.ducha.frecuencia} onChange={set('ducha', 'frecuencia')} unidad="veces" error={e['ducha.frecuencia']} />
              <Seleccion id="d-reg" etiqueta="Tipo de regadera" valor={form.ducha.regadera} onChange={set('ducha', 'regadera')} opciones={cat.regaderas} unidad="L/min" error={e['ducha.regadera']} />
            </>
          )}
          {actual.clave === 'lavado_ropa' && (
            <>
              <Numero id="l-cargas" etiqueta="¿Cuántas cargas lavan por semana?" valor={form.ropa.cargas} onChange={set('ropa', 'cargas')} unidad="cargas" error={e['ropa.cargas']} />
              <Seleccion id="l-tipo" etiqueta="Tipo de lavadora" valor={form.ropa.tipo} onChange={set('ropa', 'tipo')} opciones={cat.lavadoras} unidad="L/ciclo" error={e['ropa.tipo']} />
            </>
          )}
          {actual.clave === 'lavado_trastes' && (
            <>
              <Numero id="t-veces" etiqueta="¿Cuántas veces lavan trastes al día?" valor={form.trastes.veces} onChange={set('trastes', 'veces')} unidad="veces" error={e['trastes.veces']} />
              <Seleccion id="t-metodo" etiqueta="Método principal de lavado" valor={form.trastes.metodo} onChange={set('trastes', 'metodo')} opciones={cat.trastes} unidad="L/lavado" error={e['trastes.metodo']} />
              {opTrastes?.pide_volumen && (
                <Numero id="t-vol" etiqueta="¿Cuántos litros caben en tu tarja?" valor={form.trastes.volumen} onChange={set('trastes', 'volumen')} unidad="litros" error={e['trastes.volumen']} />
              )}
            </>
          )}
          {actual.clave === 'sanitario' && (
            <>
              <Seleccion id="s-tipo" etiqueta="Tipo de inodoro" valor={form.sanitario.tipo} onChange={set('sanitario', 'tipo')} opciones={cat.sanitarios} unidad="L/descarga" error={e['sanitario.tipo']} />
              {opSanitario?.doble_descarga ? (
                <>
                  <Numero id="s-red" etiqueta="Descargas reducidas por persona al día" valor={form.sanitario.reducidas ?? ''} onChange={set('sanitario', 'reducidas')} unidad="descargas" error={e['sanitario.reducidas']} />
                  <Numero id="s-com" etiqueta="Descargas completas por persona al día" valor={form.sanitario.completas ?? ''} onChange={set('sanitario', 'completas')} unidad="descargas" error={e['sanitario.completas']} />
                </>
              ) : (
                <Numero id="s-desc" etiqueta="Descargas por persona al día" valor={form.sanitario.descargas} onChange={set('sanitario', 'descargas')} unidad="descargas" error={e['sanitario.descargas']} />
              )}
            </>
          )}
          {actual.clave === 'riego' && (
            <>
              <Numero id="r-veces" etiqueta="¿Cuántas veces riegas por semana?" valor={form.riego.veces} onChange={set('riego', 'veces')} unidad="veces" error={e['riego.veces']} />
              {opRiego?.pide_volumen ? (
                <Numero id="r-vol" etiqueta="Litros que usas en cada riego" valor={form.riego.volumen} onChange={set('riego', 'volumen')} unidad="litros" ayuda="Número de cubetas por el volumen de tu cubeta." error={e['riego.volumen']} />
              ) : opRiego?.unidad !== 'L/uso' && (
                <Numero id="r-dur" etiqueta="Duración promedio de riego" valor={form.riego.duracion} onChange={set('riego', 'duracion')} unidad="minutos" error={e['riego.duracion']} />
              )}
              <Seleccion id="r-metodo" etiqueta="Método de riego" valor={form.riego.metodo} onChange={set('riego', 'metodo')} opciones={cat.riego} unidad="L/min" error={e['riego.metodo']} />
              <div className="campo">
                <label className="campo__etiqueta campo__etiqueta--normal" htmlFor="criterio">Criterio de estimación</label>
                <div className="entrada entrada--select">
                  <select id="criterio" value={form.criterio ?? 'medio'} onChange={(ev) => set(null, 'criterio')(ev.target.value)}>
                    {Object.entries(CRITERIOS).map(([id, texto]) => <option key={id} value={id}>{texto}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}
        </div>

        {e.calculo && <p className="aviso aviso--error" role="alert">{e.calculo}</p>}
        <div className="tarjeta-paso__pie">
          <button type="button" className="btn btn--suave btn--chico" onClick={limpiar}><Icon nombre="refrescar" tam={14} /> Limpiar</button>
          <div className="tarjeta-paso__nav">
            {paso > 0 && (
              <button type="button" className="btn btn--contorno btn--chico" onClick={() => { setErrores({}); setPaso(paso - 1); }}>
                <Icon nombre="atras" tam={14} /> Anterior
              </button>
            )}
            <button type="submit" className="btn btn--primario btn--chico" disabled={calculando}>
              {calculando ? 'Calculando…' : paso === PASOS.length - 1 ? <>Calcular consumo <Icon nombre="check" tam={14} /></> : <>Continuar <Icon nombre="flecha" tam={14} /></>}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
