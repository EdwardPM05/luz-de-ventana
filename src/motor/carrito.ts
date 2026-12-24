import { maceta, planta, type MacetaId } from "./plantas";

export interface Linea {
  planta: string;
  maceta: MacetaId;
  cant: number;
}
export const MAXIMO = 10;
export const ENVIO = 12;
export const ENVIO_GRATIS = 150;

const misma = (a: Linea, b: Linea) => a.planta === b.planta && a.maceta === b.maceta;

export function agregar(c: Linea[], l: Linea): Linea[] {
  const ya = c.find((x) => misma(x, l));
  return ya ? cambiar(c, l, ya.cant + l.cant) : [...c, { ...l, cant: Math.min(MAXIMO, l.cant) }];
}
export const cambiar = (c: Linea[], l: Linea, cant: number): Linea[] => (cant <= 0 ? c.filter((x) => !misma(x, l)) : c.map((x) => (misma(x, l) ? { ...x, cant: Math.min(MAXIMO, cant) } : x)));

export const precioLinea = (l: Linea) => (planta(l.planta)!.precio + maceta(l.maceta)!.precio) * l.cant;

export function totales(c: Linea[]) {
  const subtotal = c.reduce((s, l) => s + precioLinea(l), 0);
  const envio = !c.length || subtotal >= ENVIO_GRATIS ? 0 : ENVIO;
  return { subtotal, envio, total: subtotal + envio, faltaParaGratis: Math.max(0, ENVIO_GRATIS - subtotal) };
}

/** Lo guardado en el navegador puede ser viejo o estar alterado: solo pasa lo que todavía existe en el catálogo. */
export function leerCarrito(texto: string | null): Linea[] {
  try {
    const x: unknown = JSON.parse(texto ?? "[]");
    if (!Array.isArray(x)) return [];
    return x.reduce<Linea[]>((c, l) => (l && planta(l.planta) && maceta(l.maceta) && Number.isInteger(l.cant) && l.cant > 0 ? agregar(c, { planta: l.planta, maceta: l.maceta, cant: l.cant }) : c), []);
  } catch {
    return [];
  }
}

export function resumen(c: Linea[]): string {
  const t = totales(c);
  return [
    "Pedido de Luz de ventana",
    ...c.map((l) => `${l.cant} x ${planta(l.planta)!.nombre} (${maceta(l.maceta)!.nombre.toLowerCase()}): S/ ${precioLinea(l).toFixed(2)}`),
    `Envío: ${t.envio ? `S/ ${t.envio.toFixed(2)}` : "gratis"}`,
    `Total: S/ ${t.total.toFixed(2)}`,
  ].join("\n");
}
