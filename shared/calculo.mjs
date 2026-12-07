export const ACTIVIDADES = ['ducha', 'lavado_ropa', 'lavado_trastes', 'sanitario', 'riego'];
export const NOMBRES = { ducha: 'Duchas', lavado_ropa: 'Lavadora', lavado_trastes: 'Trastes', sanitario: 'Sanitario', riego: 'Jardín' };
export const DIAS_MES = 30;
export const LITROS_GARRAFON = 20;
export const FACTORES = { dia: 1, semana: 7, mes: DIAS_MES };
export const CRITERIOS = { minimo: 'Mínimo', medio: 'Punto medio', maximo: 'Máximo' };
export class EntradaInvalida extends Error {}

function cantidad(v, nombre, max, min = 0, entero = false) {
  const x = typeof v === 'string' && v.trim() ? Number(v) : v;
  if (typeof x !== 'number' || !Number.isFinite(x) || x < min || x > max ||
      (entero ? !Number.isInteger(x) : Math.abs(x * 100 - Math.round(x * 100)) > 1e-8)) {
    throw new EntradaInvalida(nombre + ': valor fuera de rango o precisión inválida');
  }
  return x;
}

function coeficiente(min, max) {
  if (min == null || max == null || !Number.isFinite(Number(min)) ||
      !Number.isFinite(Number(max)) || Number(min) < 0 || Number(max) < Number(min)) {
    throw new EntradaInvalida('La opción elegida no tiene coeficientes válidos');
  }
  return [Number(min), Number(max)];
}
export const valorMedio = (o) => coeficiente(o.litros_min, o.litros_max).reduce((a, b) => a + b) / 2;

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

export function calcular(f, cat, criterio = f?.criterio === undefined ? 'medio' : f.criterio) {
  if (typeof criterio !== 'string' || !Object.hasOwn(CRITERIOS, criterio)) throw new EntradaInvalida('Criterio inválido');
  const opcion = (lista, id) => {
    const buscado = cantidad(id, 'Opción del catálogo', 2147483647, 1, true);
    const o = lista.find((item) => item.id === buscado);
    if (!o) throw new EntradaInvalida('Opción del catálogo no disponible');
    return o;
  };
  const personas = cantidad(f?.personas, 'Personas', 50, 1, true);
  const { ducha: d, ropa: l, trastes: t, sanitario: s, riego: g } = f;
  const reg = opcion(cat.regaderas, d?.regadera);
  const lav = opcion(cat.lavadoras, l?.tipo);
  const tra = opcion(cat.trastes, t?.metodo);
  const san = opcion(cat.sanitarios, s?.tipo);
  const rie = opcion(cat.riego, g?.metodo);
  const multiplicar = (o, usos) => coeficiente(o.litros_min, o.litros_max).map((x) => x * usos);
  const volumen = (x) => cantidad(x, 'Volumen en litros', 2000, 0.01);
  let sanitario;
  if (san.doble_descarga) {
    const reducidas = cantidad(s.reducidas, 'Descargas reducidas', 100);
    const completas = cantidad(s.completas, 'Descargas completas', 100);
    const [reducida, completa] = coeficiente(san.litros_reducida, san.litros_completa);
    sanitario = Array(2).fill(personas * (reducidas * reducida + completas * completa));
  } else {
    sanitario = multiplicar(san, personas * cantidad(s.descargas, 'Descargas', 100));
  }
  const lavados = cantidad(t.veces, 'Lavados de trastes diarios', 100);
  const riegos = cantidad(g.veces, 'Riegos semanales', 100) / 7;
  const diarios = {
    ducha: multiplicar(reg, personas * cantidad(d.frecuencia, 'Duchas semanales', 100) * cantidad(d.duracion, 'Minutos de ducha', 600) / 7),
    lavado_ropa: multiplicar(lav, cantidad(l.cargas, 'Cargas semanales', 200) / 7),
    lavado_trastes: tra.pide_volumen ? Array(2).fill(lavados * volumen(t.volumen)) : multiplicar(tra, lavados),
    sanitario,
    riego: rie.pide_volumen ? Array(2).fill(riegos * volumen(g.volumen)) :
      multiplicar(rie, riegos * (rie.unidad === 'L/uso' ? 1 : cantidad(g.duracion, 'Minutos de riego', 1440))),
  };
  const rango = ([minimo, maximo], factor) => ({
    minimo: minimo * factor, medio: (minimo + maximo) / 2 * factor, maximo: maximo * factor,
  });
  const suma = [0, 1].map((i) => ACTIVIDADES.reduce((total, a) => total + diarios[a][i], 0));
  const periodos = Object.fromEntries(Object.entries(FACTORES).map(([periodo, factor]) => [periodo, {
    total: rango(suma, factor),
    porPersona: rango(suma, factor / personas),
    porActividad: Object.fromEntries(ACTIVIDADES.map((a) => [a, rango(diarios[a], factor)])),
  }]));
  const porActividad = Object.fromEntries(ACTIVIDADES.map((a) => [a, periodos.dia.porActividad[a][criterio]]));
  const litros_dia = periodos.dia.total[criterio];
  const por_persona = litros_dia / personas;
  const porcentajes = Object.fromEntries(ACTIVIDADES.map((a) => [a, litros_dia ? porActividad[a] / litros_dia * 100 : 0]));
  const actividad_mayor = litros_dia ? ACTIVIDADES.reduce((m, a) => porActividad[a] > porActividad[m] ? a : m) : null;
  return { criterio, periodos, porActividad, litros_dia, por_persona, porcentajes, actividad_mayor,
    nivel: clasificar(por_persona, cat), umbrales: umbrales(cat) };
}

export function ahorroMensual(resultado, actividad, usoActual, usoNuevo) {
  const consumo = resultado.periodos?.mes.porActividad[actividad]?.[resultado.criterio] ?? 0;
  if (!Number.isFinite(usoActual) || usoActual <= 0 || !Number.isFinite(usoNuevo)) return 0;
  const reduccion = Math.max(0, Math.min(1, (usoActual - usoNuevo) / usoActual));
  return consumo * reduccion;
}
