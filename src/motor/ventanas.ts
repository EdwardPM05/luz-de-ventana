import type { Lugar } from "./sol";

export interface Ventana {
  nombre: string;
  lugar: Lugar;
}
export const MAX_VENTANAS = 6;
export const LARGO_NOMBRE = 24;
const TAPAS = [5, 25, 50];

/** Un lugar guardado puede ser viejo o estar alterado: se completa con el de ejemplo y se descarta lo imposible. */
export function lugarValido(x: unknown, base: Lugar): Lugar {
  const g = (typeof x === "object" && x ? x : {}) as Partial<Lugar>;
  const num = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
  return {
    latitud: num(g.latitud) && Math.abs(g.latitud) <= 60 ? g.latitud : base.latitud,
    mira: num(g.mira) && Number.isInteger(g.mira / 45) && g.mira >= 0 && g.mira < 360 ? g.mira : base.mira,
    tapa: num(g.tapa) && TAPAS.includes(g.tapa) ? g.tapa : base.tapa,
    distancia: num(g.distancia) && g.distancia >= 0.3 && g.distancia <= 4 ? g.distancia : base.distancia,
  };
}

export function leerVentanas(texto: string | null, base: Lugar): Ventana[] {
  try {
    const x: unknown = JSON.parse(texto ?? "[]");
    if (!Array.isArray(x)) return [];
    return x.flatMap((v) => (typeof v?.nombre === "string" && v.nombre.trim() ? [{ nombre: v.nombre.trim().slice(0, LARGO_NOMBRE), lugar: lugarValido(v.lugar, base) }] : [])).slice(0, MAX_VENTANAS);
  } catch {
    return [];
  }
}

/** Guarda con ese nombre; si ya existía, la actualiza. */
export function guardarVentana(l: Ventana[], nombre: string, lugar: Lugar): Ventana[] {
  const n = nombre.trim().slice(0, LARGO_NOMBRE);
  if (!n) return l;
  const nueva = { nombre: n, lugar: { ...lugar } };
  const ya = l.findIndex((v) => v.nombre.toLowerCase() === n.toLowerCase());
  return ya >= 0 ? l.map((v, i) => (i === ya ? nueva : v)) : l.length < MAX_VENTANAS ? [...l, nueva] : l;
}
