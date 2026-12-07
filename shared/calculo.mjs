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

export const LIMITES = { volumen: 2000, kg: 50, caudal: 1000, dispositivos: 1000, grupos: 20 };

export function caudalMedido(volumen, segundos, porHora = false) {
  const v = cantidad(volumen, 'Volumen del recipiente', LIMITES.volumen, 0.01);
  const t = cantidad(segundos, 'Segundos de medición', 3600, 0.01);
  const caudal = Math.round((porHora ? 3600 : 60) * v / t * 100) / 100;
  return cantidad(caudal, 'Caudal medido', LIMITES.caudal, 0.01);
}

function consumoRiego(g, metodo, sesiones) {
  if (metodo.pide_volumen) {
    return Array(2).fill(sesiones * cantidad(g.volumen, 'Volumen por sesión', LIMITES.volumen, 0.01));
  }
  if (metodo.unidad === 'L/uso') return coeficiente(metodo.litros_min, metodo.litros_max).map((v) => v * sesiones);
  const minutos = cantidad(g.duracion, 'Minutos de riego', 1440);
  const medir = (v) => cantidad(v, 'Caudal medido', LIMITES.caudal, 0.01);
  const contar = (v) => cantidad(v, 'Cantidad de dispositivos', LIMITES.dispositivos, 1, true);
  const factor = sesiones * minutos / (metodo.unidad === 'L/h' ? 60 : 1);

  if (metodo.alcance === 'MIXTO') {
    const grupos = g.grupos;
    if (!Array.isArray(grupos) || grupos.length < 1 || grupos.length > LIMITES.grupos) {
      throw new EntradaInvalida('Indica de 1 a 20 grupos de emisores');
    }
    const cantidades = grupos.map((grupo) => contar(grupo?.cantidad));
    contar(cantidades.reduce((suma, n) => suma + n, 0));
    const total = grupos.reduce((suma, grupo, i) => suma + cantidades[i] * medir(grupo?.caudal), 0);
    return Array(2).fill(total * factor);
  }
  const dispositivos = ['ASPERSOR', 'EMISOR'].includes(metodo.alcance) ? contar(g.cantidad) : 1;
  const min = metodo.medicion ? medir(g.caudalMin) : metodo.litros_min;
  const max = metodo.medicion
    ? (g.caudalMax == null || g.caudalMax === '' ? min : medir(g.caudalMax))
    : metodo.litros_max;
  if (metodo.medicion && max < min) throw new EntradaInvalida('El caudal máximo debe ser mayor o igual al mínimo');
  return coeficiente(min, max).map((v) => v * factor * dispositivos);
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
  const ciclos = cantidad(l.cargas, 'Cargas semanales', 200) / 7;
  const porCarga = lav.medicion
    ? Array(2).fill(volumen(l.volumen))
    : coeficiente(lav.litros_min, lav.litros_max);
  const kilos = lav.unidad === 'L/kg' ? cantidad(l.kg, 'Kg por carga', LIMITES.kg, 0.01) : 1;
  const diarios = {
    ducha: multiplicar(reg, personas * cantidad(d.frecuencia, 'Duchas semanales', 100) * cantidad(d.duracion, 'Minutos de ducha', 600) / 7),
    lavado_ropa: porCarga.map((v) => v * kilos * ciclos),
    lavado_trastes: tra.pide_volumen ? Array(2).fill(lavados * volumen(t.volumen)) : multiplicar(tra, lavados),
    sanitario,
    riego: consumoRiego(g, rie, riegos),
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
    nivel: clasificar(por_persona, cat), umbrales: umbrales(cat),
    referenciasServicio: (cat.referencias || []).filter((r) => r.esquema === 'OMS_2020') };
}

export function ahorroMensual(resultado, actividad, usoActual, usoNuevo) {
  const consumo = resultado.periodos?.mes.porActividad[actividad]?.[resultado.criterio] ?? 0;
  if (!Number.isFinite(usoActual) || usoActual <= 0 || !Number.isFinite(usoNuevo)) return 0;
  const reduccion = Math.max(0, Math.min(1, (usoActual - usoNuevo) / usoActual));
  return consumo * reduccion;
}

export function simularEscenario(resultado, f, escenario, datos) {
  const base = resultado.periodos?.mes.porActividad[escenario.actividad]?.[resultado.criterio];
  if (!Number.isFinite(base) || base <= 0) throw new EntradaInvalida('Falta un consumo base guardado para esta actividad');
  if (escenario.escenario === 'ENJABONAR') {
    if (!datos.comparable) throw new EntradaInvalida('Confirma que ese tiempo está incluido en la duración original');
    const duracion = Number(f.ducha.duracion);
    const minutos = cantidad(datos.minutos, 'Minutos de flujo evitados', duracion);
    const ahorro = ahorroMensual(resultado, 'ducha', duracion, duracion - minutos);
    return { ahorro, incremento: 0 };
  }
  if (!datos.comparable) throw new EntradaInvalida('Confirma que las dos opciones cubren la misma tarea');
  let alternativo;
  switch (escenario.escenario) {
    case 'CARGA_COMPLETA': {
      const ciclos = Number(f.ropa.cargas);
      const ciclosNuevos = cantidad(datos.ciclos, 'Ciclos propuestos por semana', 200);
      const porCiclo = base * 7 / (DIAS_MES * ciclos);
      const litrosNuevos = datos.litros == null || datos.litros === '' ? porCiclo
        : cantidad(datos.litros, 'Litros medidos por ciclo nuevo', LIMITES.volumen, 0.01);
      alternativo = ciclosNuevos * litrosNuevos * DIAS_MES / 7;
      break;
    }
    case 'CUBETA':
      alternativo = cantidad(datos.litros, 'Litros por sesión con cubeta', LIMITES.volumen, 0.01) * Number(f.riego.veces) * DIAS_MES / 7;
      break;
    case 'MICROIRRIGACION': {
      const minimo = cantidad(escenario.ahorro_min, 'Porcentaje mínimo', 100);
      const maximo = cantidad(escenario.ahorro_max, 'Porcentaje máximo', 100, minimo);
      return { minimo: base * minimo / 100, maximo: base * maximo / 100, incremento: 0 };
    }
    default: throw new EntradaInvalida('Escenario desconocido');
  }
  return { ahorro: Math.max(0, Math.min(base, base - alternativo)), incremento: Math.max(0, alternativo - base) };
}
