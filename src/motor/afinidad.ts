import type { Planta } from "./plantas";
import type { Luz } from "./sol";

export type Veredicto = "bien" | "justo" | "no";
export interface Afinidad {
  veredicto: Veredicto;
  /** 0 a 100, para ordenar. */
  puntos: number;
  razon: string;
}

const horas = (h: number) => (h < 0.95 ? `${Math.max(10, Math.round((h * 60) / 10) * 10)} minutos` : `${h.toFixed(1).replace(".0", "")} h`);

/** Compara lo que pide la planta con lo que da la ventana y explica por qué. */
export function afinidad(p: Planta, l: Luz): Afinidad {
  const [min, max] = p.luz;
  const falta = Math.max(0, min - l.nivel);
  const sobra = Math.max(0, l.nivel - max);
  const quema = Math.max(0, l.pico - p.sol);
  const puntos = Math.round(Math.max(0, 100 - falta * 34 - sobra * 14 - quema * 16 - Math.abs(l.nivel - (min + max) / 2) * 2.5));

  if (falta > 1.2) return { veredicto: "no", puntos, razon: "Ahí le falta luz: se debilitaría de a pocos." };
  if (quema > 2) return { veredicto: "no", puntos, razon: `Se quemaría: hay meses con ${horas(l.pico)} de sol directo y aguanta ${p.sol ? horas(p.sol) : "casi nada"}.` };
  if (falta > 0) return { veredicto: "justo", puntos, razon: "Con la luz justa. Acércala un poco a la ventana." };
  if (quema > 0.4) return { veredicto: "justo", puntos, razon: "El sol le da de más algunos meses. Aléjala un poco o pon una cortina delgada." };
  if (sobra > 0.8) return { veredicto: "justo", puntos, razon: "Es más luz de la que necesita. Estará mejor más adentro." };
  return { veredicto: "bien", puntos, razon: p.sol >= 5 && l.horas >= 1 ? "Tendrá el sol que le gusta." : "La luz de ese lugar es la que pide." };
}
