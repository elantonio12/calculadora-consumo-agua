import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Inicio from './pages/Inicio.jsx';
import Calculadora from './pages/Calculadora.jsx';
import Resultados from './pages/Resultados.jsx';
import Recomendaciones from './pages/Recomendaciones.jsx';
import Historial from './pages/Historial.jsx';
import { api } from './lib/api.js';
import { calcular } from './lib/calculo.js';
import { PASOS, aApi, conDefaults, deApi, formInicial } from './lib/formulario.js';

const RUTAS = ['calculadora', 'resultados', 'recomendaciones', 'historial'];
const rutaActual = () => {
  const r = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return RUTAS.includes(r) ? r : 'inicio';
};
const ir = (ruta) => { window.location.hash = `#/${ruta === 'inicio' ? '' : ruta}`; };

// Guarda el cuestionario en la sesión del navegador para no perder respuestas al recargar.
const leerGuardado = () => {
  try { return JSON.parse(sessionStorage.getItem('hyrax-form')); } catch { return null; }
};
const guardarLocal = (f) => {
  try { sessionStorage.setItem('hyrax-form', JSON.stringify(f)); } catch { /* sin almacenamiento */ }
};

const SIN_GUARDAR = { guardando: false, guardada: false, error: '' };

export default function App() {
  const [ruta, setRuta] = useState(rutaActual());
  const [usuario, setUsuario] = useState(undefined); // undefined = comprobando
  const [cat, setCat] = useState(null);
  const [errorCat, setErrorCat] = useState('');
  const [form, setForm] = useState(() => leerGuardado() || formInicial());
  const [paso, setPaso] = useState(0);
  const [errores, setErrores] = useState({});
  const [resultado, setResultado] = useState(null);
  const [formResultado, setFormResultado] = useState(null);
  const [idEdicion, setIdEdicion] = useState(null);
  const [calculando, setCalculando] = useState(false);
  const claveGuardado = useRef(null);
  const guardando = useRef(false);
  const operacion = useRef(0);
  const abrirDetalle = useRef(0);
  const duenoEdicion = useRef(null);
  const [estadoGuardado, setEstadoGuardado] = useState(SIN_GUARDAR);
  const [tabAuth, setTabAuth] = useState('registro');
  const [errorSalida, setErrorSalida] = useState('');
  const [historial, setHistorial] = useState([]);
  const [cargandoH, setCargandoH] = useState(false);
  const [errorH, setErrorH] = useState('');
  const [ultima, setUltima] = useState(null);        // { fecha, form } de la última estimación guardada
  const [versionUltima, setVersionUltima] = useState(0);
  const [avisoUltima, setAvisoUltima] = useState('mostrar'); // 'mostrar' | 'usada' | 'oculta'

  useEffect(() => {
    const alCambiar = () => { setRuta(rutaActual()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);

  function cargarCatalogos() {
    setErrorCat('');
    api.catalogos()
      .then((c) => { setCat(c); setForm((f) => conDefaults(f, c)); })
      .catch((e) => setErrorCat(e.message));
  }
  useEffect(() => {
    cargarCatalogos();
    api.me().then((r) => setUsuario(r.usuario)).catch(() => setUsuario(null));
  }, []);

  useEffect(() => { guardarLocal(idEdicion == null ? form : null); }, [form, idEdicion]);

  useEffect(() => {
    const titulos = { inicio: 'Inicio', calculadora: 'Calculadora', resultados: 'Resultados', recomendaciones: 'Recomendaciones', historial: 'Historial' };
    document.title = `${titulos[ruta]} · hyrax`;
  }, [ruta]);

  useEffect(() => {
    if (ruta !== 'historial' || !usuario) return;
    setCargandoH(true); setErrorH('');
    let vigente = true;
    api.historial()
      .then((r) => { if (vigente) setHistorial(r.estimaciones); })
      .catch((e) => {
        if (!vigente) return;
        if (e.status === 401) setUsuario(null);
        else setErrorH(e.message);
      })
      .finally(() => { if (vigente) setCargandoH(false); });
    return () => { vigente = false; };
  }, [ruta, usuario]);

  // Carga la última estimación guardada para ofrecer "usar mi última configuración".
  useEffect(() => {
    if (!usuario || !cat) { setUltima(null); return; }
    let vigente = true;
    api.historial()
      .then(async (r) => {
        const u = r.estimaciones[0];
        if (!u) return null;
        const d = await api.detalle(u.id_estimacion);
        return { fecha: d.fecha, form: deApi(d) };
      })
      .then((x) => { if (vigente) setUltima(x); })
      .catch(() => { if (vigente) setUltima(null); });
    return () => { vigente = false; };
  }, [usuario, cat, versionUltima]);

  function onUsarUltima(calcularYa) {
    if (!ultima || calculando) return;
    onNueva(ultima.form, 'usada');
    if (calcularYa) ejecutarCalculo(ultima.form);
  }

  const abrirLogin = () => { setTabAuth('login'); ir('inicio'); };

  function onAuth(u) {
    setUsuario(u);
    if (duenoEdicion.current != null && duenoEdicion.current !== u.id_usuario) {
      onNueva();
      return;
    }
    ir(resultado ? 'resultados' : 'calculadora');
  }
  async function onSalir() {
    setErrorSalida('');
    try {
      await api.logout();
    } catch {
      setErrorSalida('No pudimos confirmar el cierre de sesión. Vuelve a intentarlo.');
      return;
    }
    operacion.current++;
    abrirDetalle.current++;
    setUsuario(null); setHistorial([]); setUltima(null); setAvisoUltima('mostrar'); setEstadoGuardado(SIN_GUARDAR);
    setIdEdicion(null); setResultado(null); setFormResultado(null); setCalculando(false);
    setPaso(0); setErrores({});
    duenoEdicion.current = null;
    claveGuardado.current = null;
    setForm(cat ? conDefaults(formInicial(), cat) : formInicial());
    ir('inicio');
  }

  async function ejecutarCalculo(respuestas) {
    if (calculando) return;
    const solicitud = ++operacion.current;
    setCalculando(true);
    try {
      calcular(respuestas, cat);
      const r = await api.calcular(aApi(respuestas, cat));
      if (solicitud !== operacion.current) return;
      claveGuardado.current = window.crypto.randomUUID();
      setResultado(r);
      setFormResultado(respuestas);
      setEstadoGuardado(SIN_GUARDAR);
      ir('resultados');
    } catch (e) {
      if (solicitud === operacion.current) setErrores({ calculo: e.message });
    } finally {
      if (solicitud === operacion.current) setCalculando(false);
    }
  }

  function onRecalcular() {
    if (formResultado) setForm(formResultado);
    setPaso(0); setErrores({}); ir('calculadora');
  }

  function onNueva(inicial = conDefaults(formInicial(), cat), aviso = 'mostrar') {
    operacion.current++;
    abrirDetalle.current++;
    setCalculando(false);
    setIdEdicion(null); setFormResultado(null);
    duenoEdicion.current = null;
    claveGuardado.current = null;
    setForm(inicial);
    setPaso(0); setErrores({}); setResultado(null); setEstadoGuardado(SIN_GUARDAR); setAvisoUltima(aviso);
    ir('calculadora');
  }

  async function onGuardar() {
    if (!usuario) { abrirLogin(); return; }
    if (guardando.current || !formResultado) return;
    guardando.current = true;
    const solicitud = operacion.current;
    setEstadoGuardado({ guardando: true, guardada: false, error: '' });
    try {
      const datos = aApi(formResultado, cat);
      const guardada = idEdicion
        ? await api.editar(idEdicion, datos)
        : await api.guardar({ ...datos, clave_guardado: claveGuardado.current });
      if (solicitud !== operacion.current) return;
      duenoEdicion.current = usuario.id_usuario;
      setIdEdicion(guardada.id_estimacion);
      setResultado(guardada.resultado);
      setVersionUltima((v) => v + 1);
      setEstadoGuardado({ guardando: false, guardada: true, error: '' });
    } catch (e) {
      if (solicitud !== operacion.current) return;
      if (e.status === 401) setUsuario(null);
      setEstadoGuardado({ guardando: false, guardada: false, error: e.status === 401 ? 'Tu sesión expiró. Inicia sesión de nuevo.' : e.message });
    } finally {
      guardando.current = false;
    }
  }

  async function abrirEstimacion(id, destino) {
    const solicitud = ++abrirDetalle.current;
    try {
      const d = await api.detalle(id);
      if (solicitud !== abrirDetalle.current) return;
      operacion.current++;
      setCalculando(false);
      const f = deApi(d);
      duenoEdicion.current = usuario.id_usuario;
      setIdEdicion(d.id_estimacion);
      setForm(f);
      setFormResultado(f);
      if (destino === 'resultados') {
        setResultado(d.resultado ?? { ...d, por_persona: d.litros_dia / d.num_personas });
        setEstadoGuardado({ guardando: false, guardada: true, error: '' });
      } else {
        setPaso(0); setErrores({}); setResultado(null); setEstadoGuardado(SIN_GUARDAR);
      }
      ir(destino);
    } catch (e) {
      if (solicitud !== abrirDetalle.current) return;
      if (e.status === 401) setUsuario(null);
      setErrorH(e.message);
    }
  }

  async function onEliminar(id) {
    try {
      await api.eliminar(id);
      setHistorial((h) => h.filter((x) => x.id_estimacion !== id));
      if (idEdicion === id) { setIdEdicion(null); setResultado(null); setEstadoGuardado(SIN_GUARDAR); }
      setVersionUltima((v) => v + 1); // la "última configuración" puede haber cambiado
    } catch (e) {
      if (e.status === 401) setUsuario(null);
      throw e;
    }
  }

  let contenido;
  if (ruta === 'inicio') {
    contenido = <Inicio usuario={usuario} tab={tabAuth} setTab={setTabAuth} onAuth={onAuth} onSalir={onSalir} />;
  } else if (errorCat) {
    contenido = (
      <section className="pagina"><div className="tarjeta vacio">
        <h2>No pudimos cargar los catálogos</h2>
        <p className="aviso aviso--error" role="alert">{errorCat}</p>
        <button type="button" className="btn btn--primario btn--chico" onClick={cargarCatalogos}>Reintentar</button>
      </div></section>
    );
  } else if (!cat) {
    contenido = <section className="pagina"><div className="tarjeta vacio"><p>Cargando…</p></div></section>;
  } else if (ruta === 'calculadora') {
    contenido = <Calculadora cat={cat} form={form} setForm={setForm} paso={Math.min(paso, PASOS.length - 1)} setPaso={setPaso}
      errores={errores} setErrores={setErrores} onCalcular={() => ejecutarCalculo(form)} calculando={calculando} editando={idEdicion != null}
      ultima={usuario && idEdicion == null ? ultima : null} avisoUltima={avisoUltima} onUsarUltima={onUsarUltima} onOcultarUltima={() => onNueva(conDefaults(formInicial(), cat), 'oculta')} />;
  } else if (ruta === 'resultados') {
    contenido = <Resultados resultado={resultado} usuario={usuario} estadoGuardado={estadoGuardado}
      onGuardar={onGuardar} onRecalcular={onRecalcular} editando={idEdicion != null} />;
  } else if (ruta === 'recomendaciones') {
    contenido = <Recomendaciones cat={cat} resultado={resultado} form={formResultado} usuario={usuario} />;
  } else {
    contenido = <Historial cat={cat} usuario={usuario} historial={historial} cargando={cargandoH} error={errorH}
      onVer={(id) => abrirEstimacion(id, 'resultados')} onEditar={(id) => abrirEstimacion(id, 'calculadora')}
      onNueva={() => onNueva()} onLogin={abrirLogin} onEliminar={onEliminar} />;
  }

  return (
    <div className="app">
      <a href="#contenido" className="salto">Saltar al contenido</a>
      <Header ruta={ruta} usuario={usuario || null} onLogin={abrirLogin} onSalir={onSalir} />
      <main id="contenido" className="principal" tabIndex={-1}>
        {errorSalida && <p className="aviso aviso--error" role="alert">{errorSalida}</p>}
        {contenido}
      </main>
      <footer className="pie">hyrax · Proyecto de Ingeniería de Software · ESCOM · Equipo 4</footer>
    </div>
  );
}
