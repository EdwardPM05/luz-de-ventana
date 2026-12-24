import type { Luz } from "./sol";

/** Cómo responde el limonero a la luz del cuarto. */
export interface Vida {
  /** Parte de la copa que tiene hojas, de 0 a 1. */
  hojas: number;
  /** Hojas caídas por falta de luz, de 0 a 1. */
  caida: number;
  /** Cuántos brotes florecen. */
  brotes: number;
  /** Sin una hora de sol al día las flores no cuajan. */
  frutos: boolean;
  /** Velocidad a la que crece. */
  ritmo: number;
}
export const BROTES = 24;
export const rampa = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const vida = (l: Pick<Luz, "nivel" | "horas">): Vida => ({
  hojas: 0.35 + 0.65 * rampa(1, 7, l.nivel),
  caida: 1 - rampa(1.5, 5.5, l.nivel),
  brotes: Math.round(BROTES * rampa(0.1, 3, l.horas)),
  frutos: l.horas >= 1,
  ritmo: 0.5 + 0.5 * rampa(0.5, 4, l.horas),
});
/** Hasta dónde llega un brote que florece pero no cuaja. */
export const EN_FLOR = 0.3;
/** De botón (0) a limón maduro (1): se abre la flor, caen los pétalos, engorda el fruto y madura. */
export const etapa = (t: number) => ({
  flor: rampa(0, 0.16, t) * (1 - rampa(0.32, 0.42, t)),
  fruto: rampa(0.34, 0.82, t),
  madurez: rampa(0.7, 1, t),
});
