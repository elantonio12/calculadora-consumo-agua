import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { NOMBRES, ahorroMensual, simularEscenario, LITROS_GARRAFON, recomendacionesPersonalizadas } from '../lib/calculo.js';
import { fmt, fmtFecha, aApi, deApi } from '../lib/formulario.js';
import { api } from '../lib/api.js';

const ICONO = { ducha: 'ducha', lavado_ropa: 'lavadora', lavado_trastes: 'trastes', sanitario: 'sanitario', riego: 'jardin' };

const ACCIONES = {
  ducha: 'Prueba acortar la duración de cada ducha.',
  lavado_ropa: 'Agrupa prendas en cargas completas para reducir los ciclos de lavadora.',
  lavado_trastes: 'Agrupa los trastes en menos lavados al día.',
  sanitario: 'Evita descargas innecesarias, como las que se hacen para tirar residuos.',
  riego: 'Reduce la frecuencia de riego cuando el suelo siga húmedo.',
};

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

function Simulador({ mayor, form, resultado, cat }) {
  const sanitarioDoble = cat.sanitarios.some((o) => o.id === Number(form.sanitario.tipo) && o.doble_descarga);
  const usos = {
    ducha: [form.ducha.duracion, 'Minutos por ducha', 'min'],
    lavado_ropa: [form.ropa.cargas, 'Cargas de lavadora por semana', 'cargas'],
    lavado_trastes: [form.trastes.veces, 'Lavados de trastes por día', 'lavados'],
    sanitario: sanitarioDoble ? [100, 'Porcentaje de descargas actuales (reducidas y completas)', '%']
      : [form.sanitario.descargas, 'Descargas por persona al día', 'descargas'],
    riego: [form.riego.veces, 'Riegos por semana', 'riegos'],
  };
  const [actual, etiqueta, unidad] = usos[mayor];
  const max = Number(actual);
  const [nuevo, setNuevo] = useState(max);
  const ahorro = ahorroMensual(resultado, mayor, max, nuevo);
  const garrafones = ahorro / LITROS_GARRAFON;

  return (
    <div className="simulador">
      <div className="simulador__izq">
        <span className="simulador__etiqueta">SIMULADOR DE AHORRO</span>
        <h2 className="simulador__titulo">{NOMBRES[mayor]}</h2>
        <label className="simulador__sub" htmlFor="simular-uso">{etiqueta}</label>
        <input id="simular-uso" type="range" min="0" max={max} step={Number.isInteger(max) ? 1 : 0.01}
          value={nuevo} onChange={(e) => setNuevo(Number(e.target.value))} className="deslizador"
          style={{ '--lleno': (max ? nuevo / max * 100 : 0) + '%' }} />
        <div className="simulador__rango"><span>0 {unidad}</span><span>{max} {unidad}</span></div>
        <p className="simulador__valor">{fmt(nuevo, 2)} {unidad}</p>
      </div>
      <div className="simulador__der" aria-live="polite">
        <span className="simulador__etiqueta">AHORRO POTENCIAL</span>
        <p className="simulador__ahorro">{fmt(ahorro)} L</p>
        <p className="simulador__mes">al mes</p>
        <p className="simulador__eq">Equivale a {fmt(garrafones, 1)} garrafones de {LITROS_GARRAFON} L</p>
        <p className="simulador__nota">Usa el consumo de tu estimación y un mes de 30 días.{mayor === "sanitario" && sanitarioDoble && " Ambos tipos de descarga se reducen en la misma proporción."}</p>
      </div>
    </div>
  );
}

const CONDICION_ESCENARIO = {
  ENJABONAR: 'Los minutos evitados todavía están incluidos en mi duración original.',
  CARGA_COMPLETA: 'Comparo la misma cantidad de ropa, sin sobrecargar la lavadora.',
  CUBETA: 'La cubeta cubre la misma tarea y demanda de agua de las plantas.',
  MICROIRRIGACION: 'Comparo microirrigación con mi aspersión convencional para la misma zona y demanda de agua.',
};

function Escenario({ r, resultado, form }) {
  const [datos, setDatos] = useState({});
  const [salida, setSalida] = useState(null);
  const [error, setError] = useState('');
  function actualizar(clave, valor) {
    setDatos((prev) => ({ ...prev, [clave]: valor }));
    setSalida(null);
    setError('');
  }
  function simular(ev) {
    ev.preventDefault();
    try {
      setSalida(simularEscenario(resultado, form, r, datos));
      setError('');
    } catch (err) {
      setSalida(null);
      setError(err.message);
    }
  }
  const numero = (clave, etiqueta, opcional = false) => <label className="campo">
    <span className="campo__etiqueta campo__etiqueta--normal">{etiqueta}</span>
    <span className="entrada"><input type="number" min="0" step="0.01" required={!opcional}
      value={datos[clave] ?? ''} onChange={(ev) => actualizar(clave, ev.target.value)} /></span>
  </label>;
  return <article className="rec">
    <h3 className="rec__titulo">{r.texto}</h3>
    <form onSubmit={simular}>
      {r.escenario === 'ENJABONAR' && numero('minutos', 'Minutos de flujo evitados por ducha')}
      {r.escenario === 'CARGA_COMPLETA' && <>
        {numero('ciclos', 'Ciclos propuestos por semana')}
        {numero('litros', 'Litros del ciclo nuevo (opcional si no cambia)', true)}
      </>}
      {r.escenario === 'CUBETA' && numero('litros', 'Litros que usarías con cubeta por sesión')}
      <label className="escenario__condicion">
        <input type="checkbox" checked={datos.comparable ?? false} onChange={(ev) => actualizar('comparable', ev.target.checked)} />
        {CONDICION_ESCENARIO[r.escenario]}
      </label>
      <button type="submit" className="btn btn--primario btn--mini">Calcular ahorro</button>
    </form>
    {error && <p className="campo__error" role="alert">{error}</p>}
    {salida && <p className="rec__ahorro-mes" role="status">
      <strong>{salida.ahorro != null ? fmt(salida.ahorro, 2) : fmt(salida.minimo, 2) + '–' + fmt(salida.maximo, 2)} L</strong> de ahorro al mes.
      {salida.incremento > 0 && <> La alternativa consumiría {fmt(salida.incremento, 2)} L más al mes.</>}
    </p>}
    <p className="rec__fuente">{r.fuente}</p>
  </article>;
}

// Permite ver el plan de la estimación recién calculada o de cualquier estimación guardada.
export default function Recomendaciones({ cat, resultado, form, usuario }) {
  const hayActual = Boolean(resultado?.porActividad && form);
  const [historial, setHistorial] = useState([]);
  const [seleccion, setSeleccion] = useState(hayActual ? 'actual' : null);
  const [guardada, setGuardada] = useState(null); // { id, resultado, form }
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!usuario) { setHistorial([]); return undefined; }
    let vigente = true;
    api.historial()
      .then((r) => {
        if (!vigente) return;
        setHistorial(r.estimaciones);
        // Sin estimación recién calculada, se muestra la más reciente guardada.
        setSeleccion((s) => s ?? (r.estimaciones[0] ? String(r.estimaciones[0].id_estimacion) : null));
      })
      .catch(() => { if (vigente) setHistorial([]); });
    return () => { vigente = false; };
  }, [usuario]);

  useEffect(() => {
    if (!seleccion || seleccion === 'actual') { setGuardada(null); setError(''); return undefined; }
    let vigente = true;
    setCargando(true); setError('');
    (async () => {
      const d = await api.detalle(seleccion);
      const f = deApi(d);
      // Las estimaciones guardadas antes del motor actual no tienen desglose: se calcula al momento, sin guardar.
      const r = d.resultado?.porActividad ? d.resultado : await api.calcular(aApi(f, cat));
      return { id: seleccion, resultado: r, form: f };
    })()
      .then((x) => { if (vigente) setGuardada(x); })
      .catch(() => { if (vigente) { setGuardada(null); setError('No pudimos generar recomendaciones para esa estimación. Prueba con otra o edítala desde el historial.'); } })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [seleccion, cat]);

  const opciones = [
    ...(hayActual ? [{ valor: 'actual', texto: 'Estimación actual (recién calculada)' }] : []),
    ...historial.map((h) => ({
      valor: String(h.id_estimacion),
      texto: `${fmtFecha(h.fecha)}, ${new Date(h.fecha).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} · ${fmt(h.litros_dia)} L/día${h.nivel ? ` · ${h.nivel.charAt(0)}${h.nivel.slice(1).toLowerCase()}` : ''}`,
    })),
  ];
  const selector = opciones.length > 1 || (opciones.length === 1 && !hayActual) ? (
    <div className="selector-estimacion">
      <label htmlFor="rec-estimacion" className="campo__etiqueta campo__etiqueta--normal">Ver recomendaciones de</label>
      <div className="entrada entrada--select">
        <select id="rec-estimacion" value={seleccion ?? ''} onChange={(e) => setSeleccion(e.target.value)}>
          {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
        </select>
      </div>
    </div>
  ) : null;

  const activa = seleccion === 'actual' ? { resultado, form } : guardada;
  const pendiente = seleccion && seleccion !== 'actual' && (cargando || !guardada) && !error;

  if (pendiente) {
    return <section className="pagina pagina--ancha">{selector}<div className="tarjeta vacio"><p>Preparando tus recomendaciones…</p></div></section>;
  }
  if (error) {
    return <section className="pagina pagina--ancha">{selector}<div className="tarjeta vacio"><p className="aviso aviso--error" role="alert">{error}</p></div></section>;
  }
  return <Plan key={seleccion ?? 'ninguna'} cat={cat} resultado={activa?.resultado} form={activa?.form} selector={selector} />;
}

function Plan({ cat, resultado, form, selector }) {
  if (!resultado?.porActividad || !form) {
    return (
      <section className="pagina">
        <div className="tarjeta vacio">
          <span className="vacio__icono"><Icon nombre="bombilla" tam={22} /></span>
          <h2>Calcula tu consumo para ver recomendaciones</h2>
          <p>Con tus respuestas identificamos la actividad donde más puedes ahorrar.</p>
          <a href="#/calculadora" className="btn btn--primario">Ir a la calculadora <Icon nombre="flecha" tam={15} /></a>
        </div>
      </section>
    );
  }

  const mayor = resultado.actividad_mayor;
  const { conCifra, sinCifra, escenarios } = recomendacionesPersonalizadas(form, cat, resultado);
  const consejoMayor = [...conCifra, ...sinCifra, ...escenarios].find((r) => r.actividad === mayor);

  return (
    <section className="pagina pagina--ancha">
      <div className="encabezado encabezado--centro">
        <span className="insignia insignia--clara"><Icon nombre="bombilla" tam={13} /> PLAN PERSONALIZADO</span>
        <h1 className="pagina__titulo">Pequeños cambios, gran impacto</h1>
        <p className="pagina__sub">Recomendaciones realistas basadas en los hábitos que compartiste.</p>
      </div>
      {selector}

      {mayor && (
        <div className="oportunidad">
          <div>
            <span className="oportunidad__etiqueta">Tu mayor oportunidad</span>
            <h2 className="oportunidad__titulo">{NOMBRES[mayor]} representa el mayor consumo</h2>
            <p className="oportunidad__texto">{consejoMayor?.texto ?? ACCIONES[mayor]}</p>
          </div>
          <div className="oportunidad__cifra"><strong>{Math.round(resultado.porcentajes[mayor])}%</strong><span>de tu consumo diario</span></div>
        </div>
      )}

      <h2 className="subtitulo">Lo que más te ahorraría</h2>
      {conCifra.length ? (
        <div className="recs">{conCifra.map((r, i) => <Tarjeta key={r.id} r={r} destacada={i === 0} />)}</div>
      ) : (
        <p className="nota-pie nota-pie--izq">Las fuentes disponibles para tus opciones no dan una cifra de ahorro aplicable.</p>
      )}

      {mayor && <Simulador key={mayor + JSON.stringify(form)} mayor={mayor} form={form} resultado={resultado} cat={cat} />}

      {escenarios.length > 0 && <>
        <h2 className="subtitulo">Compara cambios de hábito</h2>
        <div className="recs">{escenarios.filter((r) => CONDICION_ESCENARIO[r.escenario]).map((r) => (
          <Escenario key={r.id + ':' + JSON.stringify(form)} r={r} resultado={resultado} form={form} />
        ))}</div>
      </>}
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
