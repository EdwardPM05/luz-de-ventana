import { maceta, type MacetaId, type Planta } from "./plantas";

/** Azar con semilla: cada planta sale siempre igual, pero ninguna hoja es idéntica a otra. */
function semilla(s: string) {
  let h = 7;
  for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0);
  h = (Math.abs(h) % 2147483646) + 1;
  return () => (h = (h * 48271) % 2147483647) / 2147483647;
}
const n = (x: number) => Math.round(x * 10) / 10;

/** Hojas dibujadas hacia arriba, con la base en 0,0 y `a` de largo. */
const HOJA = {
  punta: (a: number, w: number) => `M0 0C${n(-w)} ${n(-a * 0.35)} ${n(-w * 0.8)} ${n(-a * 0.75)} 0 ${n(-a)}C${n(w * 0.8)} ${n(-a * 0.75)} ${n(w)} ${n(-a * 0.35)} 0 0Z`,
  corazon: (a: number, w: number) => `M0 0C${n(-w * 0.5)} ${n(a * 0.2)} ${n(-w * 1.25)} ${n(-a * 0.05)} ${n(-w)} ${n(-a * 0.38)}C${n(-w * 0.8)} ${n(-a * 0.7)} ${n(-w * 0.25)} ${n(-a * 0.85)} 0 ${n(-a)}C${n(w * 0.25)} ${n(-a * 0.85)} ${n(w * 0.8)} ${n(-a * 0.7)} ${n(w)} ${n(-a * 0.38)}C${n(w * 1.25)} ${n(-a * 0.05)} ${n(w * 0.5)} ${n(a * 0.2)} 0 0Z`,
  redonda: (a: number, w: number) => `M0 0C${n(-w * 1.3)} ${n(-a * 0.05)} ${n(-w * 1.2)} ${n(-a)} 0 ${n(-a)}C${n(w * 1.2)} ${n(-a)} ${n(w * 1.3)} ${n(-a * 0.05)} 0 0Z`,
};

/** Medio ancho y altura del borde de una hoja en el punto t, para que las rayas terminen justo en él. */
const bez = (t: number, b: number, c: number, d: number) => 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
const BORDE = {
  punta: (a: number, w: number, t: number) => [bez(t, w, w * 0.8, 0), bez(t, a * 0.35, a * 0.75, a)] as const,
  redonda: (a: number, w: number, t: number) => [bez(t, w * 1.3, w * 1.2, 0), bez(t, a * 0.05, a, a)] as const,
};

/** Hoja acorazonada con los cortes de una costilla de Adán, recortados en el propio contorno. */
function costilla(a: number, w: number): string {
  const ancho = (f: number) => w * 1.12 * Math.sqrt(Math.sin(Math.PI * Math.min(1, (f + 0.16) / 1.16)));
  const cortes = [0.24, 0.42, 0.59, 0.74];
  const lado = (s: number) => {
    const p: [number, number][] = [[s * w * 0.55, a * 0.13], [s * w * 0.9, a * 0.03]];
    for (let f = 0.08; f < 0.99; f += 0.04) {
      const c = cortes.find((x) => Math.abs(f - x) < 0.02);
      // El corte entra en diagonal hacia el nervio.
      if (c) p.push([s * ancho(c - 0.015), -a * (c - 0.015)], [s * w * 0.3, -a * (c - 0.1)], [s * w * 0.27, -a * (c - 0.075)], [s * ancho(c + 0.035), -a * (c + 0.035)]);
      else p.push([s * ancho(f), -a * f]);
    }
    return p;
  };
  return `M0 0L${[...lado(-1), [0, -a] as [number, number], ...lado(1).reverse()].map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`;
}

export function dibujar(p: Planta, tiesto: MacetaId = "barro"): string {
  const r = semilla(p.id);
  const [oscuro, claro] = p.verdes;
  const color = () => (r() > 0.45 ? oscuro : claro);
  const piezas: string[] = [];
  const poner = (x: number, y: number, giro: number, s: string) => piezas.push(`<g transform="translate(${n(x)} ${n(y)}) rotate(${n(giro)})">${s}</g>`);
  const hoja = (d: string, c: string, extra = "") => `<path d="${d}" fill="${c}"/>${extra}`;
  const nervio = (a: number, c: string, g = 1.4) => `<path d="M0 0V${n(-a * 0.9)}" stroke="${c}" stroke-width="${g}" fill="none" opacity=".55"/>`;
  const tallo = (x0: number, y0: number, x1: number, y1: number, g = 3) => piezas.push(`<path d="M${n(x0)} ${n(y0)}Q${n(x0 + (x1 - x0) * 0.15)} ${n(y0 + (y1 - y0) * 0.7)} ${n(x1)} ${n(y1)}" stroke="${oscuro}" stroke-width="${g}" fill="none"/>`);
  const alto = { chica: 0.74, mediana: 0.92, grande: 1.12 }[p.talla];
  const N = p.hojas;
  /** De -1 a 1, primero las de afuera para que las del centro queden delante. */
  const abanico = (i: number) => (i % 2 ? 1 : -1) * (1 - Math.floor(i / 2) / Math.max(1, N / 2 - 0.5));

  if (p.forma === "espada")
    for (let i = 0; i < N; i++) {
      const k = abanico(i);
      const gorda = p.id === "aloe";
      const a = (gorda ? 105 : 175) * (1 - Math.abs(k) * 0.3) * (0.85 + r() * 0.25);
      const w = gorda ? 13 : 12;
      const c = color();
      const rayas = gorda
        ? ""
        : Array.from({ length: 8 }, (_, j) => {
            const [m, y] = BORDE.punta(a, w, 0.2 + j * 0.085);
            return `<path d="M${n(-m)} ${n(-y)}Q0 ${n(-y - 5 - r() * 5)} ${n(m)} ${n(-y)}" stroke="${c === oscuro ? claro : oscuro}" stroke-width="2.2" fill="none" opacity=".7"/>`;
          }).join("");
      poner(150 + k * 20, 232, k * (gorda ? 62 : 24) + (r() - 0.5) * 8, hoja(HOJA.punta(a, w), c, rayas));
    }
  if (p.forma === "lanza" || p.forma === "ovalada" || p.forma === "rayada" || p.forma === "costilla") {
    const W = { lanza: 15, ovalada: 25, rayada: 30, costilla: 42 }[p.forma];
    const L = { lanza: 72, ovalada: 66, rayada: 66, costilla: 84 }[p.forma];
    for (let i = 0; i < N; i++) {
      const k = abanico(i);
      const arbol = p.forma === "ovalada";
      const x = arbol ? 150 + (i % 2 ? 7 : -7) : 150 + k * 74 + (r() - 0.5) * 16;
      const y = arbol ? 222 - (i / N) * 165 * alto : 172 - (1 - Math.abs(k)) * 84 * alto + (r() - 0.5) * 22;
      const giro = arbol ? (i % 2 ? 1 : -1) * (74 - (i / N) * 52) + (r() - 0.5) * 14 : k * 68 + (r() - 0.5) * 18;
      if (!arbol) tallo(150 + k * 9, 236, x, y);
      const a = L * alto * (0.85 + r() * 0.3);
      const w = W * alto;
      const c = color();
      const otro = c === oscuro ? claro : oscuro;
      if (p.forma === "costilla") {
        poner(x, y, giro, `<path d="${costilla(a, w)}" fill="${c}" stroke="${c}" stroke-width="2.5"/>${nervio(a, otro, 2)}`);
      } else if (p.forma === "rayada") {
        const tipo = p.id === "calatea" ? "redonda" : "punta";
        const rayas = [0.3, 0.42, 0.54, 0.66, 0.78]
          .map((t) => {
            const [m, y] = BORDE[tipo](a, w, t);
            return `<path d="M${n(-m * 0.86)} ${n(-y)}Q0 ${n(-y + 14)} ${n(m * 0.86)} ${n(-y)}" stroke="#dbe9dc" stroke-width="${tipo === "redonda" ? 3.5 : 5}" fill="none" opacity=".75"/>`;
          })
          .join("");
        poner(x, y, giro, hoja(HOJA[tipo](a, w), c, rayas + nervio(a, oscuro)));
      } else poner(x, y, giro, hoja((arbol ? HOJA.redonda : HOJA.punta)(a, arbol ? w * 0.8 : w), c, nervio(a, otro)));
    }
    if (p.forma === "ovalada") piezas.unshift(`<path d="M150 238V${n(222 - 150 * alto)}" stroke="#6b4a35" stroke-width="7" stroke-linecap="round"/>`);
    if (p.forma === "lanza")
      for (const [x, y, g] of [[122, 66, -12], [172, 48, 9]] as const) {
        tallo(150, 236, x, y + 40, 2.5);
        poner(x, y + 42, g, `<path d="${HOJA.punta(52, 17)}" fill="#fbfaf3"/><path d="M0 -8V-32" stroke="#e8c95a" stroke-width="6" stroke-linecap="round"/>`);
      }
  }
  if (p.forma === "pluma")
    for (let i = 0; i < N; i++) {
      const k = abanico(i);
      const fina = p.id !== "zamioculca";
      const largo = (fina ? 150 : 145) * alto * (0.85 + r() * 0.25);
      const c = color();
      const cae = fina ? 62 : 22;
      const pares = fina ? 15 : 8;
      let s = "";
      // La rama se curva: cada foliolo toma el ángulo de su punto.
      const pt = (f: number) => [Math.sin((f * cae * Math.PI) / 180) * largo * f * 0.55 * Math.sign(k || 1), -largo * f * (1 - f * (fina ? 0.3 : 0.08))] as const;
      for (let j = 2; j <= pares; j++) {
        const f = j / pares;
        const [x, y] = pt(f);
        const t = (fina ? 27 : 28) * Math.sin(Math.PI * Math.min(0.94, f * 0.85 + 0.08)) + 5;
        for (const l of [-1, 1]) s += `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(l * (fina ? 66 : 50) + f * cae * 0.9 * Math.sign(k || 1))})" d="${HOJA.punta(t, fina ? 3.6 : 9)}" fill="${c}"/>`;
      }
      const [xm, ym] = pt(0.5);
      const [xf, yf] = pt(1);
      poner(150 + k * 12, 236, k * (fina ? 58 : 38), `<path d="M0 0Q${n(xm * 0.7)} ${n(ym * 1.05)} ${n(xf)} ${n(yf)}" stroke="${oscuro}" stroke-width="${fina ? 2 : 4}" fill="none"/>${s}`);
    }
  if (p.forma === "cinta")
    for (let i = 0; i < N; i++) {
      const k = abanico(i);
      const a = 70 + (1 - Math.abs(k)) * 55 + r() * 26;
      const x = k * (78 + r() * 26);
      const c = color();
      const d = `M150 238Q${n(150 + x * 0.35)} ${n(238 - a * 1.7)} ${n(150 + x)} ${n(238 - a * 0.42 + Math.abs(k) * 24)}`;
      piezas.push(`<path d="${d}" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#eef3d8" stroke-width="2.6" fill="none"/>`);
    }
  if (p.forma === "moneda")
    for (let i = 0; i < N; i++) {
      const k = abanico(i);
      const x = 150 + k * 66 + (r() - 0.5) * 22;
      const y = 196 - (1 - k * k) * 88 * alto * (0.45 + r() * 0.75);
      tallo(150 + k * 7, 236, x, y, 2.4);
      const t = p.id === "pilea" ? 17 : 14;
      const c = color();
      piezas.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(t * (0.85 + r() * 0.3))}" ry="${n(t * (0.75 + r() * 0.2))}" transform="rotate(${n(k * 40)} ${n(x)} ${n(y)})" fill="${c}"/><circle cx="${n(x)}" cy="${n(y)}" r="2.2" fill="#eaf2dc" opacity=".8"/>`);
    }
  if (p.forma === "roseta")
    for (let i = 0; i < N; i++) {
      const f = i / N;
      poner(150, 192 - f * 8, i * 137.5, `<path d="${HOJA.redonda(56 * (1 - f * 0.7), 16 * (1 - f * 0.55))}" fill="${i % 2 ? oscuro : claro}"/><circle cy="${n(-56 * (1 - f * 0.7) + 3)}" r="2.2" fill="#e58f9c"/>`);
    }
  let frente = "";
  if (p.forma === "colgante") {
    const ramas = 6;
    const caen: string[] = [];
    for (let i = 0; i < ramas; i++) {
      const k = (i / (ramas - 1)) * 2 - 1;
      const x1 = 150 + k * 88;
      const y1 = 206 + Math.abs(k) * 58 + r() * 18;
      const xq = 150 + k * 84;
      const yq = 138 - r() * 26;
      caen.push(`<path d="M150 236Q${n(xq)} ${n(yq)} ${n(x1)} ${n(y1)}" stroke="${oscuro}" stroke-width="2.6" fill="none"/>`);
      const m = Math.ceil(N / ramas) + 1;
      for (let j = 1; j <= m; j++) {
        const t = j / m;
        const x = (1 - t) ** 2 * 150 + 2 * t * (1 - t) * xq + t * t * x1;
        const y = (1 - t) ** 2 * 236 + 2 * t * (1 - t) * yq + t * t * y1;
        const c = color();
        const a = 31 + r() * 9;
        const fig = p.id === "hoya" ? HOJA.punta(a, 10) : HOJA.corazon(a, 14);
        caen.push(`<g transform="translate(${n(x)} ${n(y)}) rotate(${n(k * 95 + (j % 2 ? 44 : -44))})">${hoja(fig, c, nervio(a, c === oscuro ? claro : oscuro))}</g>`);
      }
    }
    frente = caen.join("");
  }
  const m = maceta(tiesto)!.color;
  const pot = `<path d="M104 232h92l-9 66q-1 6-7 6h-60q-6 0-7-6z" fill="${m}"/><path d="M99 226h102v16H99z" fill="${m}"/><path d="M105.4 242h89.2l-.8 6h-87.6z" fill="#000" opacity=".16"/>`;
  return `<svg viewBox="0 0 300 312" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linejoin="round"><g transform="translate(150 236) scale(${p.talla === "grande" ? 0.83 : 1}) translate(-150 -236)">${piezas.join("")}</g>${pot}${frente}</svg>`;
}
