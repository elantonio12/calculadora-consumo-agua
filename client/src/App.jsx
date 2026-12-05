import { useEffect, useState } from 'react';

export default function App() {
  const [estado, setEstado] = useState({ cargando: true });

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => setEstado({ cargando: false, data }))
      .catch(() => setEstado({ cargando: false, data: { ok: false, db: 'sin respuesta del servidor' } }));
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 640, margin: '3rem auto', padding: '0 1rem' }}>
      <h1>Calculadora de consumo de agua</h1>
      <p>Proyecto de Ingeniería de Software · ESCOM · Equipo 4</p>
      <h2>Estado del sistema</h2>
      {estado.cargando ? (
        <p>Comprobando conexión…</p>
      ) : (
        <p>
          Servidor: <strong>{estado.data.ok ? 'OK' : 'con problemas'}</strong> · Base de datos:{' '}
          <strong>{estado.data.db}</strong>
        </p>
      )}
    </main>
  );
}
