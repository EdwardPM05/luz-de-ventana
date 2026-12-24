import type { Planta } from "./plantas";

const DIA = 86400e3;
/** Qué tan verano es: 1 en pleno verano, −1 en pleno invierno. Cerca del ecuador casi no cambia. */
export function verano(mes: number, latitud: number): number {
  const sur = Math.cos(((mes - 0.5) / 12) * 2 * Math.PI);
  return sur * (latitud <= 0 ? 1 : -1) * Math.min(1, Math.abs(latitud) / 12);
}

/** Cada cuántos días se riega en un mes (0 es enero), entre lo que pide en verano y en invierno. */
export function cadaCuanto(p: Pick<Planta, "riego">, mes: number, latitud: number): number {
  const [v, i] = p.riego;
  return Math.max(1, Math.round(v + ((i - v) * (1 - verano(mes, latitud))) / 2));
}

/** Fechas de riego desde mañana, a mediodía UTC para que ningún cambio de hora corra el día. */
export function fechasDeRiego(p: Pick<Planta, "riego">, desde: Date, latitud: number, dias = 180): Date[] {
  const inicio = Date.UTC(desde.getFullYear(), desde.getMonth(), desde.getDate(), 12) + DIA;
  const l: Date[] = [];
  for (let t = inicio; t < inicio + dias * DIA; t += cadaCuanto(p, new Date(t).getUTCMonth(), latitud) * DIA) l.push(new Date(t));
  return l;
}

const limpio = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** Las líneas de un calendario no pueden pasar de 75 bytes: las largas siguen en la siguiente con un espacio. */
function doblar(linea: string): string {
  const partes: string[] = [];
  let actual = "";
  for (const c of linea) {
    if (new TextEncoder().encode(actual + c).length > (partes.length ? 72 : 74)) {
      partes.push(actual);
      actual = "";
    }
    actual += c;
  }
  return [...partes, actual].join("\r\n ");
}

/** Archivo .ics con los riegos; lo abren Google Calendar, Outlook y el calendario del celular. */
export function calendario(plantas: Planta[], desde: Date, latitud: number): string {
  const dia = (d: Date) => d.toISOString().slice(0, 10).replaceAll("-", "");
  const sello = `${desde.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
  const eventos = plantas.flatMap((p) =>
    fechasDeRiego(p, desde, latitud).flatMap((f) => [
      "BEGIN:VEVENT",
      `UID:${p.id}-${dia(f)}@luz-de-ventana`,
      `DTSTAMP:${sello}`,
      `DTSTART;VALUE=DATE:${dia(f)}`,
      `SUMMARY:Regar: ${limpio(p.nombre)}`,
      `DESCRIPTION:${limpio(`Toca la tierra antes: si sigue húmeda, espera un par de días. ${p.ojo}`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ]),
  );
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Luz de ventana//ES", "CALSCALE:GREGORIAN", ...eventos, "END:VCALENDAR", ""].map(doblar).join("\r\n");
}
