import { describe, expect, it } from "vitest";
import { afinidad, LUCES, nombreDeLuz } from "../src/motor/afinidad";
import { agregar, cambiar, leerCarrito, resumen, totales, type Linea } from "../src/motor/carrito";
import { dibujar } from "../src/motor/dibujo";
import { planta, PLANTAS } from "../src/motor/plantas";
import { cadaCuanto, calendario, fechasDeRiego } from "../src/motor/riego";
import { guardarVentana, leerVentanas, lugarValido, MAX_VENTANAS } from "../src/motor/ventanas";
import { BROTES, EN_FLOR, etapa, vida } from "../src/motor/crecimiento";
import { cielo, haciaElSol, horasPorMes, leDaElSol, medir, perfil, sol, type Lugar } from "../src/motor/sol";

const LIMA = -12.05;
const JUNIO = 172;
const DICIEMBRE = 355;
const lugar = (x: Partial<Lugar> = {}): Lugar => ({ latitud: LIMA, mira: 0, tapa: 5, distancia: 0.6, ...x });

describe("sol", () => {
  it("al mediodía de junio, en Lima, está al norte a 54.5 grados", () => {
    const p = sol(LIMA, JUNIO, 12);
    expect(p.altura).toBeCloseTo(90 - (23.44 - 12.05) - 2 * 12.05, 0);
    expect(Math.min(p.azimut, 360 - p.azimut)).toBeLessThan(1);
  });
  it("al mediodía de diciembre pasa al sur", () => {
    const p = sol(LIMA, DICIEMBRE, 12);
    expect(p.altura).toBeCloseTo(78.6, 0);
    expect(p.azimut).toBeCloseTo(180, 0);
  });
  it("sale por el este y se pone por el oeste en cualquier hemisferio", () => {
    for (const lat of [-34, LIMA, 19, 40]) {
      expect(sol(lat, 80, 8).azimut).toBeLessThan(180);
      expect(sol(lat, 80, 16).azimut).toBeGreaterThan(180);
    }
  });
  it("en el equinoccio el día dura doce horas", () => {
    expect(sol(LIMA, 81, 6).altura).toBeCloseTo(0, 0);
    expect(sol(LIMA, 81, 18).altura).toBeCloseTo(0, 0);
  });
});

describe("ventana", () => {
  it("una ventana al norte recibe sol en invierno, y una al sur en verano", () => {
    const norte = horasPorMes(lugar({ mira: 0 }));
    const sur = horasPorMes(lugar({ mira: 180, distancia: 0.3 })); // en verano el sol va casi vertical: solo alcanza el alféizar
    expect(norte[5]).toBeGreaterThan(norte[11]!);
    expect(sur[11]).toBeGreaterThan(sur[5]!);
  });
  it("una ventana al este solo tiene sol por la mañana", () => {
    const l = lugar({ mira: 90 });
    expect(leDaElSol(sol(LIMA, 81, 8), l) || leDaElSol(sol(LIMA, 81, 9), l) || leDaElSol(sol(LIMA, 81, 10), l)).toBe(true);
    for (let h = 12.5; h < 18; h += 0.5) expect(leDaElSol(sol(LIMA, 81, h), l)).toBe(false);
  });
  it("ve menos cielo cuanto más lejos está y cuanto más tapa el edificio de al frente", () => {
    const d = [0.4, 1, 2, 4].map((distancia) => cielo(lugar({ distancia })));
    expect([...d].sort((a, b) => b - a)).toEqual(d);
    expect(cielo(lugar({ tapa: 45 }))).toBeLessThan(cielo(lugar({ tapa: 5 })));
    expect(d.every((x) => x > 0 && x < 0.5)).toBe(true);
  });
  it("no hay rayo si el sol está detrás de la casa o tapado", () => {
    expect(perfil({ altura: 40, azimut: 180 }, { mira: 0, tapa: 0 })).toBeNull();
    expect(perfil({ altura: 20, azimut: 0 }, { mira: 0, tapa: 30 })).toBeNull();
    expect(perfil({ altura: 40, azimut: 0 }, { mira: 0, tapa: 30 })).toBeCloseTo(40);
  });
});

describe("recomendación", () => {
  it("no manda una echeveria al fondo del cuarto ni una calatea al sol", () => {
    expect(afinidad(planta("echeveria")!, medir(lugar({ distancia: 3.5, tapa: 45 }))).veredicto).toBe("no");
    expect(afinidad(planta("calatea")!, { nivel: 9, horas: 4, pico: 6, meses: [] }).razon).toMatch(/Se quemaría/);
    // Mucha claridad sin sol directo no le basta a una suculenta, pero sí a una monstera.
    const claridad = { nivel: 7.3, horas: 0.2, pico: 0.3, meses: [] };
    expect(afinidad(planta("echeveria")!, claridad)).toMatchObject({ veredicto: "justo", razon: "Pide sol directo." });
    expect(afinidad(planta("monstera")!, claridad).veredicto).toBe("bien");
  });
  it("cada tipo de luz lleva su nombre y tiene plantas que van bien", () => {
    for (const { nombre, luz } of LUCES) {
      expect(nombreDeLuz(luz.nivel)).toBe(nombre);
      expect(PLANTAS.filter((p) => afinidad(p, luz).veredicto === "bien").length, nombre).toBeGreaterThanOrEqual(3);
    }
    expect([nombreDeLuz(0), nombreDeLuz(10)]).toEqual(["Poca luz", "Luz intensa"]);
  });
  it("siempre hay algo que ofrecer en un sitio normal", () => {
    for (const mira of [0, 90, 180, 270]) for (const tapa of [5, 25, 50]) for (const distancia of [0.5, 1.5, 3]) {
      const l = medir(lugar({ mira, tapa, distancia }));
      expect(PLANTAS.some((p) => afinidad(p, l).veredicto !== "no"), JSON.stringify({ mira, tapa, distancia, n: l.nivel })).toBe(true);
    }
  });
});

describe("carrito", () => {
  const l: Linea = { planta: "potus", maceta: "barro", cant: 1 };
  it("junta lo mismo y separa por maceta", () => {
    const c = agregar(agregar(agregar([], l), l), { ...l, maceta: "azul" });
    expect(c.map((x) => x.cant)).toEqual([2, 1]);
  });
  it("cobra envío hasta los S/ 150", () => {
    expect(totales([l])).toEqual({ subtotal: 42, envio: 12, total: 54, faltaParaGratis: 108 });
    expect(totales([{ ...l, cant: 4 }])).toMatchObject({ envio: 0, total: 168 });
    expect(totales([]).total).toBe(0);
  });
  it("quitar y topar cantidades", () => {
    expect(cambiar([l], l, 0)).toEqual([]);
    expect(cambiar([l], l, 99)[0]!.cant).toBe(10);
  });
  it("ignora un carrito guardado que ya no vale", () => {
    expect(leerCarrito("no es json")).toEqual([]);
    expect(leerCarrito(JSON.stringify([l, { ...l, planta: "borrada" }, { ...l, cant: -3 }, null]))).toEqual([l]);
  });
  it("arma el resumen", () => expect(resumen([l])).toContain("1 x Potus (barro): S/ 42.00\nEnvío: S/ 12.00\nTotal: S/ 54.00"));
});

it("cada planta tiene su dibujo, y siempre el mismo", () => {
  const d = PLANTAS.map((p) => dibujar(p));
  expect(new Set(d).size).toBe(PLANTAS.length);
  expect(d).toEqual(PLANTAS.map((p) => dibujar(p)));
  expect(d.join("")).not.toMatch(/NaN|undefined/);
});

describe("riego", () => {
  const p = planta("potus")!; // 7 días en verano, 12 en invierno
  it("riega más seguido en verano, y el verano depende del hemisferio", () => {
    expect([cadaCuanto(p, 0, -33), cadaCuanto(p, 6, -33)]).toEqual([7, 12]);
    expect([cadaCuanto(p, 0, 40), cadaCuanto(p, 6, 40)]).toEqual([12, 7]);
    expect(new Set(Array.from({ length: 12 }, (_, m) => cadaCuanto(p, m, 0))).size).toBe(1);
  });
  it("las fechas empiezan mañana y respetan el intervalo de cada mes", () => {
    const f = fechasDeRiego(p, new Date(2026, 0, 31), -33);
    expect(f[0]!.toISOString().slice(0, 10)).toBe("2026-02-01");
    for (let i = 1; i < f.length; i++) expect((f[i]!.getTime() - f[i - 1]!.getTime()) / 86400e3).toBe(cadaCuanto(p, f[i - 1]!.getUTCMonth(), -33));
  });
  it("el calendario cumple el formato: líneas de hasta 75 bytes y comas escapadas", () => {
    const t = calendario(PLANTAS, new Date(2026, 5, 1), -12);
    expect(t.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(t.match(/BEGIN:VEVENT/g)!.length).toBe(t.match(/END:VEVENT/g)!.length);
    expect(t.replace(/\r\n /g, "")).not.toMatch(/DESCRIPTION:.*[^\\],/);
  });
});

describe("ventanas guardadas", () => {
  const base = { latitud: -12.05, mira: 90, tapa: 5, distancia: 1 };
  it("descarta lo imposible y lo alterado", () => {
    expect(lugarValido({ latitud: 900, mira: 17, tapa: "5", distancia: null }, base)).toEqual(base);
    expect(leerVentanas("{no es json", base)).toEqual([]);
    expect(leerVentanas(JSON.stringify([null, 3, { nombre: 5 }, { nombre: "Sala", lugar: { mira: 180 } }]), base)).toEqual([{ nombre: "Sala", lugar: { ...base, mira: 180 } }]);
  });
  it("actualiza la que ya existe y no pasa del máximo", () => {
    let l = guardarVentana([], "Sala", base);
    l = guardarVentana(l, "sala ", { ...base, mira: 180 });
    expect(l).toEqual([{ nombre: "sala", lugar: { ...base, mira: 180 } }]);
    for (let i = 0; i < 9; i++) l = guardarVentana(l, `V${i}`, base);
    expect(l).toHaveLength(MAX_VENTANAS);
  });
});

describe("cuarto en 3D", () => {
  it("el sol de la escena entra con el mismo ángulo que calcula el motor", () => {
    for (const mira of [0, 90, 225]) for (let h = 6; h < 18; h += 0.5) {
      const p = sol(LIMA, DICIEMBRE, h);
      const a = perfil(p, { mira, tapa: 0 });
      const [x, y, z] = haciaElSol(p, mira);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6);
      if (a !== null) expect((Math.atan(y / -x) * 180) / Math.PI).toBeCloseTo(a, 6);
    }
  });
  it("con más luz hay más hojas y más brotes; sin sol no hay flores ni frutos", () => {
    const poca = vida({ nivel: 2, horas: 0 });
    const media = vida({ nivel: 6, horas: 0.8 });
    const mucha = vida({ nivel: 8.3, horas: 3.1 });
    expect(poca).toMatchObject({ brotes: 0, frutos: false });
    expect(media.frutos).toBe(false);
    expect(media.brotes).toBeGreaterThan(0);
    expect(mucha).toMatchObject({ brotes: BROTES, frutos: true });
    expect(poca.hojas).toBeLessThan(media.hojas);
    expect(poca.caida).toBeGreaterThan(mucha.caida);
  });
  it("un brote pasa de flor a limón verde y luego madura", () => {
    expect(etapa(EN_FLOR)).toMatchObject({ flor: 1, fruto: 0 });
    expect(etapa(0.6).flor).toBe(0);
    expect(etapa(0.6).fruto).toBeGreaterThan(0.3);
    expect(etapa(0.6).madurez).toBe(0);
    expect(etapa(1)).toEqual({ flor: 0, fruto: 1, madurez: 1 });
  });
});
