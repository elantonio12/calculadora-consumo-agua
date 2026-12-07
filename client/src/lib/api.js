// Llamadas al backend. Las cookies de sesión viajan solas (mismo origen).
async function pedir(url, { method = 'GET', body } = {}) {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* respuesta sin JSON */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || 'No se pudo conectar con el servidor');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  catalogos: () => pedir('/api/catalogos'),
  me: () => pedir('/api/auth/me'),
  registro: (d) => pedir('/api/auth/registro', { method: 'POST', body: d }),
  login: (d) => pedir('/api/auth/login', { method: 'POST', body: d }),
  logout: () => pedir('/api/auth/logout', { method: 'POST' }),
  calcular: (d) => pedir('/api/calcular', { method: 'POST', body: d }),
  editar: (id, d) => pedir(`/api/estimaciones/${id}`, { method: 'PUT', body: d }),
  guardar: (d) => pedir('/api/estimaciones', { method: 'POST', body: d }),
  historial: () => pedir('/api/estimaciones'),
  detalle: (id) => pedir(`/api/estimaciones/${id}`),
  eliminar: (id) => pedir(`/api/estimaciones/${id}`, { method: 'DELETE' }),
  respuestas: () => pedir('/api/estimaciones/respuestas'),
  meta: () => pedir('/api/meta'),
  guardarMeta: (meta) => pedir('/api/meta', { method: 'PUT', body: { meta } }),
};
