import { useEffect, useState } from 'react';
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
  const [estadoGuardado, setEstadoGuardado] = useState(SIN_GUARDAR);
  const [tabAuth, setTabAuth] = useState('registro');
  const [historial, setHistorial] = useState([]);
  const [cargandoH, setCargandoH] = useState(false);
  const [errorH, setErrorH] = useState('');
  const [ultima, setUltima] = useState(null);        // { fecha, form } de la última estimación guardada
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

  useEffect(() => { guardarLocal(form); }, [form]);

  useEffect(() => {
    const titulos = { inicio: 'Inicio', calculadora: 'Calculadora', resultados: 'Resultados', recomendaciones: 'Recomendaciones', historial: 'Historial' };
    document.title = `${titulos[ruta]} · hyrax`;
  }, [ruta]);

  useEffect(() => {
    if (ruta !== 'historial' || !usuario) return;
    setCargandoH(true); setErrorH('');
    api.historial()
      .then((r) => setHistorial(r.estimaciones))
      .catch((e) => { if (e.status === 401) setUsuario(null); else setErrorH(e.message); })
      .finally(() => setCargandoH(false));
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
        return { fecha: d.fecha, form: conDefaults(deApi(d), cat) };
      })
      .then((x) => { if (vigente) setUltima(x); })
      .catch(() => { if (vigente) setUltima(null); });
    return () => { vigente = false; };
  }, [usuario, cat]);

  function onUsarUltima(calcularYa) {
    if (!ultima) return;
    setForm(ultima.form);
    setErrores({});
    setAvisoUltima('usada');
    if (calcularYa) {
      setResultado(calcular(ultima.form, cat));
      setEstadoGuardado(SIN_GUARDAR);
      ir('resultados');
    } else {
      setPaso(0);
    }
  }

  const abrirLogin = () => { setTabAuth('login'); ir('inicio'); };

  function onAuth(u) {
    setUsuario(u);
    ir(resultado ? 'resultados' : 'calculadora');
  }
  async function onSalir() {
    try { await api.logout(); } catch { /* si falla, igual se limpia la vista */ }
    setUsuario(null); setHistorial([]); setUltima(null); setEstadoGuardado(SIN_GUARDAR);
    ir('inicio');
  }

  function onCalcular() {
    setResultado(calcular(form, cat));
    setEstadoGuardado(SIN_GUARDAR);
    ir('resultados');
  }
  function onRecalcular() { setPaso(0); setErrores({}); ir('calculadora'); }
  function onNueva() {
    setForm(conDefaults(formInicial(), cat));
    setPaso(0); setErrores({}); setResultado(null); setEstadoGuardado(SIN_GUARDAR); setAvisoUltima('mostrar');
    ir('calculadora');
  }

  async function onGuardar() {
    if (!usuario) { abrirLogin(); return; }
    setEstadoGuardado({ guardando: true, guardada: false, error: '' });
    try {
      await api.guardar(aApi(form, resultado));
      setUltima({ fecha: new Date().toISOString(), form });
      setEstadoGuardado({ guardando: false, guardada: true, error: '' });
    } catch (e) {
      if (e.status === 401) setUsuario(null);
      setEstadoGuardado({ guardando: false, guardada: false, error: e.status === 401 ? 'Tu sesión expiró. Inicia sesión de nuevo.' : e.message });
    }
  }

  async function abrirEstimacion(id, destino) {
    try {
      const d = await api.detalle(id);
      const f = conDefaults(deApi(d), cat);
      setForm(f);
      if (destino === 'resultados') {
        setResultado(calcular(f, cat));
        setEstadoGuardado({ guardando: false, guardada: true, error: '' });
      } else {
        setPaso(0); setErrores({}); setResultado(null); setEstadoGuardado(SIN_GUARDAR);
      }
      ir(destino);
    } catch (e) {
      if (e.status === 401) setUsuario(null);
      setErrorH(e.message);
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
      errores={errores} setErrores={setErrores} onCalcular={onCalcular}
      ultima={usuario ? ultima : null} avisoUltima={avisoUltima} onUsarUltima={onUsarUltima} onOcultarUltima={() => setAvisoUltima('oculta')} />;
  } else if (ruta === 'resultados') {
    contenido = <Resultados cat={cat} resultado={resultado} usuario={usuario} estadoGuardado={estadoGuardado}
      onGuardar={onGuardar} onRecalcular={onRecalcular} />;
  } else if (ruta === 'recomendaciones') {
    contenido = <Recomendaciones cat={cat} resultado={resultado} form={form} />;
  } else {
    contenido = <Historial cat={cat} usuario={usuario} historial={historial} cargando={cargandoH} error={errorH}
      onVer={(id) => abrirEstimacion(id, 'resultados')} onEditar={(id) => abrirEstimacion(id, 'calculadora')}
      onNueva={onNueva} onLogin={abrirLogin} />;
  }

  return (
    <div className="app">
      <a href="#contenido" className="salto">Saltar al contenido</a>
      <Header ruta={ruta} usuario={usuario || null} onLogin={abrirLogin} onSalir={onSalir} />
      <main id="contenido" className="principal" tabIndex={-1}>{contenido}</main>
      <footer className="pie">hyrax · Proyecto de Ingeniería de Software · ESCOM · Equipo 4</footer>
    </div>
  );
}
