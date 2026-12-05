import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { api } from '../lib/api.js';

function Campo({ id, etiqueta, icono, error, ...props }) {
  return (
    <div className="campo">
      <label className="campo__etiqueta" htmlFor={id}>{etiqueta}</label>
      <div className={`entrada ${error ? 'entrada--error' : ''}`}>
        <Icon nombre={icono} tam={16} className="entrada__icono" />
        <input id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      </div>
      {error && <p className="campo__error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

function TarjetaAuth({ tab, setTab, onAuth }) {
  const registro = tab === 'registro';
  const [d, setD] = useState({ nombre: '', correo: '', contrasena: '' });
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambia = (campo) => (e) => setD((x) => ({ ...x, [campo]: e.target.value }));

  function validar() {
    const e = {};
    if (registro && !d.nombre.trim()) e.nombre = 'Escribe tu nombre completo';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo.trim())) e.correo = 'Escribe un correo válido';
    if (registro ? d.contrasena.length < 8 : !d.contrasena) e.contrasena = registro ? 'Mínimo 8 caracteres' : 'Escribe tu contraseña';
    return e;
  }

  async function enviar(ev) {
    ev.preventDefault();
    setErrorGeneral('');
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length) return;
    setEnviando(true);
    try {
      const r = registro ? await api.registro(d) : await api.login({ correo: d.correo, contrasena: d.contrasena });
      onAuth(r.usuario);
    } catch (err) {
      setErrorGeneral(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="tarjeta-auth">
      <div className="pestanas" role="tablist" aria-label="Cuenta">
        <button type="button" role="tab" aria-selected={registro} className={registro ? 'is-activa' : ''}
          onClick={() => { setTab('registro'); setErrores({}); setErrorGeneral(''); }}>Crear cuenta</button>
        <button type="button" role="tab" aria-selected={!registro} className={!registro ? 'is-activa' : ''}
          onClick={() => { setTab('login'); setErrores({}); setErrorGeneral(''); }}>Iniciar sesión</button>
      </div>
      <h2 className="tarjeta-auth__titulo">{registro ? 'Empieza a ahorrar agua' : 'Qué gusto verte de nuevo'}</h2>
      <p className="tarjeta-auth__sub">{registro ? 'Guarda tus resultados y compara tu progreso.' : 'Accede a tus estimaciones guardadas.'}</p>
      <form onSubmit={enviar} noValidate>
        {registro && (
          <Campo id="nombre" etiqueta="NOMBRE COMPLETO" icono="usuario" placeholder="Ej. Mariana Torres" autoComplete="name"
            value={d.nombre} onChange={cambia('nombre')} error={errores.nombre} maxLength={100} />
        )}
        <Campo id="correo" etiqueta="CORREO ELECTRÓNICO" icono="correo" type="email" placeholder="tu@correo.com" autoComplete="email"
          value={d.correo} onChange={cambia('correo')} error={errores.correo} maxLength={254} />
        <Campo id="contrasena" etiqueta="CONTRASEÑA" icono="candado" type="password" placeholder="Mínimo 8 caracteres"
          autoComplete={registro ? 'new-password' : 'current-password'} value={d.contrasena} onChange={cambia('contrasena')} error={errores.contrasena} />
        {errorGeneral && <p className="aviso aviso--error" role="alert">{errorGeneral}</p>}
        <button type="submit" className="btn btn--primario btn--bloque" disabled={enviando}>
          {enviando ? 'Un momento…' : registro ? 'Crear mi cuenta' : 'Entrar a mi cuenta'} <Icon nombre="flecha" tam={15} />
        </button>
      </form>
      <p className="tarjeta-auth__pie"><Icon nombre="escudo" tam={14} /> Tus datos están protegidos y son privados</p>
    </div>
  );
}

export default function Inicio({ usuario, tab, setTab, onAuth, onSalir }) {
  return (
    <section className="inicio">
      <div className="inicio__texto">
        <span className="insignia"><Icon nombre="chispa" tam={13} /> CADA GOTA CUENTA</span>
        <h1 className="inicio__titulo">Conoce tu huella.<br /><span>Cuida el agua.</span></h1>
        <p className="inicio__parrafo">Descubre cuánta agua consume tu hogar y recibe acciones sencillas, personalizadas para tu rutina en México.</p>
        <div className="inicio__cta">
          <a href="#/calculadora" className="btn btn--primario">Calcular mi consumo <Icon nombre="flecha" tam={15} /></a>
          <span className="inicio__tiempo"><Icon nombre="reloj" tam={15} /> Solo toma 3 minutos</span>
        </div>
        <dl className="datos">
          <div><dt>5</dt><dd>hábitos clave</dd></div>
          <div><dt>100%</dt><dd>personalizado</dd></div>
          <div><dt>OMS</dt><dd>referencia global</dd></div>
        </dl>
      </div>
      {usuario ? (
        <div className="tarjeta-auth tarjeta-auth--sesion">
          <h2 className="tarjeta-auth__titulo">Hola, {usuario.nombre.split(' ')[0]}</h2>
          <p className="tarjeta-auth__sub">Ya iniciaste sesión. Tus estimaciones se guardan en tu historial.</p>
          <a href="#/calculadora" className="btn btn--primario btn--bloque">Hacer una estimación <Icon nombre="flecha" tam={15} /></a>
          <a href="#/historial" className="btn btn--suave btn--bloque">Ver mi historial</a>
          <button type="button" className="enlace-btn enlace-btn--centro" onClick={onSalir}>Cerrar sesión</button>
        </div>
      ) : (
        <TarjetaAuth tab={tab} setTab={setTab} onAuth={onAuth} />
      )}
    </section>
  );
}
