const G = Math.PI / 180;

export interface Posicion {
  /** Grados sobre el horizonte; negativo es de noche. */
  altura: number;
  /** Grados desde el norte, en sentido horario. */
  azimut: number;
}

/** Posición del sol a una hora solar (12 = mediodía, cuando está más alto) de un día del año. */
export function sol(latitud: number, dia: number, hora: number): Posicion {
  const f = latitud * G;
  const d = -23.44 * G * Math.cos(((2 * Math.PI) / 365) * (dia + 10));
  const h = 15 * (hora - 12) * G;
  const altura = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h));
  const azimut = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(f) - Math.tan(d) * Math.cos(f)) / G + 180;
  return { altura: altura / G, azimut: ((azimut % 360) + 360) % 360 };
}

/** Medidas del cuarto en metros. */
export const VENTANA = { abajo: 0.9, arriba: 2.2, ancho: 1.6 };
const ALTO_PLANTA = 0.8;

export interface Lugar {
  latitud: number;
  /** Hacia dónde mira la ventana, en grados desde el norte. */
  mira: number;
  /** Altura aparente de lo que hay al frente, en grados. */
  tapa: number;
  /** Metros entre la planta y la ventana. */
  distancia: number;
}

const giro = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;

/** Ángulo con que entra el sol visto de costado, o null si está detrás de la casa, tapado o de noche. */
export function perfil(p: Posicion, l: Pick<Lugar, "mira" | "tapa">): number | null {
  const g = giro(p.azimut, l.mira) * G;
  if (p.altura <= Math.max(0, l.tapa) || Math.cos(g) <= 0.02) return null;
  return Math.atan(Math.tan(p.altura * G) / Math.cos(g)) / G;
}

/** Hacia dónde está el sol en el cuarto: x entra desde la ventana, y sube, z viene hacia quien mira. */
export function haciaElSol(p: Posicion, mira: number): [number, number, number] {
  const g = giro(p.azimut, mira) * G;
  const c = Math.cos(p.altura * G);
  return [-c * Math.cos(g), Math.sin(p.altura * G), -c * Math.sin(g)];
}

/** ¿Un rayo que sale de la planta en esa dirección pasa por la ventana? */
function pasa(altura: number, desvio: number, distancia: number): boolean {
  const c = Math.cos(desvio);
  if (c <= 0.001) return false;
  const y = ALTO_PLANTA + (distancia * Math.tan(altura)) / c;
  return y >= VENTANA.abajo && y <= VENTANA.arriba && Math.abs(distancia * Math.tan(desvio)) <= VENTANA.ancho / 2;
}

export function leDaElSol(p: Posicion, l: Lugar): boolean {
  return p.altura > Math.max(0, l.tapa) && pasa(p.altura * G, giro(p.azimut, l.mira) * G, l.distancia);
}

/** Día 15 de cada mes, contado desde el 1 de enero. */
export const MITAD_DE_MES = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];

/** Horas al día en que el sol toca la planta, con cielo despejado, en cada mes. */
export function horasPorMes(l: Lugar): number[] {
  const paso = 0.1;
  return MITAD_DE_MES.map((d) => {
    let n = 0;
    for (let h = 5; h < 19; h += paso) if (leDaElSol(sol(l.latitud, d, h + paso / 2), l)) n++;
    return n * paso;
  });
}

/** Parte del cielo que la planta alcanza a ver, de 0 a 1. Es la luz que tiene incluso en un día nublado. */
export function cielo(l: Lugar): number {
  const N = 90;
  let s = 0;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * (Math.PI / 2);
    if (a / G <= l.tapa) continue;
    for (let j = 0; j < N; j++) {
      const d = ((j + 0.5) / N - 0.5) * Math.PI;
      if (pasa(a, d, l.distancia)) s += Math.cos(a);
    }
  }
  return (s * (Math.PI / 2 / N) * (Math.PI / N)) / (2 * Math.PI);
}

export interface Luz {
  /** Escala propia de 0 a 10; el ojo y las plantas responden de forma logarítmica, por eso no es lineal. */
  nivel: number;
  /** Promedio anual y mes con más sol directo, en horas al día. */
  horas: number;
  pico: number;
  meses: number[];
}

export function medir(l: Lugar): Luz {
  const meses = horasPorMes(l);
  const horas = meses.reduce((a, b) => a + b, 0) / 12;
  const base = 10 * (1 + Math.log10(Math.max(cielo(l), 0.001)) / 3);
  return { nivel: Math.max(0, Math.min(10, base + horas * 0.35)), horas, pico: Math.max(...meses), meses };
}
