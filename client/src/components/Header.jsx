import Icon from './Icon.jsx';

const NAV = [
  { ruta: 'calculadora', texto: 'Calculadora' },
  { ruta: 'resultados', texto: 'Resultados' },
  { ruta: 'recomendaciones', texto: 'Recomendaciones' },
  { ruta: 'historial', texto: 'Historial' },
];

export default function Header({ ruta, usuario, onLogin, onSalir }) {
  return (
    <header className="header">
      <div className="header__interior">
        <a className="logo" href="#/" aria-label="hyrax, ir al inicio">
          <span className="logo__marca"><Icon nombre="gota" tam={16} /></span>
          <span className="logo__texto">hyrax</span>
        </a>
        <nav className="nav" aria-label="Principal">
          {NAV.map((n) => (
            <a key={n.ruta} href={`#/${n.ruta}`} className={`nav__enlace ${ruta === n.ruta ? 'is-activo' : ''}`}
              aria-current={ruta === n.ruta ? 'page' : undefined}>
              {n.texto}
            </a>
          ))}
        </nav>
        <div className="header__acciones">
          {usuario ? (
            <>
              <span className="header__usuario" title={usuario.correo}>Hola, {usuario.nombre.split(' ')[0]}</span>
              <button type="button" className="enlace-btn" onClick={onSalir}>Cerrar sesión</button>
            </>
          ) : (
            <button type="button" className="enlace-btn" onClick={onLogin}>Iniciar sesión</button>
          )}
          <a href="#/calculadora" className="btn btn--primario btn--chico">Calcular ahora</a>
        </div>
      </div>
    </header>
  );
}
