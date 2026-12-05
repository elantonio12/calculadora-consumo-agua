// MOTOR DE CÁLCULO PROVISIONAL.
// Es una implementación mínima para que las pantallas funcionen de punta a punta.
// Quien tenga el motor (RF-04/05) puede reemplazar este archivo manteniendo estas dos funciones:
//   calcular(form, cat)  ->  { porActividad, litros_dia, por_persona, nivel, actividad_mayor, porcentajes }
//   ahorroDucha(form, cat, nuevaDuracion) -> litros ahorrados al mes
// Reglas (del documento de investigación):
//  - cada coeficiente viene de la BD con rango litros_min/litros_max; aquí se usa el PUNTO MEDIO
//  - la cubeta y la tarja propia no tienen coeficiente: el usuario da el volumen
//  - día = semana / 7; mes = día x 30

export const ACTIVIDADES = ['ducha', 'lavado_ropa', 'lavado_trastes', 'sanitario', 'riego'];
export const NOMBRES = {
  ducha: 'Duchas', lavado_ropa: 'Lavadora', lavado_trastes: 'Trastes', sanitario: 'Sanitario', riego: 'Jardín',
};
export const LITROS_GARRAFON = 20;
export const DIAS_MES = 30;

export const valorMedio = (o) => (Number(o.litros_min) + Number(o.litros_max)) / 2;
const n = (v) => Number(v) || 0;
const buscar = (lista, id) => lista.find((o) => o.id === Number(id));

export function umbrales(cat) {
  const ref = (nivel) => (cat.referencias || []).find((r) => r.esquema === 'PROPUESTA_PROYECTO' && r.nivel === nivel);
  return {
    bajoMax: Number(ref('Bajo')?.litros_pp_dia_max ?? 50),
    moderadoMax: Number(ref('Moderado')?.litros_pp_dia_max ?? 100),
  };
}

export function clasificar(porPersona, cat) {
  const { bajoMax, moderadoMax } = umbrales(cat);
  if (porPersona < bajoMax) return 'BAJO';
  if (porPersona <= moderadoMax) return 'MODERADO';
  return 'ALTO';
}

export function calcular(f, cat) {
  const personas = Math.max(1, n(f.personas));
  const reg = buscar(cat.regaderas, f.ducha.regadera);
  const lav = buscar(cat.lavadoras, f.ropa.tipo);
  const tra = buscar(cat.trastes, f.trastes.metodo);
  const san = buscar(cat.sanitarios, f.sanitario.tipo);
  const rie = buscar(cat.riego, f.riego.metodo);

  const porActividad = {
    ducha: reg ? (personas * n(f.ducha.frecuencia) * n(f.ducha.duracion) * valorMedio(reg)) / 7 : 0,
    lavado_ropa: lav ? (n(f.ropa.cargas) * valorMedio(lav)) / 7 : 0,
    lavado_trastes: tra ? n(f.trastes.veces) * (tra.pide_volumen ? n(f.trastes.volumen) : valorMedio(tra)) : 0,
    sanitario: san ? personas * n(f.sanitario.descargas) * valorMedio(san) : 0,
    riego: rie
      ? (n(f.riego.veces) * (rie.pide_volumen ? n(f.riego.volumen) : n(f.riego.duracion) * valorMedio(rie))) / 7
      : 0,
  };
  const litros_dia = ACTIVIDADES.reduce((s, a) => s + porActividad[a], 0);
  const porcentajes = {};
  for (const a of ACTIVIDADES) porcentajes[a] = litros_dia > 0 ? (porActividad[a] / litros_dia) * 100 : 0;
  const actividad_mayor = litros_dia > 0 ? ACTIVIDADES.reduce((m, a) => (porActividad[a] > porActividad[m] ? a : m)) : null;
  const por_persona = litros_dia / personas;
  return { porActividad, litros_dia, por_persona, porcentajes, actividad_mayor, nivel: clasificar(por_persona, cat) };
}

// Litros que se ahorran al mes si la ducha dura `nueva` minutos en vez de la actual.
export function ahorroDucha(f, cat, nueva) {
  const reg = buscar(cat.regaderas, f.ducha.regadera);
  if (!reg) return 0;
  const minutos = Math.max(0, n(f.ducha.duracion) - n(nueva));
  const semana = n(f.personas) * n(f.ducha.frecuencia) * minutos * valorMedio(reg);
  return (semana / 7) * DIAS_MES;
}
