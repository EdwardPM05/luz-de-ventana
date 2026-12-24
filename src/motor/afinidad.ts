import type { Planta } from "./plantas";
import type { Luz } from "./sol";

export type Veredicto = "bien" | "justo" | "no";
export interface Afinidad {
  veredicto: Veredicto;
  /** 0 a 100, para ordenar. */
  puntos: number;
  razon: string;
}

/** Los cinco tipos de luz, con un ejemplo típico de cada uno para quien no quiera medir su ventana. */
export const LUCES = [
  { nombre: "Poca luz", hasta: 2.5, luz: { nivel: 2, horas: 0, pico: 0, meses: [] } },
  { nombre: "Luz suave", hasta: 4.5, luz: { nivel: 3.5, horas: 0, pico: 0, meses: [] } },
  { nombre: "Luz media", hasta: 6.5, luz: { nivel: 5.5, horas: 0.5, pico: 0.5, meses: [] } },
  { nombre: "Mucha luz", hasta: 8, luz: { nivel: 7.2, horas: 1.5, pico: 1.5, meses: [] } },
  { nombre: "Luz intensa", hasta: Infinity, luz: { nivel: 9, horas: 4, pico: 4, meses: [] } },
] satisfies { nombre: string; hasta: number; luz: Luz }[];
export const nombreDeLuz = (nivel: number) => LUCES.find((x) => nivel < x.hasta)!.nombre;

export const ROTULO: Record<Veredicto, string> = { bien: "Va bien", justo: "Con cuidado", no: "No va" };

const horas = (h: number) => (h < 0.95 ? `${Math.max(10, Math.round((h * 60) / 10) * 10)} minutos` : `${h.toFixed(1).replace(".0", "")} h`);

/** Compara lo que pide la planta con lo que da la ventana y explica por qué. */
export function afinidad(p: Planta, l: Luz): Afinidad {
  const [min, max] = p.luz;
  const falta = Math.max(0, min - l.nivel);
  const sobra = Math.max(0, l.nivel - max);
  const quema = Math.max(0, l.pico - p.sol);
  const puntos = Math.round(Math.max(0, 100 - falta * 34 - sobra * 14 - quema * 16 - Math.abs(l.nivel - (min + max) / 2) * 2.5));

  if (falta > 1.2) return { veredicto: "no", puntos, razon: "Le falta luz." };
  if (quema > 2) return { veredicto: "no", puntos, razon: `Se quemaría: hasta ${horas(l.pico)} de sol, aguanta ${p.sol ? horas(p.sol) : "casi nada"}.` };
  // Las de pleno sol se estiran con claridad sola, por mucha que sea.
  if (p.sol >= 6 && l.horas < 1) return { veredicto: "justo", puntos: Math.max(0, puntos - 30), razon: "Pide sol directo." };
  if (falta > 0) return { veredicto: "justo", puntos, razon: "Luz justa: mejor más cerca de la ventana." };
  if (quema > 0.4) return { veredicto: "justo", puntos, razon: `Hasta ${horas(l.pico)} de sol, aguanta ${p.sol ? horas(p.sol) : "casi nada"}.` };
  if (sobra > 0.8) return { veredicto: "justo", puntos, razon: "Más luz de la que pide." };
  return { veredicto: "bien", puntos, razon: p.sol >= 5 ? "Tiene el sol que pide." : "Tiene la luz que pide." };
}
